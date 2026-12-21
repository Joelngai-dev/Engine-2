"""50-50 compositor in the style of claude_watches_youtube_edit_v8.
compose(t, eng, th) -> 1080x1920 RGB.  eng = engine frame (1080x1920), th = talking-head frame (720x1254).
"""
import json
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1080, 1920
FD = '/usr/share/fonts/opentype/inter/'
F_SMALL = ImageFont.truetype(FD + 'Inter-Black.otf', 46)
F_CAP = ImageFont.truetype(FD + 'Inter-BlackItalic.otf', 82)
WHITE, YEL, GREEN, RED, BLACK = (255, 255, 255), (255, 214, 10), (46, 227, 107), (255, 59, 48), (0, 0, 0)
COL = {'w': WHITE, 'g': GREEN, 'r': RED, 'y': YEL}

# (start, end, small line, [(word, colour), ...])
HEADLINES = [
    (0.00, 3.70, "CLAUDE CAN'T", [("WATCH", 'r'), ("TIKTOK", 'w')]),
    (3.70, 6.36, "SO I GAVE IT", [("3", 'g'), ("TOOLS", 'w')]),
    (6.36, 10.88, "CLAUDE IS MY", [("BRAIN", 'g')]),
    (10.88, 14.76, "TOOL 1 OF 3", [("EYES", 'g')]),
    (14.76, 19.16, "vidIQ GIVES ME", [("THE", 'w'), ("BREAKDOWN", 'g')]),
    (19.16, 25.52, "TOOL 2 OF 3", [("VOICE", 'g')]),
    (25.52, 29.62, "TOOL 3 OF 3", [("HANDS", 'g')]),
    (29.62, 32.94, "ONE VIRAL LINK", [("MY OWN", 'w'), ("SHORT", 'g')]),
]
# full-screen talking-head cut-ins
FULL = [(5.38, 6.36), (24.42, 25.50), (32.94, 34.24)]
CTA_AT = 34.24

# engine region that goes in the card, and card placement
ENG_BOX = (0, 520, 1080, 1250)
CARD_W = 900; CARD_H = int(CARD_W * (ENG_BOX[3] - ENG_BOX[1]) / (ENG_BOX[2] - ENG_BOX[0]))
CARD_X, CARD_Y = (W - CARD_W) // 2, 300
TH_CROP = (0, 150, 720, 790)     # 720x640 -> 1080x960 bottom half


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


def fit_font(path, text_w_fn, start, maxw):
    s = start
    while s > 30:
        f = ImageFont.truetype(path, s)
        if text_w_fn(f) <= maxw:
            return f
        s -= 4
    return ImageFont.truetype(path, s)


def headline(d, small, big):
    d.text((W / 2, 150), small, font=F_SMALL, fill=WHITE, anchor='mm')
    sp = lambda f: d.textlength(' ', font=f)
    tw = lambda f: sum(d.textlength(w, font=f) for w, _ in big) + sp(f) * (len(big) - 1)
    f = fit_font(FD + 'Inter-Black.otf', tw, 104, 980)
    x = (W - tw(f)) / 2
    for w, c in big:
        d.text((x, 225), w, font=f, fill=COL[c], anchor='lm'); x += d.textlength(w, font=f) + sp(f)


def caption(img, chunks, t, cy):
    cur = None
    for i, c in enumerate(chunks):
        end = chunks[i + 1][0]['s'] if i + 1 < len(chunks) else c[-1]['e'] + 0.4
        if c[0]['s'] - 0.05 <= t < min(end, c[-1]['e'] + 0.6):
            cur = c
    if not cur:
        return
    words = [(w['w'] if w['w'].lower().startswith('vidiq') else w['w'].upper()).strip('.,?!:') for w in cur]
    layer = Image.new('RGBA', (W, 220), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    f = F_CAP
    sp = d.textlength(' ', font=f)
    total = sum(d.textlength(w, font=f) for w in words) + sp * (len(words) - 1)
    if total > 1000:
        f = ImageFont.truetype(FD + 'Inter-BlackItalic.otf', int(82 * 1000 / total)); sp = d.textlength(' ', font=f)
        total = sum(d.textlength(w, font=f) for w in words) + sp * (len(words) - 1)
    x = (W - total) / 2
    for w, wd in zip(words, cur):
        active = wd['s'] - 0.03 <= t
        nxt = [z for z in cur if z['s'] > wd['s']]
        if nxt and t >= nxt[0]['s'] - 0.03:
            active = False
        d.text((x, 110), w, font=f, fill=YEL if active else WHITE, anchor='lm')
        x += d.textlength(w, font=f) + sp
    sh = Image.new('RGBA', layer.size, (0, 0, 0, 0)); sh.putalpha(layer.getchannel('A').filter(ImageFilter.GaussianBlur(10)).point(lambda v: min(255, v * 2)))
    img.alpha_composite(sh, (0, int(cy - 110 + 4))); img.alpha_composite(layer, (0, int(cy - 110)))


def card(img, eng):
    # green glow under the card
    glow = Image.new('RGBA', (W, 200), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([260, 70, 820, 130], fill=GREEN + (150,))
    glow = glow.filter(ImageFilter.GaussianBlur(28))
    img.alpha_composite(glow, (0, CARD_Y + CARD_H - 70))
    c = eng.crop(ENG_BOX).resize((CARD_W, CARD_H), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', c.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, CARD_W - 1, CARD_H - 1], 26, fill=255)
    img.paste(c, (CARD_X, CARD_Y), m)
    ImageDraw.Draw(img).rounded_rectangle([CARD_X, CARD_Y, CARD_X + CARD_W - 1, CARD_Y + CARD_H - 1], 26, outline=(60, 60, 64), width=3)


def cta(img, t):
    d = ImageDraw.Draw(img)
    k = min(1.0, max(0.0, (t - CTA_AT) / 0.25))
    d.text((W / 2, 330), 'COMMENT', font=ImageFont.truetype(FD + 'Inter-Black.otf', 64), fill=WHITE, anchor='mm')
    s = int(220 * (0.7 + 0.3 * k))
    d.text((W / 2, 560), '\u201cBRAIN\u201d', font=ImageFont.truetype(FD + 'InterDisplay-Black.otf', s), fill=WHITE, anchor='mm')
    d.text((W / 2, 760), "I'll send you my exact prompts", font=ImageFont.truetype(FD + 'Inter-Bold.otf', 40), fill=(200, 200, 200), anchor='mm')


def compose(t, eng, th, chunks):
    img = Image.new('RGBA', (W, H), BLACK + (255,))
    if any(a <= t < b for a, b in FULL):
        big = th.resize((1224, 2132), Image.LANCZOS).crop((72, 120, 72 + W, 120 + H))
        img.paste(big, (0, 0))
        caption(img, chunks, t, 1450)
        return img.convert('RGB')
    img.paste(th.crop(TH_CROP).resize((W, 960), Image.LANCZOS), (0, 960))
    if t >= CTA_AT:
        cta(img, t)
    else:
        for a, b, sm, bg in HEADLINES:
            if a <= t < b:
                headline(ImageDraw.Draw(img), sm, bg)
        card(img, eng)
    caption(img, chunks, t, 960)
    return img.convert('RGB')
