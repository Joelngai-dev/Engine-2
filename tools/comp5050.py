"""50-50 compositor, styled after claude_watches_youtube_edit_v8, with neon, cards, B-roll, 3D logos and Clawd.
compose(t, eng, th, chunks) -> 1080x1920 RGB.  eng = engine frame (1080x1920), th = talking-head frame (720x1254).
"""
import json, math
from functools import lru_cache
from PIL import ImageChops, Image, ImageDraw, ImageFont, ImageFilter
import assets5050 as A

W, H = 1080, 1920
FD = A.FD
F_SMALL = ImageFont.truetype(FD + 'Inter-Black.otf', 46)
WHITE, YEL, GREEN, RED, BLACK = A.WHITE, A.YEL, A.GREEN, A.RED, (0, 0, 0)
COL = {'w': WHITE, 'g': GREEN, 'r': RED, 'y': YEL, 'c': A.CYAN, 'o': A.ORANGE}

HEADLINES = [
    (0.00, 3.70, "CLAUDE CAN'T", [("WATCH", 'r'), ("TIKTOK", 'w')]),
    (3.70, 6.36, "SO I GAVE IT", [("3", 'g'), ("TOOLS", 'w')]),
    (6.36, 10.88, "CLAUDE IS MY", [("BRAIN", 'g')]),
    (10.88, 14.76, "TOOL 1 OF 3", [("EYES", 'c')]),
    (14.76, 19.16, "vidIQ GIVES ME", [("THE", 'w'), ("BREAKDOWN", 'g')]),
    (19.16, 25.52, "TOOL 2 OF 3", [("VOICE", 'g')]),
    (25.52, 29.62, "TOOL 3 OF 3", [("HANDS", 'y')]),
    (29.62, 32.94, "ONE VIRAL LINK", [("MY OWN", 'w'), ("SHORT", 'g')]),
]
FULL = [(5.38, 6.36), (32.94, 34.24)]
CTA_AT = 34.24
ENG_BOX = (0, 520, 1080, 1250)
CARD_X, CARD_Y = (W - A.CW) // 2, 300
TH_CROP = (0, 150, 720, 790)


def load_words(path):
    words = json.load(open(path))
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) == 3 or w['w'][-1] in '.,?!:':
            chunks.append(cur); cur = []
    if cur:
        chunks.append(cur)
    return chunks


@lru_cache(maxsize=64)
def glow_text(word, size, col):
    f = ImageFont.truetype(FD + 'Inter-Black.otf', size)
    tw = int(ImageDraw.Draw(Image.new('L', (1, 1))).textlength(word, font=f))
    im = Image.new('RGBA', (tw + 80, size + 80), (0, 0, 0, 0)); m = Image.new('L', im.size)
    ImageDraw.Draw(m).text((40, 40 + size * 0.5), word, font=f, fill=255, anchor='lm')
    g = Image.new('RGBA', im.size, col + (0,)); g.putalpha(m.filter(ImageFilter.GaussianBlur(14)).point(lambda v: min(255, int(v * 1.4))))
    im.alpha_composite(g)
    ImageDraw.Draw(im).text((40, 40 + size * 0.5), word, font=f, fill=col, anchor='lm')
    return im


def headline(img, t, a, small, big):
    d = ImageDraw.Draw(img)
    s0 = A.pop(t, a, 0.3)
    if s0 > 0:
        A.put(img, glow_text(small, 46, WHITE), W / 2, 150, s0)
    sp = 24
    f = None
    for size in range(104, 40, -4):
        f = ImageFont.truetype(FD + 'Inter-Black.otf', size)
        tw = sum(d.textlength(w, font=f) for w, _ in big) + sp * (len(big) - 1)
        if tw <= 980:
            break
    x = (W - tw) / 2
    for i, (w, c) in enumerate(big):
        wl = d.textlength(w, font=f)
        s = A.pop(t, a + 0.08 + 0.07 * i, 0.3)
        if s > 0:
            lay = glow_text(w, f.size, COL[c]) if c != 'w' else glow_text(w, f.size, WHITE)
            a_ = A.flicker(t, a + 0.08 + 0.07 * i) if c != 'w' else 1
            A.put(img, lay, x + wl / 2, 228, s, max(0.25, a_))
        x += wl + sp


def caption(img, chunks, t, cy):
    cur = None
    for i, c in enumerate(chunks):
        end = chunks[i + 1][0]['s'] if i + 1 < len(chunks) else c[-1]['e'] + 0.4
        if c[0]['s'] - 0.05 <= t < min(end, c[-1]['e'] + 0.6):
            cur = c
    if not cur:
        return
    words = [(w['w'] if w['w'].lower().startswith('vidiq') else w['w'].upper()).strip('.,?!:') for w in cur]
    layer = Image.new('RGBA', (W, 260), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    size = 82
    f = ImageFont.truetype(FD + 'Inter-BlackItalic.otf', size)
    sp = d.textlength(' ', font=f)
    total = sum(d.textlength(w, font=f) for w in words) + sp * (len(words) - 1)
    if total > 1000:
        size = int(82 * 1000 / total); f = ImageFont.truetype(FD + 'Inter-BlackItalic.otf', size); sp = d.textlength(' ', font=f)
        total = sum(d.textlength(w, font=f) for w in words) + sp * (len(words) - 1)
    x = (W - total) / 2
    for j, (w, wd) in enumerate(zip(words, cur)):
        nxt = cur[j + 1]['s'] if j + 1 < len(cur) else 1e9
        active = wd['s'] - 0.03 <= t < nxt - 0.03
        wl = d.textlength(w, font=f)
        if active:   # bounce the spoken word
            sc = 0.85 + 0.15 * A.eob(min(1, max(0, (t - wd['s']) / 0.14)))
            fa = ImageFont.truetype(FD + 'Inter-BlackItalic.otf', max(10, int(size * sc * 1.06)))
            d.text((x + wl / 2, 130), w, font=fa, fill=YEL, anchor='mm')
        else:
            d.text((x + wl / 2, 130), w, font=f, fill=WHITE, anchor='mm')
        x += wl + sp
    sh = Image.new('RGBA', layer.size, (0, 0, 0, 0)); sh.putalpha(layer.getchannel('A').filter(ImageFilter.GaussianBlur(10)).point(lambda v: min(255, v * 2)))
    img.alpha_composite(sh, (0, int(cy - 130 + 5))); img.alpha_composite(layer, (0, int(cy - 130)))


@lru_cache(maxsize=16)
def neon_frame(col):
    pad = 60
    return A.neon((A.CW + 2 * pad, A.CH + 2 * pad), lambda p: p.rrect((pad, pad, pad + A.CW, pad + A.CH), 28), col, w=5, glow=0.9)


@lru_cache(maxsize=1)
def card_mask():
    m = Image.new('L', (A.CW, A.CH)); ImageDraw.Draw(m).rounded_rectangle([0, 0, A.CW - 1, A.CH - 1], 28, fill=255); return m


def card(img, t, eng):
    kind, a = A.card_at(t)
    if kind is None:
        return
    if kind == 'stick':
        c = eng.crop(ENG_BOX).resize((A.CW, A.CH), Image.LANCZOS).convert('RGBA')
    elif kind.startswith('b:'):
        c = A.card_broll(kind[2:], t)
    else:
        c = A.CARD_FN[kind](t)
    # card enters with a quick scale pop
    s = 0.94 + 0.06 * A.eob(min(1, (t - a) / 0.22)) if t - a < 0.22 else 1.0
    col = A.NEON_COL.get(kind, GREEN)
    fr = neon_frame(col)
    glow = Image.new('RGBA', (W, 220), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([240, 80, 840, 140], fill=col + (140,))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(30)), (0, CARD_Y + A.CH - 70))
    cc = c.copy(); cc.putalpha(card_mask())
    lay = Image.new('RGBA', fr.size, (0, 0, 0, 0)); lay.alpha_composite(cc, (60, 60)); lay.alpha_composite(fr)
    # cut accent: RGB split + white flash for the first few frames of a new card
    dt = t - a
    if a > 0 and dt < 0.14:
        k = 1 - dt / 0.14
        r, g, b, al = lay.split()
        off = int(16 * k)
        r = ImageChops.offset(r, off, 0); b = ImageChops.offset(b, -off, 0)
        lay = Image.merge('RGBA', (r, g, b, al))
        fl = Image.new('RGBA', lay.size, (255, 255, 255, int(120 * k)))
        fl.putalpha(ImageChops.multiply(fl.getchannel('A'), al))
        lay.alpha_composite(fl)
    A.put(img, lay, W / 2, CARD_Y + A.CH / 2, s)


PUNCH = [4.36, 8.40, 12.86, 15.76, 21.86, 24.42, 27.94, 31.52]   # key words: punch the talking head in


def th_zoom(t):
    z = 1.0
    for p in PUNCH:
        if t >= p:
            dt = t - p
            if dt < 0.08:
                k = A.ease(dt / 0.08)
            elif dt < 1.3:
                k = 1
            else:
                k = max(0, 1 - (dt - 1.3) / 0.35)
            z = max(z, 1 + 0.13 * k)
    return z


def th_half(th, t):
    z = th_zoom(t)
    x0, y0, x1, y1 = TH_CROP
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + 20
    w, h = (x1 - x0) / z, (y1 - y0) / z
    box = (cx - w / 2, max(0, cy - h / 2), cx + w / 2, max(0, cy - h / 2) + h)
    return th.resize((W, 960), Image.LANCZOS, box=box)


def compose(t, eng, th, chunks):
    img = Image.new('RGBA', (W, H), BLACK + (255,))
    if any(a <= t < b for a, b in FULL):
        a0, b0 = next((a, b) for a, b in FULL if a <= t < b)
        z = 1 + 0.06 * (t - a0) / (b0 - a0)          # slow push-in
        sw, sh = 720 * W / 1224 / z, 1254 * H / 2132 / z
        cx, cy = (72 + W / 2) * 720 / 1224, (120 + H / 2) * 1254 / 2132
        big = th.resize((W, H), Image.LANCZOS, box=(cx - sw / 2, cy - sh / 2, cx + sw / 2, cy + sh / 2))
        img.paste(big, (0, 0))
        caption(img, chunks, t, 1450)
        return img.convert('RGB')
    img.paste(th_half(th, t), (0, 960))
    # neon seam line
    seam = A.neon((W, 40), lambda p: p.line([(0, 20), (W, 20)], w=4), A.CYAN, w=3, glow=0.7)
    img.alpha_composite(seam, (0, 940))
    if t >= CTA_AT:
        img.alpha_composite(A.cta_layer(t, CTA_AT).crop((0, 0, W, 940)), (0, 0))
        img.alpha_composite(seam, (0, 940))
    else:
        for a, b, sm, bg in HEADLINES:
            if a <= t < b:
                headline(img, t, a, sm, bg)
        card(img, t, eng)
    caption(img, chunks, t, 975)
    return img.convert('RGB')
