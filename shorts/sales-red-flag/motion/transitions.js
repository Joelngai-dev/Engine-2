// The 12 transitions of the neon style. Each piece slides in with a neon outline, holds for a beat, then grows and joins up.
// play(kind, ctx, from, to, p, colour, extra): from/to are canvases the size of ctx, p runs 0 to 1.
export const NAMES = { reveal: 'Background Reveal', triple: 'Triple Horizontal Split', expand: 'Expanding Mask', blinds: 'Vertical Venetian Blinds', pip: 'Picture-in-Picture', diamonds: 'Diamond Tile Reveal', blur: 'Motion Blur Slide', slice: 'Diagonal Slice Wipe', lattice: 'Diamond Grid Mask', cutout: 'Layered Character Cutout', slices: 'Staggered Horizontal Strips', loop: 'Seamless Loop' };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), k = (t, a, d) => cl((t - a) / d), io = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, mix = (a, b, x) => a + (b - a) * x;
const back = x => x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; // pops in with a small bounce
const IN = .4, HOLD = .6, grow = p => io(k(p, HOLD, 1 - HOLD));
const rect = (x, y, w, h, r = 0) => { const q = new Path2D(); q.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); return q; };
const poly = pts => { const q = new Path2D(); pts.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](...v)); q.closePath(); return q; };
function edge(x, path, col, a) { // neon outline
  if (a <= .01) return; x.save(); x.globalAlpha = a; x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = 38; x.strokeStyle = col; x.lineWidth = 11; x.stroke(path); x.shadowBlur = 14; x.stroke(path); x.shadowBlur = 0; x.strokeStyle = '#ffffffd0'; x.lineWidth = 3.5; x.stroke(path); x.restore();
}
function pane(x, img, path, col, a, box) { x.save(); x.clip(path); box ? x.drawImage(img, ...box) : x.drawImage(img, 0, 0); x.restore(); edge(x, path, col, a); }
const KIND = {
  triple(x, b, p, col, W, H) { const g = grow(p); for (let i = 0; i < 3; i++) { const e = out(k(p, i * .07, IN - .12)), h = H / 3, w = mix(W - 130, W + 24, g), hh = mix(h - 120, h + 24, g), cx = W / 2 + (1 - e) * (i % 2 ? -1 : 1) * W * 1.1, cy = mix(H / 2 + (i - 1) * (h - 85), h * (i + .5), g); pane(x, b, rect(cx - w / 2, cy - hh / 2, w, hh, 22 * (1 - g)), col, 1 - g); } },
  expand(x, b, p, col, W, H) { const g = grow(p) ** 1.5, e = back(k(p, 0, IN)), s = 1 + .04 * Math.sin(p * 9), w = mix(560 * e * s, W + 160, g), h = mix(900 * e * s, H + 160, g); pane(x, b, rect(W / 2 - w / 2, mix(H * .47, H / 2, g) - h / 2, w, h, 70), col, Math.min(1, e) * (1 - g)); },
  blinds(x, b, p, col, W, H) { const n = 8, g = grow(p), top = [.24, .24, .1, .3, .16, .2, .13, .27], bot = [.74, .82, .78, .7, .84, .76, .8, .72]; for (let i = 0; i < n; i++) { const e = out(k(p, i * .035, .16)), w = mix(W / n - 18, W / n + 4, g), t = mix(top[i], -.02, g) * H, u = mix(bot[i], 1.02, g) * H, m = (t + u) / 2; pane(x, b, rect(W / n * (i + .5) - w / 2, mix(m, t, e), w, (u - t) * e, 8 * (1 - g)), col, e * (1 - g)); } },
  pip(x, b, p, col, W, H) { const g = grow(p); [[285, 560, .43], [800, 1130, .43], [W / 2, 850, .62]].forEach(([cx, cy, s], i) => { const e = back(k(p, i * .12, .2)), last = i === 2, z = last ? mix(s * e, 1.02, g) : s * e; if (z < .02) return; const w = W * z, h = H * z, X = last ? mix(cx, W / 2, g) : cx, Y = last ? mix(cy, H / 2, g) : cy; pane(x, b, rect(X - w / 2, Y - h / 2, w, h, 40 * (1 - g)), col, Math.min(1, e) * (1 - g), [X - w / 2, Y - h / 2, w, h]); }); },
  diamonds(x, b, p, col, W, H) { const s = 275, g = grow(p); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const e = back(k(p, (i + j) * .022, .2)); if (e <= 0) continue; const r = mix(s * .64 * e, s + 6, g) / 2 * Math.SQRT2, cx = -10 + s * (i + .5), cy = s * (j + .5), a = mix(0, Math.PI / 4, g); pane(x, b, poly([0, 1, 2, 3].map(q => [cx + r * Math.cos(a + q * Math.PI / 2), cy + r * Math.sin(a + q * Math.PI / 2)])), col, Math.min(1, e) * (1 - g)); } },
  slice(x, b, p, col, W, H) { const g = grow(p), th = -.56, h = 330, L = 2600, c = Math.cos(th), s = Math.sin(th), rot = (u, v) => [W / 2 + u * c - v * s, H / 2 + u * s + v * c]; for (let i = -4; i <= 4; i++) { const e = out(k(p, Math.abs(i) * .03, IN - .12)), o = (1 - e) * (i & 1 ? -1 : 1) * L, hh = mix(h - 44, h + 6, g) / 2, v = i * h; pane(x, b, poly([rot(o - L / 2, v - hh), rot(o + L / 2, v - hh), rot(o + L / 2, v + hh), rot(o - L / 2, v + hh)]), col, 1 - g); } },
  lattice(x, b, p, col, W, H) { const s = 300, r0 = s / 2, r = r0 * (1 - .3 * out(k(p, 0, IN))) * (1 - grow(p)), clip = rect(0, 0, W, H), ln = new Path2D(); if (r > 1) for (let j = -1; j < H / r0 + 1; j++) for (let i = -1; i < 5; i++) { const cx = i * s + (j & 1 ? r0 : 0) + 60, cy = j * r0, d = poly([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]]); clip.addPath(d); ln.addPath(d); } x.save(); x.clip(clip, 'evenodd'); x.drawImage(b, 0, 0); x.restore(); edge(x, ln, col, k(p, 0, .12) * (1 - k(p, .85, .15))); },
  slices(x, b, p, col, W, H) { const g = grow(p), hs = [150, 250, 110, 300, 180, 90, 280, 200, 130, 230]; let y = 0; hs.forEach((h, i) => { const e = out(k(p, (i * 3 % 10) * .02, IN - .14)), d = i % 2 ? 1 : -1, x0 = d * ((1 - e) * W * 1.15 + (1 - g) * (60 + (i * 37 % 5) * 45)), m = 7 * (1 - g); pane(x, b, rect(x0 - 10, y + m, W + 20, h + 1 - 2 * m), col, 1 - g); y += h; }); },
  // extra.behind = the new scene without the presenter, extra.man(ctx, dx, dy, scale) draws the cut-out
  cutout(x, b, p, col, W, H, { behind, man }) { const g = grow(p), d = out(k(p, .22, .5)), w = (W + 40) * d; if (d > 0) pane(x, behind, rect(W / 2 - w / 2, -20, w, H + 40), col, 1 - k(p, .55, .25)); const up = q => 1 - back(k(p, q, .34)); for (const s of [-1, 1]) if (g < 1) man(x, s * 330 * (1 - g), 120 * (1 - g) + 1500 * up(s < 0 ? .1 : .16), mix(.84, 1, g)); man(x, 0, 1500 * up(0), 1); },
};
function whip(x, a, b, p, W) { // whole picture whips sideways with a real smear
  const e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2, v = Math.sin(p * Math.PI) ** 2 * 300, n = 32; for (let i = 0; i < n; i++) { x.globalAlpha = 1 / (i + 1); const d = -e * W + (i / (n - 1) - .5) * v; x.drawImage(a, d, 0); x.drawImage(b, W + d, 0); if (d > 0) x.drawImage(a, d - W, 0); if (d < -W) x.drawImage(b, 2 * W + d, 0); } x.globalAlpha = 1;
}
export function play(kind, x, a, b, p, col, extra) {
  const W = a.width, H = a.height; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; if (p >= 1) return x.drawImage(b, 0, 0);
  if (kind === 'blur' || kind === 'loop') return whip(x, a, b, p, W);
  x.drawImage(a, 0, 0); x.fillStyle = `rgba(3,4,14,${.45 * out(k(p, 0, IN))})`; x.fillRect(0, 0, W, H); if (!KIND[kind]) throw Error('unknown transition ' + kind);
  KIND[kind](x, b, p, col, W, H, extra);
}
// opening: presenter alone on black, then the place flashes on. t = seconds from the flash (negative before it)
export function reveal(x, t, scene, man) {
  const W = x.canvas.width, H = x.canvas.height; if (t < 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); man(x); return; }
  scene(); const f = 1 - k(t, 0, .42); if (f <= 0) return; const c = x.canvas, z = 1 + .5 * f; x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .8 * f; x.filter = `blur(${(30 * f).toFixed(1)}px)`; x.drawImage(c, W / 2 * (1 - z), H / 2 * (1 - z), W * z, H * z); x.filter = 'none'; x.globalAlpha = .55 * f * f; x.fillStyle = '#cfe6ff'; x.fillRect(0, 0, W, H); x.restore(); man(x);
}
