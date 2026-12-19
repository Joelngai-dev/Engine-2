// Pixel-art kit for the split-screen explainer format: art is drawn on a low-res grid
// (1 art pixel = S screen pixels) with hard edges, text is drawn at full resolution on top.
// Everything is a pure function of t, so frames render deterministically.
import { rng, clamp, lerp, range, ease } from './core.js';

export const S = 4;                     // screen pixels per art pixel
export const PW = 1080 / S;             // art width (270)
export const GROUND = 226;              // art-pixel row where the grass starts (top-half stage)

export const C = {
  sky0: '#5b8de6', sky1: '#6f9eec', sky2: '#86b2f1', sky3: '#9fc5f5',
  cloud: '#ffffff', cloudSh: '#d9e7fb',
  city1: '#9cc9df', city2: '#82b6cf', cityWin: '#b8deec',
  grassL: '#86d966', grass: '#5bbb46', grassD: '#3f9a37',
  dirt: '#b8673a', dirtD: '#8d4b2a', dirtL: '#cf7f4e',
  navy: '#1d2747', navy2: '#28345e', navyL: '#3b4c86', steel: '#5d6e9e', steelL: '#8b9bcb',
  cubeT: '#ffc75e', cubeL: '#f7a11d', cubeR: '#e0612a', cubeE: '#fff1c4',
  red: '#d6391c', yellow: '#f7c843', ink: '#141826', white: '#ffffff', cream: '#fbf6e8', creamD: '#e6dcc2',
  green: '#4fd18b', mint: '#6cf0c0', teal: '#33bfb2', grey: '#c9d3e6',
  // mascot
  mBody: '#efe3c6', mShade: '#cdbd98', mLine: '#2a2438', mScreen: '#173a35', mFace: '#7cf5a8', mScarf: '#e2482a',
};

// ---------- stage ----------
export function stage(h = 960) {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = h;
  const ctx = cv.getContext('2d');
  const lo = document.createElement('canvas'); lo.width = PW; lo.height = h / S;
  const px = lo.getContext('2d');
  return {
    cv, ctx, px, w: PW, h: h / S,
    // draw art with art(px), then text/hi-res extras with hi(ctx)
    frame(art, hi) {
      px.clearRect(0, 0, lo.width, lo.height);
      art(px);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(lo, 0, 0, cv.width, cv.height);
      if (hi) { ctx.save(); hi(ctx); ctx.restore(); }
    },
  };
}

// ---------- primitives (integer art pixels, no anti-aliasing) ----------
export const R = (p, x, y, w, h, c) => { p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export function box(p, x, y, w, h, fill, line = C.ink) { R(p, x, y, w, h, line); R(p, x + 1, y + 1, w - 2, h - 2, fill); }
// filled convex polygon by scanline
export function poly(p, pts, c) {
  const ys = pts.map((q) => q[1]); const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  p.fillStyle = c;
  for (let y = y0; y < y1; y++) {
    const yc = y + 0.5; let a = Infinity, b = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1_] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((yc >= y1_ && yc < y2) || (yc >= y2 && yc < y1_)) { const x = x1 + ((yc - y1_) / (y2 - y1_)) * (x2 - x1); a = Math.min(a, x); b = Math.max(b, x); }
    }
    if (a < b) p.fillRect(Math.round(a), y, Math.round(b) - Math.round(a), 1);
  }
}
export function disc(p, cx, cy, r, c) {
  p.fillStyle = c;
  for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
    const s = Math.sqrt(Math.max(0, r * r - (y + 0.5) * (y + 0.5) + 0.3)); if (s <= 0) continue;
    p.fillRect(Math.round(cx - s), Math.round(cy + y), Math.round(2 * s), 1);
  }
}

// ---------- world ----------
const CLOUDS = (() => { const r = rng(7); return Array.from({ length: 7 }, (_, i) => ({ x: r() * 360 - 40, y: 14 + r() * 120, w: 14 + Math.floor(r() * 18), v: 2 + r() * 3 })); })();
function cloud(p, x, y, w) {
  R(p, x, y + 4, w, 4, C.cloud); R(p, x + 3, y + 2, w - 7, 2, C.cloud); R(p, x + 6, y, Math.max(4, w / 2 - 4), 2, C.cloud);
  R(p, x + 1, y + 8, w - 2, 1, C.cloudSh);
}
const CITY = (() => { const r = rng(3); const far = [], near = []; let x = 0; while (x < PW + 40) { const w = 8 + Math.floor(r() * 14); far.push({ x, w, h: 10 + Math.floor(r() * 22) }); x += w; } x = -6; while (x < PW + 40) { const w = 6 + Math.floor(r() * 12); near.push({ x, w, h: 6 + Math.floor(r() * 16) }); x += w + Math.floor(r() * 3); } return { far, near }; })();

// sky, clouds, skyline and ground. scroll = how far the world has moved (art px).
// The look comes from ?theme= (sg = Singapore heartland, the default; classic = the first kit's city).
export const THEME = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('theme')) || 'sg';
export function world(p, t, o = {}) { return THEME === 'classic' ? worldClassic(p, t, o) : worldSG(p, t, o); }
function worldClassic(p, t, { ground = GROUND, h = 240, scroll = t * 6, clouds = true } = {}) {
  const bands = [C.sky0, C.sky1, C.sky2, C.sky3];
  const bh = Math.ceil(ground / bands.length);
  bands.forEach((c, i) => R(p, 0, i * bh, PW, bh + 1, c));
  if (clouds) for (const c of CLOUDS) { const x = ((c.x - t * c.v) % (PW + 60) + PW + 60) % (PW + 60) - 40; if (c.y < ground - 40) cloud(p, x, c.y, c.w); }
  for (const b of CITY.far) { const x = ((b.x - scroll * 0.2) % (PW + 40) + PW + 40) % (PW + 40) - 20; R(p, x, ground - b.h, b.w, b.h, C.city1); }
  for (const b of CITY.near) { const x = ((b.x - scroll * 0.4) % (PW + 40) + PW + 40) % (PW + 40) - 20; R(p, x, ground - b.h, b.w, b.h, C.city2); for (let wy = ground - b.h + 3; wy < ground - 2; wy += 4) for (let wx = x + 2; wx < x + b.w - 2; wx += 3) R(p, wx, wy, 1, 1, C.cityWin); }
  R(p, 0, ground, PW, 1, C.grassL); R(p, 0, ground + 1, PW, 2, C.grass); R(p, 0, ground + 3, PW, 1, C.grassD);
  R(p, 0, ground + 4, PW, h - ground - 4, C.dirt);
  const off = Math.floor(scroll) % 12;
  for (let y = ground + 4, row = 0; y < h; y += 4, row++) {
    R(p, 0, y + 3, PW, 1, C.dirtD);
    for (let x = -off + (row % 2) * 6; x < PW; x += 12) { R(p, x, y, 1, 3, C.dirtD); R(p, x + 1, y, 4, 1, C.dirtL); }
  }
}

// ---------- Singapore heartland world ----------
export const SG = {
  sky: ['#4f9be0', '#68ace6', '#87c0ea', '#b0d4e8', '#e9dcbc'],
  tower: '#b2c7da', towerL: '#c4d5e5',
  wall: '#f1ece0', wallSh: '#ddd5c2', floor: '#d6ccb6', win: '#a9b4bf', deck: '#a59e90',
  paint: ['#6cc4b9', '#ee957f', '#f4cf74', '#84a9e0', '#b29de0'],
  conc: '#cfcbc1', concD: '#a3a095', pillar: '#bdb9ae',
  train: '#eef1f3', trainW: '#2e3a4a', trainS: '#d6391c',
  trunk: '#8a6a4a', leaf: '#3f9a37', leafL: '#6cc35a',
  kerb: '#dcd8cf', paver: '#c4775a', paverD: '#a35d44', paverL: '#d58d6e',
};
const wrap = (x, per, pad = 20) => ((x % per) + per) % per - pad;
const SGL = (() => {
  const r = rng(21), towers = [], blocks = [], trees = [];
  let x = 0; while (x < PW + 60) { const w = 9 + Math.floor(r() * 10); towers.push({ x, w, h: 46 + Math.floor(r() * 50), cap: r() < 0.4 }); x += w + 2 + Math.floor(r() * 8); }
  x = 4; let i = 0; while (x < PW + 90) { const w = 30 + Math.floor(r() * 14); blocks.push({ x, w, h: 44 + Math.floor(r() * 22), c: SG.paint[i++ % SG.paint.length] }); x += w + 10 + Math.floor(r() * 12); }
  x = 10; i = 0; while (x < PW + 90) { trees.push({ x, palm: i++ % 2 === 0, h: 20 + Math.floor(r() * 8) }); x += 50 + Math.floor(r() * 40); }
  return { towers, blocks, trees, tw: PW + 60, bw: PW + 90 };
})();
function hdb(p, x, top, w, ground, c) {
  const h = ground - top;
  R(p, x, top, w, h, SG.wall); R(p, x + w - 3, top, 3, h, SG.wallSh);
  R(p, x, top, w, 3, c); R(p, x + 2, top + 3, 4, h - 9, c);                    // roof band + paint stripe
  for (let y = top + 6; y < ground - 7; y += 5) {
    R(p, x + 6, y + 4, w - 9, 1, SG.floor);                                     // corridor ledge
    for (let wx = x + 8; wx < x + w - 5; wx += 4) R(p, wx, y + 1, 2, 2, SG.win);
  }
  R(p, x, ground - 6, w, 6, SG.deck);                                           // void deck
  for (let px_ = x + 1; px_ < x + w - 1; px_ += 6) R(p, px_, ground - 6, 2, 6, SG.wall);
}
function palm(p, x, ground, h) {
  for (let k = 0; k < h; k++) R(p, x + Math.round(Math.sin(k / h * 1.4) * 2), ground - k, 2, 1, SG.trunk);
  const tx = x + Math.round(Math.sin(1.4) * 2) + 1, ty = ground - h;
  for (const [dx, dy] of [[-7, 2], [7, 2], [-5, -2], [5, -2], [0, -4]]) {
    const n = 7; for (let k = 0; k < n; k++) R(p, tx + Math.round(dx * k / n), ty + Math.round(dy * k / n + (k * k) / 14), 2, 1, k > 3 ? SG.leaf : SG.leafL);
  }
  R(p, tx - 1, ty, 3, 2, SG.trunk);
}
function rainTree(p, x, ground, h) {
  R(p, x, ground - h + 6, 2, h - 6, SG.trunk);
  R(p, x - 10, ground - h - 2, 22, 6, SG.leaf); R(p, x - 7, ground - h - 5, 16, 3, SG.leafL); R(p, x - 12, ground - h + 2, 26, 3, SG.leaf);
}
function worldSG(p, t, { ground = GROUND, h = 240, scroll = t * 6, clouds = true, mrt = true } = {}) {
  const bh = Math.ceil(ground / SG.sky.length);
  SG.sky.forEach((c, i) => R(p, 0, i * bh, PW, bh + 1, c));
  if (clouds) for (const c of CLOUDS) { const x = ((c.x - t * c.v) % (PW + 60) + PW + 60) % (PW + 60) - 40; if (c.y < ground - 70) cloud(p, x, c.y, c.w); }
  for (const b of SGL.towers) {
    const x = wrap(b.x - scroll * 0.12, SGL.tw), top = ground - 14 - b.h;
    R(p, x, top, b.w, b.h + 14, SG.tower);
    for (let y = top + 3; y < ground - 14; y += 4) R(p, x + 1, y, b.w - 2, 1, SG.towerL);
    if (b.cap) { R(p, x + 2, top - 4, b.w - 4, 4, SG.tower); R(p, x + Math.floor(b.w / 2), top - 9, 1, 5, SG.tower); }
  }
  for (const b of SGL.blocks) hdb(p, wrap(b.x - scroll * 0.3, SGL.bw, 50), ground - b.h, b.w, ground, b.c);
  if (mrt) {
    const dy = ground - 42, off = scroll * 0.55;
    for (let x = wrap(-off, 48, 0) - 48; x < PW + 48; x += 48) { R(p, x + 20, dy + 5, 5, ground - dy - 5, SG.pillar); R(p, x + 23, dy + 5, 2, ground - dy - 5, SG.concD); R(p, x + 17, dy + 5, 11, 2, SG.concD); }
    const tx = Math.round(((t * 70) % 520) - 200 - off % 1);
    if (tx > -120 && tx < PW) {
      R(p, tx, dy - 9, 96, 9, SG.train); R(p, tx, dy - 7, 96, 3, SG.trainW); R(p, tx, dy - 3, 96, 1, SG.trainS);
      for (let k = 1; k < 4; k++) R(p, tx + k * 24, dy - 9, 1, 9, SG.concD);
      R(p, tx + 94, dy - 8, 2, 7, SG.trainS);
    }
    R(p, 0, dy, PW, 4, SG.conc); R(p, 0, dy + 4, PW, 1, SG.concD);
  }
  for (const tr of SGL.trees) { const x = wrap(tr.x - scroll * 0.8, SGL.bw, 30); tr.palm ? palm(p, x, ground, tr.h + 6) : rainTree(p, x, ground, tr.h); }
  R(p, 0, ground, PW, 1, C.grassL); R(p, 0, ground + 1, PW, 2, C.grass); R(p, 0, ground + 3, PW, 1, SG.kerb);
  R(p, 0, ground + 4, PW, h - ground - 4, SG.paver);
  const off = Math.floor(scroll) % 8;
  for (let y = ground + 4, row = 0; y < h; y += 3, row++) {
    R(p, 0, y + 2, PW, 1, SG.paverD);
    for (let x = -off + (row % 2) * 4; x < PW; x += 8) { R(p, x, y, 1, 2, SG.paverD); R(p, x + 1, y, 3, 1, SG.paverL); }
  }
}

// dark blueprint backdrop (used for "inside the engine" scenes)
export function blueprint(p, h, { fill = C.navy, line = C.navy2, step = 12 } = {}) {
  R(p, 0, 0, PW, h, fill);
  for (let x = 0; x < PW; x += step) R(p, x, 0, 1, h, line);
  for (let y = 0; y < h; y += step) R(p, 0, y, PW, 1, line);
}

// ---------- props ----------
export function hazard(p, x, y, w, h, t = 0, speed = 10) {
  R(p, x, y, w, h, C.ink);
  const o = Math.floor(t * speed) % 6;
  for (let i = -h - 6 + o; i < w; i += 6) for (let k = 0; k < h; k++) { const xx = x + i + k; if (xx >= x && xx + 3 <= x + w) R(p, xx, y + h - 1 - k, 3, 1, C.yellow); else if (xx >= x && xx < x + w) R(p, xx, y + h - 1 - k, Math.min(3, x + w - xx), 1, C.yellow); }
}
export function conveyor(p, x, y, w, t, speed = 12) {
  R(p, x, y, w, 7, C.ink); R(p, x + 1, y + 1, w - 2, 1, C.steelL);
  hazard(p, x + 1, y + 2, w - 2, 3, t, speed);
  R(p, x + 1, y + 5, w - 2, 1, C.steel);
}
export function rail(p, x, y, w) { R(p, x, y, w, 4, C.ink); R(p, x + 1, y + 1, w - 2, 2, C.steel); for (let i = x + 2; i < x + w - 2; i += 5) R(p, i, y + 1, 3, 2, C.navyL); }
export function panel(p, x, y, w, h, fill = C.navy, edge = C.steelL) { R(p, x + 1, y + 1, w, h, 'rgba(10,14,30,0.35)'); R(p, x, y, w, h, C.ink); R(p, x + 1, y + 1, w - 2, h - 2, edge); R(p, x + 2, y + 2, w - 4, h - 4, fill); }
export function card(p, x, y, w, h, fill = C.cream) { R(p, x + 2, y + 2, w, h, 'rgba(20,24,38,0.25)'); R(p, x, y, w, h, C.ink); R(p, x + 1, y + 1, w - 2, h - 2, fill); R(p, x + 1, y + h - 2, w - 2, 1, C.creamD); }

// isometric cube; s = half-width in art px. (cx, cy) = top vertex.
export function cube(p, cx, cy, s, cols = [C.cubeT, C.cubeL, C.cubeR]) {
  const hh = Math.round(s / 2), d = Math.round(s * 1.15);
  poly(p, [[cx, cy], [cx + s, cy + hh], [cx, cy + 2 * hh], [cx - s, cy + hh]], cols[0]);
  poly(p, [[cx - s, cy + hh], [cx, cy + 2 * hh], [cx, cy + 2 * hh + d], [cx - s, cy + hh + d]], cols[1]);
  poly(p, [[cx, cy + 2 * hh], [cx + s, cy + hh], [cx + s, cy + hh + d], [cx, cy + 2 * hh + d]], cols[2]);
  R(p, cx, cy + 2 * hh, 1, d, C.cubeE); // front edge highlight
  for (const [x, y] of [[cx, cy], [cx - s, cy + hh], [cx + s, cy + hh], [cx, cy + 2 * hh], [cx - s, cy + hh + d], [cx + s, cy + hh + d], [cx, cy + 2 * hh + d]]) R(p, x - 1, y - 1, 2, 2, C.cubeE);
}

export function gear(p, cx, cy, r, teeth, a, body = C.cubeL, dark = C.cubeR, hole = C.cream) {
  for (let i = 0; i < teeth; i++) {
    const t0 = a + (i / teeth) * Math.PI * 2, w = (Math.PI / teeth) * 0.55;
    const pt = (ang, rr) => [cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr];
    poly(p, [pt(t0 - w, r - 1), pt(t0 - w * 0.7, r + 4), pt(t0 + w * 0.7, r + 4), pt(t0 + w, r - 1)], dark);
  }
  disc(p, cx, cy, r, dark); disc(p, cx, cy, r - 2, body); disc(p, cx, cy, r * 0.55, dark); disc(p, cx, cy, r * 0.42, hole); disc(p, cx, cy, r * 0.2, dark);
}

export function coin(p, x, y, c = C.yellow) { R(p, x, y, 6, 6, C.ink); R(p, x + 1, y + 1, 4, 4, c); R(p, x + 2, y + 2, 2, 2, C.cubeL); R(p, x + 1, y + 1, 1, 1, C.cubeE); }
export function star(p, cx, cy, s = 1, c = C.yellow) {
  const k = s; R(p, cx - 1 * k, cy - 4 * k, 2 * k, 2 * k, c); R(p, cx - 5 * k, cy - 2 * k, 10 * k, 2 * k, c); R(p, cx - 3 * k, cy, 6 * k, 2 * k, c); R(p, cx - 4 * k, cy + 2 * k, 3 * k, 2 * k, c); R(p, cx + 1 * k, cy + 2 * k, 3 * k, 2 * k, c);
}
export function sparks(p, cx, cy, t, n = 8, seed = 1, life = 0.6) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, v = 10 + r() * 22, k = clamp(t / life);
    if (k <= 0 || k >= 1) continue;
    const x = cx + Math.cos(a) * v * k, y = cy + Math.sin(a) * v * k + 18 * k * k;
    R(p, x, y, k < 0.6 ? 2 : 1, k < 0.6 ? 2 : 1, i % 3 ? C.yellow : C.white);
  }
}

// ---------- mascot: "Termi", a little CRT computer on legs ----------
// (x, y) = point between the feet on the ground. walk: steps/sec (0 = standing). face: 1 right, -1 left.
export function termi(p, x, y, t, { walk = 0, face = 1, talk = 0, blinkSeed = 3, wave = 0 } = {}) {
  x = Math.round(x); y = Math.round(y);
  const ph = walk ? Math.floor(t * walk * 2) % 2 : 0;
  const bob = walk ? ph : (Math.floor(t * 1.5) % 2);
  const by = y - 6 - 15 - bob; // body top
  // legs + feet
  R(p, x - 4, y - 6, 2, 5 - (walk && ph ? 1 : 0), C.mLine); R(p, x + 2, y - 6, 2, 5 - (walk && !ph ? 1 : 0), C.mLine);
  R(p, x - 5 - (walk && ph ? 1 : 0), y - 2, 4, 2, C.mScarf); R(p, x + 1 + (walk && !ph ? 1 : 0), y - 2, 4, 2, C.mScarf);
  // neck
  R(p, x - 2, by + 14, 4, 2, C.mLine);
  // body (monitor)
  box(p, x - 9, by, 18, 15, C.mBody, C.mLine);
  R(p, x + (face > 0 ? 6 : -8), by + 1, 2, 13, C.mShade);
  R(p, x - 8, by + 13, 16, 1, C.mShade);
  // screen
  box(p, x - 7, by + 2, 13, 10, C.mScreen, C.mLine);
  const r = rng(blinkSeed); let blink = false; for (let k = 0, tt = 0.6 + r() * 2; k < 20; k++, tt += 1.8 + r() * 2.4) if (t > tt && t < tt + 0.12) blink = true;
  const ex = x - 1 + face;
  R(p, ex - 3, by + 5, 2, blink ? 1 : 2, C.mFace); R(p, ex + 2, by + 5, 2, blink ? 1 : 2, C.mFace);
  const open = talk ? (Math.sin(t * 22) > 0 ? 2 : 1) : 1;
  R(p, ex - 2, by + 8, 5, open, C.mFace); if (!talk) { R(p, ex - 3, by + 7, 1, 1, C.mFace); R(p, ex + 3, by + 7, 1, 1, C.mFace); }
  // antenna with blinking bulb
  R(p, x + 3, by - 3, 1, 3, C.mLine); R(p, x + 2, by - 5, 3, 2, Math.floor(t * 2) % 2 ? C.yellow : C.mScarf);
  // scarf
  R(p, x - 6, by + 15, 12, 2, C.mScarf); R(p, x + (face > 0 ? -7 : 5), by + 16, 2, 3 + (walk ? ph : 0), C.mScarf);
  // waving arm
  if (wave) { const up = Math.floor(t * 6) % 2; R(p, x + 9, by + 6 - up * 2, 2, 2, C.mLine); R(p, x + 11, by + 3 - up * 2, 2, 4, C.mLine); }
}

// ---------- mascot: Muse, a fuzzy beige plush with a cream face window ----------
const M = { fur: '#e9dcc4', furL: '#f5ede0', furD: '#d6c4a3', furDD: '#c7b391', rim: '#d9c7a6', line: '#5e4a35', face: '#fcebd0', faceD: '#f3dcb8', eye: '#1b1515', blush: '#f4aaa0' };
// half-width per row: hood (narrow), shoulders, round belly, hips
const MUSE_HW = [4, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8, 7];
const MUSE_FUZZ = (() => { const r = rng(5); return MUSE_HW.map(() => [r() < 0.3 ? 1 : 0, r() < 0.3 ? 1 : 0]); })();
const MUSE_SPECK = (() => { const r = rng(9); return Array.from({ length: 22 }, () => [Math.floor(r() * 20) - 10, 13 + Math.floor(r() * 13), r() < 0.55]); })();
const FACE_W = [3, 5, 6, 6, 6, 6, 6, 5, 3];
// (x, y) = point between the feet on the ground. Same options as the robot.
export function muse(p, x, y, t, { walk = 0, face = 1, talk = 0, blinkSeed = 3, wave = 0 } = {}) {
  x = Math.round(x); y = Math.round(y);
  const ph = walk ? Math.floor(t * walk * 2) % 2 : 0;
  const bob = walk ? ph : (Math.floor(t * 1.2) % 2);
  const H = MUSE_HW.length, top = y - 3 - H - bob;
  R(p, x - 11, y - 1, 22, 2, 'rgba(40,30,20,0.28)'); R(p, x - 8, y + 1, 16, 1, 'rgba(40,30,20,0.18)'); // ground shadow
  // legs: short, wide, close together
  for (const [lx, lift] of [[x - 7, walk && ph ? 1 : 0], [x + 1, walk && !ph ? 1 : 0]]) {
    R(p, lx, y - 5 - lift, 6, 5, M.line); R(p, lx + 1, y - 5 - lift, 4, 4, M.fur); R(p, lx + 1, y - 2 - lift, 4, 1, M.furD);
  }
  // arms: soft lumps hanging at the sides, drawn first so the body overlaps their inner edge
  const swing = walk ? (ph ? 1 : -1) : 0;
  const arm = (side, dy) => {
    const ax = side < 0 ? x - 16 : x + 10, ay = top + 13 + dy;
    R(p, ax + 1, ay, 4, 12, M.line); R(p, ax, ay + 1, 6, 10, M.line);
    R(p, ax + 1, ay + 1, 4, 10, M.fur); R(p, ax + 2, ay + 11, 2, 0, M.fur);
    R(p, ax + (side < 0 ? 1 : 3), ay + 8, 2, 3, M.furD);
  };
  arm(-1, swing);
  if (wave) {
    const up = Math.floor(t * 6) % 2, ax = x + 10, ay = top + 4 - up;
    R(p, ax + 1, ay, 4, 13, M.line); R(p, ax, ay + 1, 6, 11, M.line); R(p, ax + 1, ay + 1, 4, 11, M.fur); R(p, ax + 2, ay + 1, 2, 2, M.furL);
  } else arm(1, -swing);
  // body silhouette with a fuzzy edge
  MUSE_HW.forEach((hw, r) => { const [fl, fr] = MUSE_FUZZ[r]; R(p, x - hw - 1 - fl, top + r, 2 * hw + 2 + fl + fr, 1, M.line); });
  R(p, x - MUSE_HW[0] + 1, top - 1, 2 * MUSE_HW[0] - 2, 1, M.line);
  R(p, x - MUSE_HW[H - 1], top + H, 2 * MUSE_HW[H - 1], 1, M.line);
  MUSE_HW.forEach((hw, r) => {
    const yy = top + r; R(p, x - hw, yy, 2 * hw, 1, M.fur);
    R(p, x + hw - 2, yy, 2, 1, M.furD);                       // right-side shade
    if (r < 3) R(p, x - hw + 1, yy, 3, 1, M.furL);            // light on the hood
    if (r > H - 4) R(p, x - hw, yy, 2 * hw, 1, M.furD);       // shade under the belly
  });
  R(p, x - 6, top + 13, 6, 1, M.furL); R(p, x - 7, top + 14, 3, 1, M.furL); // belly highlight
  for (const [sx, sy, lt] of MUSE_SPECK) { const hw = MUSE_HW[sy]; if (Math.abs(sx) < hw - 2) R(p, x + sx, top + sy, 1, 1, lt ? M.furL : M.furD); }
  // face window with a fur rim
  const fx = x + (face < 0 ? -1 : 0), fy = top + 3;
  FACE_W.forEach((w, r) => R(p, fx - w - 1, fy + r, 2 * w + 2, 1, M.rim));
  FACE_W.forEach((w, r) => { if (r === 0 || r === FACE_W.length - 1) return; const ww = w - (r === 1 || r === FACE_W.length - 2 ? 1 : 0); R(p, fx - ww, fy + r, 2 * ww, 1, M.face); });
  R(p, fx - 5, fy + 7, 10, 1, M.faceD);
  // eyes, blink, blush, mouth
  const rr = rng(blinkSeed); let blink = false; for (let k = 0, tt = 0.8 + rr() * 2; k < 20; k++, tt += 2 + rr() * 2.4) if (t > tt && t < tt + 0.12) blink = true;
  if (blink) { R(p, fx - 4, fy + 4, 2, 1, M.eye); R(p, fx + 2, fy + 4, 2, 1, M.eye); }
  else { R(p, fx - 4, fy + 3, 2, 2, M.eye); R(p, fx + 2, fy + 3, 2, 2, M.eye); }
  R(p, fx - 6, fy + 5, 2, 1, M.blush); R(p, fx + 4, fy + 5, 2, 1, M.blush);
  if (talk && Math.sin(t * 22) > 0) { R(p, fx - 2, fy + 5, 3, 2, M.eye); R(p, fx - 1, fy + 6, 1, 1, M.blush); }
  else { R(p, fx - 2, fy + 5, 1, 1, M.eye); R(p, fx - 1, fy + 6, 2, 1, M.eye); R(p, fx + 1, fy + 5, 1, 1, M.eye); }
}

// The mascot every scene uses: ?char=muse (default) or ?char=robot.
export const CHAR = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('char')) || 'muse';
export function mascot(p, x, y, t, o) { return CHAR === 'robot' ? termi(p, x, y, t, o) : muse(p, x, y, t, o); }

// ---------- hi-res text ----------
export const F = {
  title: (s = 58) => `700 ${s}px "Pixelify Sans"`,
  body: (s = 40) => `500 ${s}px "Pixelify Sans"`,
  mono: (s = 44) => `400 ${s}px VT323`,
  cap: (s = 34) => `400 ${s}px Silkscreen`,
  num: (s = 56) => `700 ${s}px Silkscreen`, // clear digits for figures and badges
};

// title chip: spans = [[text, colour], ...]; centred at (cx, cy); k = pop-in 0..1
export function titleChip(ctx, spans, cx = 540, cy = 112, k = 1, size = 58) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); const sc = ease.outBack(clamp(k), 1.6); ctx.scale(sc, sc);
  ctx.font = F.title(size); ctx.textBaseline = 'middle';
  const widths = spans.map(([s]) => ctx.measureText(s).width); const tw = widths.reduce((a, b) => a + b, 0);
  const w = tw + 84, h = size + 40, x = -w / 2, y = -h / 2, n = 8;
  ctx.fillStyle = C.grey; notch(ctx, x + 8, y + 8, w, h, n);
  ctx.fillStyle = C.white; notch(ctx, x, y, w, h, n);
  let tx = -tw / 2; spans.forEach(([s, c], i) => { ctx.fillStyle = c || C.navy; ctx.fillText(s, tx, 3); tx += widths[i]; });
  ctx.restore();
}
function notch(ctx, x, y, w, h, n) { ctx.fillRect(x + n, y, w - 2 * n, h); ctx.fillRect(x, y + n, w, h - 2 * n); }

export function label(ctx, text, x, y, { font = F.body(36), color = C.navy, align = 'center', base = 'middle', stroke = null, sw = 12 } = {}) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base;
  if (stroke) { ctx.lineJoin = 'miter'; ctx.miterLimit = 2; ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

// pop-in helper for art-space offsets: returns integer drop offset (px) that lands at 0
export const drop = (t, t0, dist = 30, dur = 0.35) => Math.round((1 - ease.outBounce(clamp((t - t0) / dur))) * -dist);
export { rng, clamp, lerp, range, ease };
