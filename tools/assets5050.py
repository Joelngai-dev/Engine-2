"""Visual assets for the 'Claude can't watch TikTok' 50-50 short.
Neon line icons, illustration cards (900x608), stickers, 3D logo/mascot sprites (three.js renders), B-roll.
Every draw function takes the video time t (seconds) so it animates.
"""
import math, os, glob
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

S = '/tmp/claude-0/s/011677210472/scratchpad'
FD = '/usr/share/fonts/opentype/inter/'
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
CW, CH = 900, 608
BG = (11, 12, 17)
GREEN, CYAN, PINK, RED, ORANGE, YEL, WHITE, BLUE = (46, 227, 107), (55, 231, 255), (255, 47, 208), (255, 59, 48), (217, 119, 87), (255, 214, 10), (255, 255, 255), (37, 116, 245)


def F(size, w='Black', italic=False):
    return ImageFont.truetype(FD + f'Inter-{w}{"Italic" if italic else ""}.otf', size)


# ---------- timing helpers ----------
def eob(u):
    c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2


def pop(t, t0, d=0.32):
    if t < t0:
        return 0.0
    u = min(1.0, (t - t0) / d)
    return max(0.0, eob(u))


def ease(u):
    u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3


def flicker(t, t0):
    """neon tube switching on: off/on stutter for 0.45 s, then a faint hum."""
    if t < t0:
        return 0.0
    dt = t - t0
    for a, b in ((0.0, 0.05), (0.09, 0.13), (0.2, 0.24)):
        if a <= dt < b:
            return 1.0
    if dt < 0.3:
        return 0.15
    return 0.93 + 0.07 * math.sin(t * 37) * math.sin(t * 13)


# ---------- neon ----------
class Pen:
    """Draws on a 2x mask; coordinates in layer pixels."""
    def __init__(self, d, k, w, o=0):
        self.d, self.k, self.w, self.o = d, k, w, o

    def P(self, pts):
        return [(x * self.k + self.o, y * self.k + self.o) for x, y in pts]

    def B(self, box):
        return [v * self.k + self.o for v in box]

    def line(self, pts, w=None):
        self.d.line(self.P(pts), fill=255, width=int((w or self.w) * self.k), joint='curve')
        r = (w or self.w) * self.k / 2
        for x, y in self.P([pts[0], pts[-1]]):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=255)

    def arc(self, box, a0, a1, w=None):
        self.d.arc(self.B(box), a0, a1, fill=255, width=int((w or self.w) * self.k))

    def ellipse(self, box, w=None, fill=False):
        if fill:
            self.d.ellipse(self.B(box), fill=255)
        else:
            self.d.ellipse(self.B(box), outline=255, width=int((w or self.w) * self.k))

    def rrect(self, box, r, w=None, fill=False):
        if fill:
            self.d.rounded_rectangle(self.B(box), r * self.k, fill=255)
        else:
            self.d.rounded_rectangle(self.B(box), r * self.k, outline=255, width=int((w or self.w) * self.k))

    def poly(self, pts, fill=True):
        if fill:
            self.d.polygon(self.P(pts), fill=255)
        else:
            self.line(pts + [pts[0]])

    def text(self, xy, s, font, anchor='mm', stroke=0):
        f = font.font_variant(size=int(font.size * self.k))
        self.d.text((xy[0] * self.k + self.o, xy[1] * self.k + self.o), s, font=f, fill=255 if not stroke else 0, anchor=anchor,
                    stroke_width=int(stroke * self.k), stroke_fill=255)


def neon(size, fn, color, w=7, glow=1.0, core=True):
    """Return an RGBA neon layer. fn(pen) draws the tube shape."""
    W, H = size
    m2 = Image.new('L', (W * 2, H * 2)); fn(Pen(ImageDraw.Draw(m2), 2, w))
    m = m2.resize((W, H), Image.LANCZOS)
    g1 = m.filter(ImageFilter.GaussianBlur(w * 3.2)).point(lambda v: min(255, int(v * 1.7 * glow)))
    g2 = m.filter(ImageFilter.GaussianBlur(w * 1.1)).point(lambda v: min(255, int(v * 1.3)))
    out = Image.new('RGBA', (W, H), color + (0,)); out.putalpha(ImageChops.lighter(g1, g2))
    tube = Image.new('RGBA', (W, H), tuple(int(c + (255 - c) * 0.45) for c in color) + (0,)); tube.putalpha(m)
    out.alpha_composite(tube)
    if core:
        c2 = Image.new('L', (W * 2, H * 2)); fn(Pen(ImageDraw.Draw(c2), 2, max(1.5, w * 0.35)))
        c = c2.resize((W, H), Image.LANCZOS).point(lambda v: int(v * 0.85))
        hot = Image.new('RGBA', (W, H), (255, 255, 255, 0)); hot.putalpha(c); out.alpha_composite(hot)
    return out


def fade(layer, a):
    if a >= 0.999:
        return layer
    l = layer.copy(); l.putalpha(layer.getchannel('A').point(lambda v: int(v * max(0, a)))); return l


def put(base, layer, cx, cy, s=1.0, a=1.0, rot=0):
    if s <= 0.01 or a <= 0.01:
        return
    l = layer
    if rot:
        l = l.rotate(rot, expand=True, resample=Image.BICUBIC)
    if abs(s - 1) > 0.01:
        l = l.resize((max(1, int(l.width * s)), max(1, int(l.height * s))), Image.LANCZOS)
    base.alpha_composite(fade(l, a), (int(cx - l.width / 2), int(cy - l.height / 2)))


# ---------- neon icons (all drawn in a 200x200 box) ----------
def ic_eye(p):
    p.arc((20, 40, 180, 200), 220, 320); p.arc((20, 0, 180, 160), 40, 140)
    p.ellipse((70, 70, 130, 130)); p.ellipse((92, 92, 108, 108), fill=True)


def ic_mic(p):
    p.rrect((72, 20, 128, 120), 28); p.arc((52, 50, 148, 150), 0, 180); p.line([(100, 150), (100, 178)]); p.line([(70, 180), (130, 180)])


def ic_hand(p):
    p.rrect((55, 95, 145, 180), 26)
    for x, top in ((68, 45), (91, 28), (114, 34), (137, 55)):
        p.line([(x, 100), (x, top)], w=p.w * 2.2)
    p.line([(57, 130), (30, 100)], w=p.w * 2.2)


def ic_clapper(p):
    p.rrect((30, 80, 170, 175), 10); p.poly([(30, 80), (40, 40), (172, 22), (165, 62)], fill=False)
    for x in (60, 95, 130):
        p.line([(x, 72), (x + 18, 36)])


def ic_brain(p):
    p.arc((30, 40, 110, 120), 90, 300); p.arc((90, 40, 170, 120), 240, 90); p.arc((25, 90, 105, 170), 100, 280)
    p.arc((95, 90, 175, 170), 260, 80); p.line([(100, 45), (100, 165)])
    p.arc((55, 70, 95, 110), 200, 340); p.arc((105, 110, 145, 150), 20, 160)


def ic_link(p):
    p.rrect((20, 75, 110, 125), 25); p.rrect((90, 75, 180, 125), 25)


def ic_play(p):
    p.ellipse((30, 30, 170, 170)); p.poly([(80, 62), (140, 100), (80, 138)], fill=True)


def ic_bubble(p):
    p.rrect((25, 35, 175, 140), 28); p.poly([(60, 138), (58, 175), (95, 138)], fill=True)
    for x in (70, 100, 130):
        p.ellipse((x - 8, 80, x + 8, 96), fill=True)


def ic_x(p):
    p.line([(45, 45), (155, 155)]); p.line([(155, 45), (45, 155)])


def ic_tick(p):
    p.line([(40, 105), (85, 150), (165, 55)])


def ic_film(p):
    p.rrect((30, 50, 170, 150), 12)
    for x in range(45, 170, 26):
        p.rrect((x, 58, x + 12, 68), 3, fill=True); p.rrect((x, 132, x + 12, 142), 3, fill=True)


def ic_cc(p):
    p.rrect((25, 50, 175, 150), 22); p.text((100, 100), 'CC', F(70))


def ic_bulb(p):
    p.arc((50, 25, 150, 125), 140, 400); p.line([(68, 112), (80, 140)]); p.line([(132, 112), (120, 140)])
    p.line([(80, 150), (120, 150)]); p.line([(85, 170), (115, 170)])


def ic_doc(p):
    p.poly([(45, 20), (125, 20), (160, 55), (160, 180), (45, 180)], fill=False)
    for y in (70, 100, 130):
        p.line([(70, y), (135, y)])


@lru_cache(maxsize=256)
def icon(name, color, size=200, w=8):
    fn = globals()['ic_' + name]; k = size / 200; pad = int(w * 7)
    def scaled(p):
        p.o = pad * p.k; p.k *= k; p.w = w; fn(p)
    return neon((size + 2 * pad, size + 2 * pad), scaled, color, w=w)


# ---------- 3D sprites (three.js renders, 90 frames: 0.6 s intro + 2.4 s loop) ----------
@lru_cache(maxsize=1024)
def sprite_frame(name, i, size):
    im = Image.open(f'{S}/three3d/out/{name}/{i:03d}.png').convert('RGBA')
    return im.resize((size, size), Image.LANCZOS) if size != im.width else im


def sprite(name, t, t0, size=240):
    if t < t0:
        return None
    f = (t - t0) * 30
    i = int(f) if f < 90 else 18 + int(f - 18) % 72
    return sprite_frame(name, min(89, i), size)


def put_sprite(base, name, t, t0, cx, cy, size=240):
    s = sprite(name, t, t0, size)
    if s is not None:
        base.alpha_composite(s, (int(cx - size / 2), int(cy - size / 2)))


# ---------- stickers ----------
@lru_cache(maxsize=64)
def sticker_img(text, bg, fg, size=54, icon_name=None):
    f = F(size); pad = 26
    tw = ImageDraw.Draw(Image.new('L', (1, 1))).textlength(text, font=f)
    iw = int(size * 1.3) if icon_name else 0
    W, H = int(tw + iw + pad * 2 + 16), int(size * 1.6 + pad)
    im = Image.new('RGBA', (W + 40, H + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    sh = Image.new('L', im.size); ImageDraw.Draw(sh).rounded_rectangle([20, 26, 20 + W, 26 + H], 22, fill=150)
    im.paste((0, 0, 0, 255), (0, 0), sh.filter(ImageFilter.GaussianBlur(8)))
    d.rounded_rectangle([20, 20, 20 + W, 20 + H], 22, fill=WHITE)
    d.rounded_rectangle([28, 28, 12 + W, 12 + H], 16, fill=bg)
    x = 20 + pad + 8
    if icon_name:
        ic = icon(icon_name, BLUE if bg == WHITE else fg, int(size * 1.1), 7); im.alpha_composite(ic, (int(x + iw / 2 - 12 - ic.width / 2), int(20 + H / 2 - ic.height / 2))); x += iw
    d.text((x, 20 + H / 2), text, font=f, fill=fg, anchor='lm')
    return im


def sticker(base, text, t, t0, cx, cy, bg=RED, fg=WHITE, size=54, rot=-6, icon_name=None):
    s = pop(t, t0, 0.35)
    if s > 0:
        wob = rot + 4 * math.sin((t - t0) * 9) * math.exp(-(t - t0) * 4)
        put(base, sticker_img(text, bg, fg, size, icon_name), cx, cy, s, 1, wob)


# ---------- card frame ----------
def card_bg():
    im = Image.new('RGBA', (CW, CH), BG + (255,)); d = ImageDraw.Draw(im)
    for x in range(30, CW, 40):
        for y in range(30, CH, 40):
            d.ellipse([x - 1.5, y - 1.5, x + 1.5, y + 1.5], fill=(32, 35, 46))
    return im


CARD_BG = None


def blank():
    global CARD_BG
    if CARD_BG is None:
        CARD_BG = card_bg()
    return CARD_BG.copy()


def label(d, xy, s, size=34, col=WHITE, w='Black', anchor='mm'):
    d.text(xy, s, font=F(size, w), fill=col, anchor=anchor)


def flow_line(base, p0, p1, t, t0, col, dur=0.35, w=6):
    k = ease((t - t0) / dur) if t >= t0 else 0
    if k <= 0:
        return
    x = p0[0] + (p1[0] - p0[0]) * k; y = p0[1] + (p1[1] - p0[1]) * k
    lay = neon((CW, CH), lambda p: p.line([p0, (x, y)]), col, w=w, glow=0.8)
    base.alpha_composite(lay)
    # travelling spark
    ph = ((t - t0) * 1.3) % 1
    sx = p0[0] + (p1[0] - p0[0]) * ph * k; sy = p0[1] + (p1[1] - p0[1]) * ph * k
    ImageDraw.Draw(base).ellipse([sx - 7, sy - 7, sx + 7, sy + 7], fill=WHITE)


# ================= cards =================
def card_hook(t):
    """0-3.7 Claude (3D logo) can't: watch TikTok / talk / make videos."""
    im = blank(); d = ImageDraw.Draw(im)
    put_sprite(im, 'claude', t, 0.0, 450, 150, 230)
    cues = [('tiktok', 'WATCH', 0.90), ('mic', 'TALK', 2.24), ('clapper', 'EDIT', 3.10)]
    for i, (what, lab, tc) in enumerate(cues):
        cx = 170 + i * 280; cy = 410
        a = flicker(t, 0.15 + i * 0.12)
        if what == 'tiktok':
            if t >= 0.15:
                put_sprite(im, 'tiktok', t, 0.15, cx, cy, 170)
        else:
            put(im, icon(what, CYAN, 170, 8), cx, cy, 1, a)
        label(d, (cx, cy + 112), lab, 34, (200, 205, 215))
        s = pop(t, tc, 0.25)
        if s > 0:
            put(im, icon('x', RED, 190, 12), cx, cy, s * 1.0)
    return im


def card_brain(t):
    """8.0-10.88 brain map: Clawd is the brain; eyes/voice/hands wire in."""
    im = blank(); d = ImageDraw.Draw(im)
    a = flicker(t, 7.95)
    put(im, icon('brain', PINK, 330, 9), 450, 285, 1, a)
    put_sprite(im, 'clawd', t, 8.10, 450, 300, 300)
    nodes = [('eye', 'EYES', 8.40, (150, 150), CYAN), ('mic', 'VOICE', 9.20, (750, 150), GREEN), ('hand', 'HANDS', 9.90, (450, 520), YEL)]
    for name, lab, tc, (x, y), col in nodes:
        flow_line(im, (450, 300), (x, y), t, tc - 0.05, col)
        s = pop(t, tc, 0.3)
        if s > 0:
            put(im, icon(name, col, 150, 8), x, y - (10 if y > 400 else 0), s)
            if y < 400:
                label(d, (x, y + 95), lab, 34, col)
            else:
                label(d, (x + 150, y), lab, 34, col)
    return im


def chat_frame(im, d, title='New chat'):
    d.rounded_rectangle([40, 30, CW - 40, CH - 30], 26, fill=(22, 23, 29), outline=(48, 50, 60), width=2)
    put_sprite(im, 'claude', 99, 0, 90, 78, 64)
    label(d, (130, 78), 'Claude', 30, WHITE, 'Bold', 'lm')
    d.line([(40, 122), (CW - 40, 122)], fill=(48, 50, 60), width=2)


def card_chat(t):
    """12.86-14.76 the link is in the chat; vidIQ watches it for Claude."""
    im = blank(); d = ImageDraw.Draw(im); chat_frame(im, d)
    s = pop(t, 12.80, 0.3)
    if s > 0:
        bub = Image.new('RGBA', (560, 120), (0, 0, 0, 0)); bd = ImageDraw.Draw(bub)
        bd.rounded_rectangle([0, 0, 559, 119], 26, fill=(46, 48, 58))
        tk = sprite('tiktok', 99, 0, 70); bub.alpha_composite(tk, (16, 25))
        bd.text((96, 38), 'vt.tiktok.com/ZSGGaQN84', font=ImageFont.truetype(MONO, 27), fill=CYAN, anchor='lm')
        bd.text((96, 80), 'watch this & break it down', font=F(26, 'Medium'), fill=(220, 220, 225), anchor='lm')
        put(im, bub, CW - 70 - 280, 210, s)
    if t >= 13.30:
        k = ease((t - 13.3) / 0.25)
        y = 340
        d.rounded_rectangle([70, y, CW - 70, y + 190], 22, fill=(16, 22, 40), outline=BLUE, width=3)
        put_sprite(im, 'vidiq', t, 13.30, 140, y + 70, 100)
        label(d, (200, y + 48), 'vidIQ  ·  watching the video', 30, WHITE, 'Bold', 'lm')
        a = flicker(t, 13.38)
        put(im, icon('eye', CYAN, 70, 6), CW - 130, y + 52, 1, a * (0.6 + 0.4 * abs(math.sin(t * 5))))
        prog = ease((t - 13.38) / 1.25)
        d.rounded_rectangle([200, y + 100, CW - 110, y + 124], 12, fill=(40, 44, 60))
        if prog > 0:
            x1 = 200 + (CW - 310) * prog
            bar = neon((CW, CH), lambda p: p.line([(206, y + 112), (max(207, x1 - 6), y + 112)], w=14), CYAN, w=7, glow=0.6, core=False)
            im.alpha_composite(bar)
        label(d, (200, y + 160), f'{int(prog * 100)}%  ·  sending to Claude' if prog < 1 else 'done  ·  sent to Claude', 26, (160, 170, 190), 'Bold', 'lm')
    return im


def card_breakdown(t):
    """14.76-19.16 the full breakdown: scenes / captions / why it works."""
    im = blank(); d = ImageDraw.Draw(im)
    put_sprite(im, 'vidiq', t, 14.76, 110, 85, 100)
    label(d, (180, 85), 'FULL BREAKDOWN', 46, WHITE, 'Black', 'lm')
    rows = [('film', 'SCENES', 'shot by shot', 16.42, CYAN), ('cc', 'CAPTIONS', 'word by word', 17.04, YEL), ('bulb', 'WHY IT WORKS', 'hook · pace · CTA', 18.00, GREEN)]
    for i, (ic, lab, sub, tc, col) in enumerate(rows):
        y = 210 + i * 130
        s = pop(t, tc - 0.05, 0.3)
        if s <= 0:
            d.rounded_rectangle([60, y - 50, CW - 60, y + 50], 20, fill=(18, 20, 26), outline=(48, 50, 62), width=2)
            ri = icon(ic, (70, 74, 88), 80, 6); im.alpha_composite(fade(ri, 0.6), (int(122 - ri.width / 2), int(y - ri.height / 2)))
            d.text((184, y - 10), lab, font=F(40), fill=(70, 74, 88), anchor='lm')
            # scanning shimmer = vidIQ still analysing this row
            sx = 60 + ((t * 1.6 + i * 0.3) % 1.0) * (CW - 120)
            sh = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([sx - 40, y - 48, sx + 40, y + 48], fill=col + (60,))
            im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
            continue
        row = Image.new('RGBA', (CW - 120, 104), (0, 0, 0, 0)); rd = ImageDraw.Draw(row)
        rd.rounded_rectangle([0, 0, CW - 121, 103], 20, fill=(24, 26, 34), outline=col, width=3)
        ri = icon(ic, col, 80, 6); row.alpha_composite(ri, (int(62 - ri.width / 2), int(52 - ri.height / 2)))
        rd.text((124, 40), lab, font=F(40), fill=WHITE, anchor='lm'); rd.text((124, 78), sub, font=F(24, 'Medium'), fill=(160, 165, 180), anchor='lm')
        put(im, row, CW / 2, y, s)
        ts = pop(t, tc + 0.25, 0.25)
        if ts > 0:
            put(im, icon('tick', GREEN, 100, 10), CW - 130, y, ts)
    return im


def card_voice(t):
    """20.42-24.42 Claude writes the script; the AI clone reads it in a natural voice."""
    im = blank(); d = ImageDraw.Draw(im)
    # script doc
    d.rounded_rectangle([50, 70, 360, 540], 20, fill=(240, 238, 232))
    put_sprite(im, 'claude', 99, 0, 95, 115, 54)
    d.text((130, 115), 'script.txt', font=F(28, 'Bold'), fill=(30, 30, 36), anchor='lm')
    n = int(max(0, min(1, (t - 20.5) / 1.1)) * 11)
    for i in range(n):
        w = [250, 220, 260, 180, 240, 200, 255, 150, 230, 210, 170][i]
        d.rounded_rectangle([80, 170 + i * 32, 80 + w * 0.95, 186 + i * 32], 8, fill=(150, 150, 160) if i else ORANGE)
    # arrow
    flow_line(im, (380, 300), (470, 300), t, 21.55, ORANGE, 0.3)
    # blinking typing cursor while Claude writes
    if t < 21.7 and int(t * 4) % 2 == 0:
        cy = 170 + max(0, n - 1) * 32
        d.rectangle([80 + [250, 220, 260, 180, 240, 200, 255, 150, 230, 210, 170][max(0, n - 1)] * 0.95 + 8, cy - 4, 80 + [250, 220, 260, 180, 240, 200, 255, 150, 230, 210, 170][max(0, n - 1)] * 0.95 + 14, cy + 20], fill=ORANGE)
    # placeholder: empty voice slot waiting for the clone
    if t < 21.86 + 0.2:
        fade = 1 - max(0, min(1, (t - 21.86) / 0.2))
        ph = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); pd = ImageDraw.Draw(ph)
        for k in range(0, 360, 20):
            pd.arc([565, 115, 715, 265], k, k + 11, fill=(80, 84, 98, 255), width=4)
        pd.text((640, 190), '?', font=F(80), fill=(80, 84, 98, 255), anchor='mm')
        for i in range(17):
            x = 505 + i * 16
            h = 3 + 2 * abs(math.sin(t * 3 + i))
            pd.line([(x, 400 - h), (x, 400 + h)], fill=(70, 74, 88, 255), width=7)
        pd.text((640, 480), 'no voice yet', font=F(28, 'Bold'), fill=(90, 94, 108, 255), anchor='mm')
        ph.putalpha(ph.getchannel('A').point(lambda v: int(v * fade)))
        im.alpha_composite(ph)
    # clone avatar + waveform
    s = pop(t, 21.86, 0.35)
    if s > 0:
        av = clone_avatar(180)
        put(im, av, 640, 190, s)
    if t >= 22.14:
        k = min(1, (t - 22.14) / 0.3)
        def wave(p):
            for i in range(17):
                x = 505 + i * 16
                h = (12 + 48 * abs(math.sin(t * 9 + i * 0.7)) * abs(math.sin(i * 0.45 + 0.5))) * k
                p.line([(x, 400 - h), (x, 400 + h)], w=7)
        im.alpha_composite(neon((CW, CH), wave, GREEN, w=5, glow=0.8))
        sticker(im, 'AI CLONE', t, 22.14, 640, 495, bg=BLUE, size=40, rot=4)
    if t >= 23.40:
        sticker(im, 'natural voice', t, 23.40, 760, 300, bg=WHITE, fg=(20, 20, 20), size=30, rot=-8)
    return im


@lru_cache(maxsize=4)
def clone_avatar(size):
    src = Image.open('/home/user/Engine-2/opening_frame.png').convert('RGBA')
    w, h = src.size
    face = src.crop((125, 270, 615, 760)).resize((size, size), Image.LANCZOS)   # centred on the face
    m = Image.new('L', (size, size)); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255)
    out = Image.new('RGBA', (size + 40, size + 40), (0, 0, 0, 0))
    ring = neon((size + 40, size + 40), lambda p: p.ellipse((14, 14, size + 26, size + 26)), GREEN, w=5)
    out.alpha_composite(ring); face.putalpha(m); out.alpha_composite(face, (20, 20))
    return out


def card_pipeline(t):
    """26.82-29.62 script -> scenes -> video, rendering bar."""
    im = blank(); d = ImageDraw.Draw(im)
    nodes = [('doc', 'SCRIPT', 27.38, ORANGE), ('film', 'SCENES', 27.94, CYAN), ('play', 'VIDEO', 29.30, GREEN)]
    xs = [150, 450, 750]
    for i, (ic, lab, tc, col) in enumerate(nodes):
        if i:
            flow_line(im, (xs[i - 1] + 95, 230), (xs[i] - 95, 230), t, nodes[i][2] - 0.4, col, 0.35)
        on = t >= tc
        d.rounded_rectangle([xs[i] - 105, 120, xs[i] + 105, 340], 24, fill=(22, 24, 32), outline=col if on else (50, 52, 62), width=3)
        put(im, icon(ic, col if on else (90, 92, 104), 130, 7), xs[i], 210, 1 + 0.15 * max(0, 1 - (t - tc) * 4) if on else 1, flicker(t, tc) if on else 0.5)
        label(d, (xs[i], 300), lab, 32, WHITE if on else (110, 112, 124))
    if t >= 28.70:
        prog = ease((t - 28.70) / 0.65)
        d.rounded_rectangle([110, 430, CW - 110, 470], 20, fill=(36, 40, 52))
        x1 = 110 + (CW - 220) * prog
        im.alpha_composite(neon((CW, CH), lambda p: p.line([(122, 450), (max(123, x1 - 12), 450)], w=24), GREEN, w=8, glow=0.6, core=False))
        label(d, (CW / 2, 520), 'RENDERING…' if prog < 1 else 'VIDEO READY', 34, GREEN if prog >= 1 else (170, 175, 190))
    # little Clawd doing the work
    put_sprite(im, 'clawd', t, 26.82, 790, 515, 175)
    return im


def card_payoff(t):
    """29.62-32.94 one viral link -> my own short, in one chat."""
    im = blank(); d = ImageDraw.Draw(im)
    s = pop(t, 29.66, 0.3)
    if s > 0:
        chip = Image.new('RGBA', (330, 120), (0, 0, 0, 0)); cd = ImageDraw.Draw(chip)
        cd.rounded_rectangle([0, 0, 329, 119], 60, fill=(26, 28, 36), outline=CYAN, width=3)
        chip.alpha_composite(sprite('tiktok', 99, 0, 90), (18, 15)); cd.text((118, 60), '1 VIRAL LINK', font=F(32), fill=WHITE, anchor='lm')
        put(im, chip, 210, 300, s)
    flow_line(im, (390, 300), (540, 300), t, 30.2, GREEN, 0.6, 8)
    if 29.9 <= t < 31.45:   # empty phone waiting, with a spinner
        a_ = min(1, (t - 29.9) / 0.3)
        d.rounded_rectangle([565, 95, 795, 505], 34, outline=tuple(int(v * a_) for v in (90, 94, 110)), width=4)
        for j in range(8):
            ang = t * 6 + j * math.pi / 4; r = 30
            c = int(60 + 190 * (j / 7) * a_)
            d.ellipse([680 + math.cos(ang) * r - 6, 300 + math.sin(ang) * r - 6, 680 + math.cos(ang) * r + 6, 300 + math.sin(ang) * r + 6], fill=(c, c, c))
    s2 = pop(t, 31.45, 0.35)
    if s2 > 0:
        ph = Image.new('RGBA', (230, 410), (0, 0, 0, 0)); pd = ImageDraw.Draw(ph)
        pd.rounded_rectangle([0, 0, 229, 409], 34, fill=(18, 18, 22), outline=WHITE, width=5)
        th = Image.open(f'{S}/sb/t_13.5.png').convert('RGBA').crop((0, 0, 720, 1254)).resize((200, 348))
        mk = Image.new('L', th.size); ImageDraw.Draw(mk).rounded_rectangle([0, 0, 199, 347], 24, fill=255)
        ph.paste(th, (15, 30), mk)
        ph.alpha_composite(icon('play', WHITE, 110, 7), (60, 150))
        put(im, ph, 680, 300, s2)
        label(d, (680, 548), 'MY OWN SHORT', 34, GREEN)
    if t >= 32.30:
        sticker(im, 'IN 1 CHAT', t, 32.30, 250, 470, bg=ORANGE, size=48, rot=-7)
    return im


# ---------- B-roll ----------
BROLL = {  # window start, end, file, source in-point
    'phone': (11.92, 12.86, f'{S}/broll/b_14669.mp4', 2.0),
    'mic': (24.42, 25.52, f'{S}/broll/b_24621.mp4', 2.0),
    'keys': (25.52, 26.82, f'{S}/broll/b_41268.mp4', 3.0),
}


@lru_cache(maxsize=4096)
def broll_frame(name, idx):
    import subprocess, numpy as np
    a, b, path, src0 = BROLL[name]
    ts = src0 + idx / 30
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{ts:.3f}', '-i', path, '-frames:v', '1', '-vf', f'scale=-2:{CH},crop={CW}:{CH}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True).stdout
    return Image.frombytes('RGB', (CW, CH), raw).convert('RGBA')


def card_broll(name, t):
    a, b, path, src0 = BROLL[name]
    k = (t - a) / max(0.01, b - a)
    im = broll_frame(name, int((t - a) * 30))
    z = 1.0 + 0.06 * k   # slow push-in
    if z > 1.001:
        w, h = int(CW / z), int(CH / z)
        im = im.crop(((CW - w) // 2, (CH - h) // 2, (CW - w) // 2 + w, (CH - h) // 2 + h)).resize((CW, CH), Image.LANCZOS)
    im = im.copy()
    if name == 'mic':
        put(im, icon('x', RED, 300, 16), CW / 2, CH / 2 - 20, pop(t, 24.45, 0.25))
        sticker(im, 'NO MIC NEEDED', t, 24.60, CW / 2, CH - 90, bg=RED, size=50, rot=-5)
    if name == 'phone':
        sticker(im, 'PASTE A LINK', t, 12.10, CW / 2, CH - 90, bg=WHITE, fg=(20, 20, 20), size=46, rot=5, icon_name='link')
    if name == 'keys':
        sticker(im, 'TOOL 3: HANDS', t, 25.70, CW / 2, CH - 90, bg=YEL, fg=(20, 20, 20), size=46, rot=-5, icon_name='hand')
    return im


# ---------- CTA ----------
def cta_layer(t, t0, W=1080, H=960):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 255)); d = ImageDraw.Draw(im)
    d.text((W / 2 + 40, 230), 'COMMENT', font=F(62), fill=WHITE, anchor='mm')
    a = flicker(t, t0 + 0.12)
    put(im, neon_text_sign('BRAIN', GREEN), W / 2, 440, 1, a)
    put(im, icon('bubble', CYAN, 110, 8), 300, 226, pop(t, t0 + 0.3), 1, 8 * math.sin(t * 4))
    d.text((W / 2, 640), "and I'll send you my exact prompts", font=F(38, 'Bold'), fill=(200, 200, 205), anchor='mm')
    put_sprite(im, 'clawd_wave', t, t0 + 0.15, W / 2, 800, 520)
    return im


@lru_cache(maxsize=4)
def neon_text_sign(word, col):
    f = F(200)
    W = int(ImageDraw.Draw(Image.new('L', (1, 1))).textlength('\u201c' + word + '\u201d', font=f)) + 120; H = 360
    return neon((W, H), lambda p: p.text((W / 2, H / 2), '\u201c' + word + '\u201d', f, stroke=6), col, w=6, glow=1.1)


CARDS = [  # (start, end, kind)
    (0.00, 3.70, 'hook'), (3.70, 5.38, 'stick'), (6.36, 8.00, 'stick'), (8.00, 10.88, 'brain'),
    (10.88, 11.92, 'stick'), (11.92, 12.86, 'b:phone'), (12.86, 14.76, 'chat'), (14.76, 19.16, 'breakdown'),
    (19.16, 20.42, 'stick'), (20.42, 24.42, 'voice'), (24.42, 25.52, 'b:mic'), (25.52, 26.82, 'b:keys'),
    (26.82, 29.62, 'pipeline'), (29.62, 32.94, 'payoff'),
]
CARD_FN = {'hook': card_hook, 'brain': card_brain, 'chat': card_chat, 'breakdown': card_breakdown, 'voice': card_voice,
           'pipeline': card_pipeline, 'payoff': card_payoff}
NEON_COL = {'hook': RED, 'brain': PINK, 'chat': BLUE, 'breakdown': GREEN, 'voice': GREEN, 'pipeline': CYAN, 'payoff': GREEN,
            'stick': YEL, 'b:phone': CYAN, 'b:mic': RED, 'b:keys': YEL}


def card_at(t):
    for a, b, k in CARDS:
        if a <= t < b:
            return k, a
    return None, None
