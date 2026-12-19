// Singapore props for the pixel kit: stalls, queues, MRT bits, a chilli crab. Art-pixel units. No text.
import { R, rng, C, SG } from './pixel.js';

export const WOOD = '#b9773f', WOODD = '#8f5528', WOODL = '#d39457', GREYP = '#8d93a3', GREYPL = '#c5cad6', GREYPD = '#5d6272';

export function panel2(p, x, y, w, h, fill = C.navy) { R(p, x, y, w, h, C.ink); R(p, x + 1, y + 1, w - 2, h - 2, fill); R(p, x + 1, y + 1, w - 2, 1, 'rgba(255,255,255,0.18)'); }

// striped awning with a scalloped edge
export function awning(p, x, y, w, a = C.red, b = C.white) {
  R(p, x - 1, y - 1, w + 2, 10, C.ink);
  for (let i = 0; i < w; i += 6) {
    const c = (i / 6) % 2 ? b : a, ww = Math.min(6, w - i);
    R(p, x + i, y, ww, 8, c); R(p, x + i + 1, y + 8, Math.max(0, ww - 2), 1, c); R(p, x + i + 2, y + 9, Math.max(0, ww - 4), 1, c);
  }
}
// hawker-stall front: signboard, awning, dark interior, wooden counter, tiled base. Counter top at y + 78.
export function stall(p, x, y, w, ground, { sign = C.navy, awnA = C.red } = {}) {
  panel2(p, x + 4, y, w - 8, 18, sign);
  awning(p, x, y + 20, w, awnA);
  R(p, x + 2, y + 30, w - 4, ground - y - 30, C.ink); R(p, x + 3, y + 30, w - 6, ground - y - 30, C.cream);
  R(p, x + 8, y + 34, w - 16, 44, C.navy2);
  for (let sy = y + 46; sy < y + 76; sy += 14) R(p, x + 9, sy, w - 18, 2, C.navyL);
  R(p, x + 4, y + 78, w - 8, 4, WOODL); R(p, x + 4, y + 82, w - 8, 10, WOOD); R(p, x + 4, y + 91, w - 8, 1, WOODD);
  for (let ty = y + 96; ty < ground - 1; ty += 6) for (let tx = x + 4 + ((ty / 6) % 2) * 3; tx < x + w - 5; tx += 6) R(p, tx, ty, 5, Math.min(5, ground - 1 - ty), C.creamD);
}

// tiny person holding an optional star
export function person(p, x, y, t, i, { star = false } = {}) {
  const r = rng(i * 7 + 1);
  const shirt = ['#e8735a', '#5b8fd6', '#3fb3a6', '#f2c14e', '#9a7fd1', '#ffffff', '#4fd18b'][i % 7];
  const skin = ['#f1c9a5', '#d9a27a', '#b07a52'][Math.floor(r() * 3)];
  const b = (Math.floor(t * 2.5) + i) % 2, hy = y - 24 - b;
  R(p, x - 4, hy - 1, 8, 9, C.ink); R(p, x - 3, hy, 6, 7, skin); R(p, x - 3, hy, 6, 2, '#2a2020');
  R(p, x - 1, hy + 3, 1, 1, C.ink); R(p, x + 1, hy + 3, 1, 1, C.ink);
  R(p, x - 5, hy + 8, 10, 10 + b, C.ink); R(p, x - 4, hy + 8, 8, 9 + b, shirt);
  R(p, x - 4, y - 6, 3, 6, '#3b3f55'); R(p, x + 1, y - 6, 3, 6, '#3b3f55');
  if (star) { const sx = x + 6, sy = hy - 2; R(p, sx + 5, hy + 10, 2, 6, skin); R(p, sx + 5, sy + 6, 1, 4, C.ink); R(p, sx + 4, sy, 2, 2, C.yellow); R(p, sx + 1, sy + 2, 8, 2, C.yellow); R(p, sx + 2, sy + 4, 6, 1, C.yellow); R(p, sx + 1, sy + 5, 3, 2, C.yellow); R(p, sx + 6, sy + 5, 3, 2, C.yellow); }
}

// side-on MRT train; y = rail top
export function train(p, x, y, len, h = 14) {
  R(p, x, y - h, len, h, C.ink); R(p, x + 1, y - h + 1, len - 2, h - 2, SG.train);
  R(p, x + 1, y - h + 3, len - 2, Math.round(h / 3), SG.trainW);
  for (let k = 8; k < len - 8; k += 12) R(p, x + k, y - h + 3, 1, Math.round(h / 3), SG.train);
  R(p, x + 1, y - 5, len - 2, 2, SG.trainS); R(p, x + 1, y - 3, len - 2, 1, '#2e8b57');
  for (let k = 30; k < len - 4; k += 40) { R(p, x + k, y - h + 1, 1, h - 2, SG.concD); R(p, x + k + 3, y - h + Math.round(h / 3) + 4, 8, Math.round(h / 2), C.grey); }
  R(p, x + len - 3, y - h + 2, 2, 3, C.yellow);
}

// chilli crab on a plate, centred on (cx, cy)
export function chilliCrab(p, cx, cy, t) {
  const red = '#d8401f', redD = '#9d2a12', redL = '#f2774c';
  for (let r = -8; r <= 8; r++) { const w = Math.round(Math.sqrt(1 - (r / 9) ** 2) * 54); R(p, cx - w, cy + 16 + r, 2 * w, 1, Math.abs(r) >= 7 ? GREYPL : C.white); }
  for (let r = -5; r <= 5; r++) { const w = Math.round(Math.sqrt(1 - (r / 6) ** 2) * 42); R(p, cx - w, cy + 16 + r, 2 * w, 1, '#e8512b'); }
  const rr = rng(4); for (let k = 0; k < 16; k++) R(p, cx - 38 + Math.floor(rr() * 76), cy + 12 + Math.floor(rr() * 9), 2, 1, k % 2 ? '#f39a3a' : '#b83214');
  for (let k = 0; k < 3; k++) { const o = (Math.floor(t * 8) + k) % 2; for (const s of [-1, 1]) { const lx = s < 0 ? cx - 30 - k * 3 : cx + 20 + k * 3; R(p, lx, cy + 3 + k * 3 - o, 10, 2, redD); R(p, lx + (s < 0 ? 0 : 8), cy + 5 + k * 3 - o, 2, 4, redD); } }
  for (let r = -10; r <= 10; r++) { const w = Math.round(Math.sqrt(1 - (r / 11) ** 2) * 24); R(p, cx - w - 1, cy + r, 2 * w + 2, 1, C.ink); R(p, cx - w, cy + r, 2 * w, 1, r < -4 ? redL : r > 5 ? redD : red); }
  const sn = Math.floor(t * 4) % 2;
  for (const s of [-1, 1]) {
    const ax = cx + s * 28, ay = cy - 16;
    R(p, cx + s * 18 - 2, cy - 9, 5, 8, redD);
    R(p, ax - 6, ay - 2, 12, 11, C.ink); R(p, ax - 5, ay - 1, 10, 9, red); R(p, ax - 4, ay, 4, 2, redL);
    const ux = s < 0 ? ax - 5 : ax + 1; R(p, ux, ay - 8 - sn * 2, 5, 7, C.ink); R(p, ux + 1, ay - 7 - sn * 2, 3, 6, redL);
    const lx = s < 0 ? ax + 1 : ax - 5; R(p, lx, ay - 6 + sn, 4, 5, C.ink); R(p, lx + 1, ay - 5 + sn, 2, 4, red);
  }
  for (const s of [-1, 1]) { R(p, cx + s * 6 - 1, cy - 15, 2, 5, redD); R(p, cx + s * 6 - 2, cy - 19, 5, 5, C.ink); R(p, cx + s * 6 - 1, cy - 18, 3, 3, C.white); R(p, cx + s * 6, cy - 17, 1, 1, C.ink); }
  R(p, cx - 4, cy - 2, 8, 1, redD);
  for (let k = 0; k < 3; k++) { const ph = (t * 1.2 + k / 3) % 1; R(p, cx - 14 + k * 14 + Math.round(Math.sin(ph * 6 + k) * 2), Math.round(cy - 24 - ph * 24), 2, 3, `rgba(255,255,255,${(0.8 * (1 - ph)).toFixed(2)})`); }
}

// fare-gantry cabinet (x = left edge, y = ground)
export function gantry(p, x, y, light = C.green) {
  R(p, x, y - 34, 18, 34, C.ink); R(p, x + 1, y - 33, 16, 33, GREYPL); R(p, x + 1, y - 33, 16, 3, C.white); R(p, x + 13, y - 30, 4, 30, GREYP);
  R(p, x + 3, y - 30, 9, 6, C.yellow); R(p, x + 4, y - 29, 7, 4, '#ffe18a');
  R(p, x + 3, y - 22, 9, 4, C.ink); R(p, x + 4, y - 21, 7, 2, light);
}

// pixel question mark (decoration)
export function qmark(p, x, y, c = C.white) { R(p, x, y, 4, 1, c); R(p, x - 1, y + 1, 1, 2, c); R(p, x + 4, y + 1, 1, 2, c); R(p, x + 3, y + 3, 1, 1, c); R(p, x + 2, y + 4, 1, 2, c); R(p, x + 2, y + 7, 1, 1, c); }
