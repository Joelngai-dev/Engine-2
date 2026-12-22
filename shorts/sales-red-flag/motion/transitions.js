// The 12 transitions, built as stacked layers like a CapCut edit:
//   1. the old place, at the back   2. cut-out pieces of the whole next scene, landing one by one   3. the old subject, always in front
//   4. the new subject, which jumps to the front just before the pieces join up
// Nothing is tinted or outlined with light: every piece is a real crop of the next picture.
export const NAMES = { reveal: 'Background Reveal', triple: 'Triple Horizontal Split', expand: 'Expanding Mask', blinds: 'Vertical Venetian Blinds', pip: 'Picture-in-Picture', diamonds: 'Diamond Tile Reveal', blur: 'Motion Blur Slide', slice: 'Diagonal Slice Wipe', lattice: 'Diamond Grid Mask', cutout: 'Layered Character Cutout', slices: 'Staggered Horizontal Strips', loop: 'Seamless Loop' };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), k = (t, a, d) => cl((t - a) / d), io = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, mix = (a, b, x) => a + (b - a) * x, back = x => x <= 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
const rect = (x, y, w, h) => { const q = new Path2D(); q.rect(x, y, Math.max(0, w), Math.max(0, h)); return q; };
const poly = pts => { const q = new Path2D(); pts.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](...v)); q.closePath(); return q; };
const quad = (cx, cy, w, h, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * w / 2 * c - v * h / 2 * s, cy + u * w / 2 * s + v * h / 2 * c])); };
// one piece: a soft shadow on whatever lies under it, then the picture through the mask. o.frame = thin black border, o.box = draw the picture at this size. The picture never moves with the piece, so all pieces line up as one scene
function piece(x, img, path, o = {}) {
  const lift = o.lift || 0, sh = o.shadow ?? 1; if (sh > .01) { x.save(); x.shadowColor = `rgba(0,0,0,${.75 * sh})`; x.shadowBlur = 46 + 60 * lift; x.shadowOffsetY = 18 + 60 * lift; x.fillStyle = '#000'; x.fill(path); x.restore(); }
  x.save(); x.clip(path); o.box ? x.drawImage(img, ...o.box) : x.drawImage(img, 0, 0); x.restore(); if (o.frame > .3) { x.save(); x.strokeStyle = '#06070b'; x.lineWidth = o.frame; x.lineJoin = 'miter'; x.stroke(path); x.restore(); }
}
const land = (p, a) => p < a ? null : 1 - out(k(p, a, .07)); // how far a piece still has to settle: 1 to 0
const KIND = {
  triple(x, b, p, L, g, W, H) { L.triple.forEach((a, i) => { const e = land(p, a); if (e == null) return; const squeeze = io(k(p, .46, .1)) * 90, w = mix(W - 120 - squeeze, W + 20, g), h = mix(440, H / 3 + 2, g), cy = mix(H / 2 + (i - 1) * 520 - 30, H * (i + .5) / 3, g), dx = (i % 2 ? -1 : 1) * 260 * e; piece(x, b, rect(W / 2 - w / 2 + dx, cy - h / 2, w, h), { frame: 11 * (1 - g), shadow: 1 - g, lift: e }); }); },
  blinds(x, b, p, L, g, W, H, { flash }) { const n = 6; L.blinds.forEach((a, i) => { const e = land(p, a); if (e == null) return; const gi = io(k(p, .52 + i * .03, .17)), w = mix(W / n - 26, W / n + 1, g), t = mix(H * .16, 0, gi), u = mix(H * .8, H, gi), dy = (i % 2 ? 1 : -1) * 320 * e; piece(x, b, rect(W / n * (i + .5) - w / 2, t + dy, w, u - t), { shadow: 1 - g, lift: e }); }); },
  diamonds(x, b, p, L, g, W, H) { const nx = 3, ny = 5, cw = W / nx, ch = H / ny, m = L.diamonds; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = m[Math.min(i + j, m.length - 1)]; if (p < a) continue; const e = back(k(p, a, .1)), cx = cw * (i + .5), cy = ch * (j + .5), q = k(p, .53, .06); if (q <= 0) { const r = cw / 2 * e; piece(x, b, poly([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]])); } else { const w = mix(cw * .72, cw + 1, g), h = mix(cw * .72, ch + 1, io(k(p, .56, .2))); piece(x, b, quad(cx, cy, w, h, Math.PI / 4 * (1 - out(q))), { shadow: 1 - g }); } } },
  lattice(x, b, p, L, g, W, H) { const c = 430, gap = 26 * (1 - g), a45 = Math.PI / 4, u = c / Math.SQRT2; const cells = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const cx = W / 2 + (i - j) * u, cy = H * .47 + (i + j) * u; if (cx > -c && cx < W + c && cy > -c && cy < H + c) cells.push([cx, cy, Math.hypot(cx - W / 2, cy - H * .47)]); } cells.sort((q, r) => q[2] - r[2] || q[0] - r[0]); const m = L.lattice; cells.forEach(([cx, cy], i) => { const a = m[Math.min(m.length - 1, Math.floor(i / cells.length * m.length * 1.05))]; if (p < a) return; const e = back(k(p, a, .1)), s = (c - gap) * mix(.3, 1, e) + (g > .97 ? 2 : 0); piece(x, b, quad(cx, cy, s, s, a45), { shadow: 1 - g }); }); },
  slices(x, b, p, L, g, W, H) { const hs = [.13, .16, .11, .17, .15, .12, .16], off = [.1, -.07, -.2, .04, -.13, .16, -.04], wd = [.7, .82, .78, .74, .8, .66, .76]; let y = 0; hs.forEach((f, i) => { const h = f * H, e = land(p, L.slices[i]); if (e != null) { const w = mix(W * wd[i], W + 20, g), cx = W / 2 + W * off[i] * (1 - g), dx = (i % 2 ? -1 : 1) * W * .5 * e, m = 11 * (1 - g); piece(x, b, rect(cx - w / 2 + dx, y + m, w, h - 2 * m + 1), { shadow: 1 - g, lift: e }); } y += h; }); },
  // a strip turns through flashes of other scenes, then two halves of the next one shoot in from both sides and close
  slice(x, b, p, L, g, W, H, { flash }) { const m = L.slice; for (let i = 0; i < 3; i++) if (p >= m[i] && p < (i < 2 ? m[i + 1] : m[3])) piece(x, flash[i % flash.length], quad(W / 2, H * .46, 2700, 330 + i * 60, -1.05 + i * .32 + (p - m[i]) * 1.5)); const th = -.52, n = [Math.sin(th), -Math.cos(th)], d = [Math.cos(th), Math.sin(th)]; [[-1, m[3]], [1, m[4]], [0, m[5]]].forEach(([s, a]) => { const e = land(p, a); if (e == null) return; const hh = s ? 1000 : mix(330, 420, g), c0 = s ? s * (hh / 2 + mix(190, 200, g)) : 0, o = (s || 1) * 1500 * e, cx = W / 2 - n[0] * c0 + d[0] * o, cy = H * .48 - n[1] * c0 + d[1] * o; piece(x, b, quad(cx, cy, 3400, hh, th), { shadow: 1 - g }); }); },
  // a window opens behind the subject, showing other scenes for a blink each while it grows; the last one is the next scene
  expand(x, b, p, L, g, W, H, { flash }) { const m = L.expand; let i = 0; m.forEach((a, j) => { if (p >= a) i = j; }); if (p < m[0]) return; const q = out(k(p, m[0], .5)), w = mix(mix(420, 900, q), W + 20, g), h = mix(mix(560, 1420, q), H + 20, g), cy = mix(H * .47, H / 2, g); piece(x, i < 4 ? flash[i % flash.length] : b, rect(W / 2 - w / 2, cy - h / 2, w, h), { shadow: 1 - g }); },
  pip(x, b, p, L, g, W, H, { flash }) { [[300, 610, .46, flash[0]], [780, 1190, .46, flash[1]], [W / 2, H * .47, .7, b]].forEach(([cx, cy, s, img], i) => { const a = L.pip[i]; if (p < a) return; const e = back(k(p, a, .12)), z = i === 2 ? mix(s * e, 1.004, g) : s * e; if (z < .02) return; const w = W * z, h = H * z, X = i === 2 ? mix(cx, W / 2, g) : cx, Y = i === 2 ? mix(cy, H / 2, g) : cy; piece(x, img, rect(X - w / 2, Y - h / 2, w, h), { frame: 11 * (1 - g), shadow: 1 - g, box: [X - w / 2, Y - h / 2, w, h] }); }); },
  cutout(x, b, p, L, g, W, H) { const q = out(k(p, L.cutout[1], .4)); if (q > 0) { const w = (W + 20) * q; piece(x, b, rect(W / 2 - w / 2, 0, w, H), { shadow: 1 - q }); } },
};
// sideways smear of any layer
export function smear(x, img, dx, v, dy = 0) {
  if (Math.abs(v) < 6) { x.drawImage(img, dx, dy); return; } const N = 6, c = smear.c ??= [0, 1].map(() => document.createElement('canvas')), pass = (cv, src, span, ox, oy) => { if (cv.width !== img.width) { cv.width = img.width; cv.height = img.height; } const y = cv.getContext('2d'); y.globalAlpha = 1 / N; for (let i = 0; i < N; i++) { y.globalCompositeOperation = i ? 'lighter' : 'copy'; y.drawImage(src, ox + (i / (N - 1) - .5) * span, oy); } };
  pass(c[0], img, v * 5 / 6, dx, dy); pass(c[1], c[0], v / 6, 0, 0); x.drawImage(c[1], 0, 0);
}
// layer(ctx, img, dx, dy, smear) with the shadow it throws on everything behind it
export function subject(x, L, dx = 0, dy = 0, v = 0, a = 1) { if (a <= 0) return; x.save(); x.globalAlpha = .62 * a; x.drawImage(L.shadow, dx + 26, dy + 40, L.fg.width, L.fg.height); x.globalAlpha = a; Math.abs(v) > 12 ? smear(x, L.fg, dx, v, dy) : x.drawImage(L.fg, dx, dy); x.restore(); }
// A and B are { bg, fg, full, shadow }: the place, the subject cut out, both together, the subject's soft shadow
export function play(kind, x, A, B, p, TR, o) {
  const W = A.bg.width, H = A.bg.height; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  if (kind === 'blur' || kind === 'loop') { // the place whips past first, the subjects follow a beat later, faster
    const e = u => u < .5 ? 8 * u ** 4 : 1 - (2 - 2 * u) ** 4 / 2, f = kind === 'loop' ? p : k(p, .2, .62), v = (u, d = .03) => (e(cl(u + d)) - e(cl(u - d))) * W, u2 = cl(f * 1.12 - .06);
    const s1 = -e(f) * W, v1 = v(f); smear(x, A.bg, s1, v1); smear(x, B.bg, W + s1, v1); const s2 = -e(u2) * W * 1.35, v2 = v(u2) * 1.35; if (s2 > -W * 1.3) subject(x, A, s2, 0, v2); if (s2 < -20) subject(x, B, W * 1.35 + s2, 0, v2); return;
  }
  const L = TR.lands, g = io(k(p, TR.join, .96 - TR.join)), far = io(k(p, .02, .34)); x.drawImage(A.bg, 0, 0);
  if (far > 0) { const c = play.c ??= document.createElement('canvas'); c.width = 270; c.height = 480; const y = c.getContext('2d'), z = 1 + .07 * far; y.filter = 'blur(3px)'; y.drawImage(A.bg, -8, -14, 286, 508); x.save(); x.globalAlpha = Math.min(1, far * 1.6); x.imageSmoothingQuality = 'high'; x.drawImage(c, W / 2 * (1 - z), H / 2 * (1 - z), W * z, H * z); x.globalAlpha = .34 * far; x.fillStyle = '#04050c'; x.fillRect(0, 0, W, H); x.restore(); } // it goes out of focus, so the pieces stand off it
  if (!KIND[kind]) throw Error('unknown transition ' + kind);
    KIND[kind](x, kind === 'cutout' || p > TR.swap ? B.bg : B.full, p, L, g, W, H, o);
  const w = k(p, .85, .15); if (w > 0 && w < 1) { x.save(); x.globalAlpha = Math.min(1, w * 5) * Math.min(1, (1 - w) * 4); smear(x, B.bg, 0, 300 * Math.sin(Math.PI * w)); x.restore(); } // a short whip as the pieces close
  if (kind === 'cutout') { // three cut-outs of the presenter climb up in steps in front of the old subject, then the outer two fold in behind
    const st = a => 1500 * (1 - back(k(p, a, .2))); if (p < .62) subject(x, A, 0, 0, 0); [[-1, L.cutout[1]], [1, L.cutout[2]], [0, L.cutout[0]]].forEach(([s, a]) => { if (p < a || (s && g >= 1)) return; const z = s ? mix(.8, 1, g) : 1; x.save(); x.translate(W / 2 + s * 345 * (1 - g), H + st(a)); x.scale(z, z); x.translate(-W / 2, -H); subject(x, B); x.restore(); }); return;
  }
  // the hand-over: the new subject lands in front, the old one drops away behind it
  const sw = TR.swap, n = k(p, sw, .16), side = o.side; const q = k(p, sw + .03, .13);
  if (q < 1) { x.save(); if (o.man) x.translate(0, 210 * io(k(p, 0, .16))); o.rise ? subject(x, A, 0, 1700 * q ** 2) : subject(x, A, -side * 1300 * q ** 2, 0, side * 330 * q); x.restore(); }
  if (n > 0) { x.save(); const z = o.rise ? 1 : mix(.72, 1, back(n)); x.translate(W / 2 * (1 - z), 860 * (1 - z)); x.scale(z, z); subject(x, B, 0, o.rise ? 1500 * (1 - back(n)) : 0); x.restore(); }
}
// quick windows onto other scenes, two frames each, behind the subject. u = seconds since the hit
export const BEAT = .27;
export function beat(x, kind, u, imgs) {
  const W = x.canvas.width, H = x.canvas.height, i = Math.floor(u / (BEAT / 4)); if (i < 0 || i > 3) return; const cy = H * .45, v = [
    { band: () => rect(-10, cy - [130, 300, 480, 680][i], W + 20, [260, 600, 960, 1360][i]), strip: () => rect([40, 290, 540, 760][i], -10, 280, H + 20), box: () => rect(W / 2 - [190, 290, 390, 480][i], cy - [280, 420, 560, 700][i], [380, 580, 780, 960][i], [560, 840, 1120, 1400][i]), spin: () => quad(W / 2, cy, 2700, [380, 440, 500, 560][i], [-1.0, -.45, .15, .7][i]) }[kind]][0]();
  piece(x, imgs[i % imgs.length], v);
}
// opening: presenter, flags and sign on a dark red glow, then the place flashes on. t = seconds from the flash (negative before it)
export function reveal(x, t, L, flash) {
  const W = x.canvas.width, H = x.canvas.height; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; if (t < 0) { L.night(x); x.drawImage(L.fg, 0, 0); return; }
  x.drawImage(L.bg, 0, 0); const f = 1 - k(t, 0, .3); if (f > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .9 * f; const z = 1 + .3 * f; smear(x, L.bg, W / 2 * (1 - z) * .4, 420 * f); x.restore(); }
  // a band behind the presenter flashes what is coming up
  [[.42, 300], [.52, 620], [.62, 1000]].forEach(([a, h], i) => { if (t >= a && t < a + .075) piece(x, flash[i % flash.length], rect(-10, H * .45 - h / 2, W + 20, h)); }); subject(x, L);
}
