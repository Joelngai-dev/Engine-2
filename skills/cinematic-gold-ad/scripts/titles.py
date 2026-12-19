"""Build the italic kinetic captions as an ASS subtitle file (burned in by render.py).

usage: titles.py project.json
Each line's rows come from the config:
  k = "s" small lead-in (Medium Italic, tracked wide, white; tracks in tight)
      "b" big payload   (Black Italic, ~122 px)
      "h" hero word     (Black Italic, ~170 px, slams in with a 6 degree twist)
  c = "w" white, "g" gold gradient, "bl" electric-blue gradient
  gold = ["YOU."] colours single words gold inside a white row
Words appear one by one 40 ms before they are spoken. Gold rows get a 12-step
gradient and a light sweep; the first gold/blue row of each line gets the slanted
electric-blue accent bar. Everything shears out sideways at the end of its line.
Text is fitted to 880 px wide and the block is centred at y = text_y (default 1440).
"""
import json, sys
import numpy as np
from PIL import ImageFont
from common import load, P, beats, ends, font

c = load(sys.argv[1]); Dur = c["duration"]
BLACK = ("Inter Display Black", font("InterDisplay-BlackItalic.otf"))
MED = ("Inter Display Medium", font("InterDisplay-MediumItalic.otf"))
FONT = {"s": MED, "b": BLACK, "h": BLACK}


def ramp(stops, n=12):
    xs = np.linspace(0, 1, len(stops)); out = []
    for t in np.linspace(0, 1, n):
        col = [np.interp(t, xs, [st[k] for st in stops]) for k in range(3)]
        out.append("&H00%02X%02X%02X&" % (int(col[2]), int(col[1]), int(col[0])))  # ASS is BGR
    return out


GOLD = ramp([(255, 240, 190), (250, 214, 110), (238, 182, 70), (214, 150, 46), (170, 112, 26)])
BLUE = ramp([(190, 232, 255), (120, 200, 255), (63, 169, 255), (42, 140, 240), (24, 110, 208)])
WHITE = "&H00FFFFFF&"; ACCENT = "&H00FF9B2E&"   # electric blue #2E9BFF
SIZE = {"s": 54, "b": 122, "h": 170}; SP = {"s": 7, "b": 1, "h": 0}; MAXW = 880
TEXT_Y = c.get("text_y", 1440)

W = json.load(open(P(c, "wordtimes.json")))
L, n = [], 0
for line, ls, le in zip(c["lines"], beats(c), ends(c)):
    rows = []
    for r in line["rows"]:
        ws = r["text"].split(); idx = list(range(n, n + len(ws))); n += len(ws)
        gold = {i for i, w in zip(idx, ws) if w in set(r.get("gold", []))}
        rows.append((r["k"], r.get("c", "w"), idx, gold) if gold else (r["k"], r.get("c", "w"), idx))
    L.append((ls, le, rows))
if n != len(W):
    sys.exit(f"wordtimes.json has {len(W)} words but the rows have {n}. Rerun word_times.py.")

pretty = lambda w: w.replace("'", "\u2019")


def fit(txt, k):
    sz = SIZE[k]
    while ImageFont.truetype(FONT[k][1], sz).getlength(txt) + len(txt) * SP[k] * sz / SIZE[k] > MAXW:
        sz -= 2
    return sz


def tw(txt, k, sz):
    return ImageFont.truetype(FONT[k][1], sz).getlength(txt) + len(txt) * SP[k] * sz / SIZE[k]


ts = lambda t: f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
ev = []


def add(layer, a, b, tags, txt):
    ev.append(f"Dialogue: {layer},{ts(a)},{ts(b)},T,,0,0,0,,{{{tags}}}{txt}")


for ls, le, rows in L:
    texts = [" ".join(pretty(W[i][0]) for i in r[2]) for r in rows]
    sizes = [fit(t, r[0]) for t, r in zip(texts, rows)]
    gap = 18; total = sum(sizes) + gap * (len(rows) - 1) + 28
    y = TEXT_Y - total / 2
    last = le >= Dur
    end = Dur if last else le - 0.04
    accent_done = False; any_acc = [False]
    for r, txt, sz in zip(rows, texts, sizes):
        k, col, idx = r[0], r[1], r[2]; goldwords = r[3] if len(r) > 3 else set()
        carries = (col in ('g', 'bl') or len(r) > 3) and k != 's'
        cy = y + sz * 0.5; y += sz + gap + (30 if carries and not any_acc[0] else 0)
        any_acc[0] = any_acc[0] or carries
        t0 = W[idx[0]][1]; spv = SP[k] * sz / SIZE[k]
        base = f"\\an5\\fn{FONT[k][0]}\\i1\\fs{sz}\\fsp{spv:.1f}\\bord0\\shad0"
        D = int((end - t0) * 1000)
        outro = f"\\t({D-180},{D},0.7,\\fax-0.22\\alpha&HFF&\\blur10)" if not last else ""

        def words(alpha_on="&H00&", only=None):
            s = ""
            for j, i in enumerate(idx):
                dt = max(0, int((W[i][1] - t0) * 1000) - 40)   # 40 ms anticipation reads tighter
                a = "&HFF&" if (only is not None and i not in only) else alpha_on
                s += ("{\\alpha&HFF&\\t(%d,%d,\\alpha%s)}" % (dt, dt + 90, a)) + pretty(W[i][0]) + (" " if j < len(idx) - 1 else "")
            return s

        slam = k == "h"
        if k == "s":
            mv = lambda dx=0, dy=0: f"\\move({510+dx},{cy+dy:.0f},{540+dx},{cy+dy:.0f},0,220)"
            trk = f"\\fsp{spv+14:.1f}\\t(0,320,0.6,\\fsp{spv:.1f})"
            add(0, t0, end, base + mv(3, 5) + trk + "\\1c&H000000&\\blur10" + outro, words("&H70&"))
            add(2, t0, end, base + mv() + trk + f"\\c{WHITE}" + outro, words())
            continue
        x0 = 540 if slam else 470
        intro = (f"\\frz6\\fscx185\\fscy185\\blur10\\t(0,160,0.5,\\fscx100\\fscy100\\blur0\\frz0)" if slam
                 else f"\\fscx112\\fscy112\\blur9\\t(0,200,0.6,\\fscx100\\fscy100\\blur0)")
        mv = lambda dx=0, dy=0: f"\\move({x0+dx},{cy+dy:.0f},{540+dx},{cy+dy:.0f},0,200)"
        # soft depth shadow: keeps an 18 px blur all through the intro (a hard shadow looks cheap)
        shadow_intro = intro.replace("\\blur0", "\\blur18").replace("\\blur10", "\\blur18").replace("\\blur9", "\\blur18")
        add(0, t0, end, base + mv(5, 9) + "\\1c&H000000&" + shadow_intro + outro, words("&H78&"))
        grad = GOLD if col == "g" else BLUE if col == "bl" else None
        cuts = [0] + [cy + sz * (-0.36 + 0.06 * i) for i in range(1, 12)] + [1920]
        bands = list(zip(cuts[:-1], cuts[1:]))
        if grad:
            if col == "bl":
                add(1, t0, end, base + mv() + intro + outro + f"\\c{grad[6]}\\blur14\\alpha&H90&", words("&H90&"))
            for (a, b), cc in zip(bands, grad):
                add(2, t0, end, base + mv() + intro + outro + f"\\clip(0,{a:.0f},1080,{b:.0f})\\c{cc}", words())
        else:
            add(2, t0, end, base + mv() + intro + outro + f"\\c{WHITE}", words())
            if goldwords:   # inline gold word(s) on a white row
                for (a, b), cc in zip(bands, GOLD):
                    add(3, t0, end, base + mv() + intro + outro + f"\\clip(0,{a:.0f},1080,{b:.0f})\\c{cc}", words(only=goldwords))
        # light sweep across gold words once they have landed
        if col == "g" or goldwords:
            w = tw(txt, k, sz); x1 = 540 - w / 2 - 120; x2 = 540 + w / 2 + 40
            st = int((W[idx[-1]][1] - t0) * 1000) + 260; en = st + 520
            add(4, t0, end, base + f"\\pos(540,{cy:.0f})\\c&HFFFFFF&\\blur3\\alpha&H30&\\clip({x1:.0f},{cy-sz*0.7:.0f},{x1+70:.0f},{cy+sz*0.7:.0f})"
                f"\\t({st},{en},0.8,\\clip({x2:.0f},{cy-sz*0.7:.0f},{x2+70:.0f},{cy+sz*0.7:.0f}))" + outro,
                words(only=goldwords) if goldwords else words())
        # electric-blue slanted accent bar under the key row (once per line)
        if not accent_done and (col in ("g", "bl") or goldwords):
            accent_done = True
            w = min(tw(txt, k, sz) * 0.55, 520); by = cy + sz * 0.60
            st = int((W[idx[-1]][1] - t0) * 1000) + 80
            shape = f"m 0 0 l {w:.0f} 0 l {w-14:.0f} 9 l -14 9"
            for layer, blur, alpha in ((1, 1.2, "&H00&"), (0, 10, "&H70&")):
                add(layer, t0, end, f"\\an7\\pos({540-w/2:.0f},{by:.0f})\\bord0\\shad0\\c{ACCENT}\\blur{blur}\\fscx0\\alpha&HFF&"
                    f"\\t({st},{st+1},\\alpha{alpha})\\t({st},{st+260},0.5,\\fscx100)" + outro + "\\p1", shape)

hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: T,Inter Display Black,80,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,1,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
open(P(c, "titles.ass"), "w").write(hdr + "\n".join(ev) + "\n")
print(len(ev), "caption events ->", P(c, "titles.ass"))

# lower-third readability gradient (transparent at y=1000, 50% black by 1550, easing to 35%)
from PIL import Image
yy = np.arange(1920)[:, None]
a = np.clip((yy - 1000) / 550, 0, 1) * 0.50
a = np.where(yy > 1550, 0.50 - (yy - 1550) / 370 * 0.15, a)
img = np.zeros((1920, 1080, 4), np.uint8); img[..., 3] = (np.repeat(a, 1080, 1) * 255).astype(np.uint8)
Image.fromarray(img).save(P(c, "grad.png"))
