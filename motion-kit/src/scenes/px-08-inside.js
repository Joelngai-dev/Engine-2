// FULL-FRAME pixel card (1080×1920): "Inside Sculta". Blueprint grid, code on the left;
// the plate assembles from falling tiles, then four corner holes pop out one by one.
// Muse types on a laptop on the void-deck floor. Params: title, code1, code2.
import { stage, blueprint, panel, mascot, titleChip, label, poly, disc, sparks, R, C, F, range, ease, clamp } from '../pixel.js';
import { GREYPL, GREYP } from '../sg-props.js';

export default async function (params) {
  const TITLE = params.get('title') || 'Inside Sculta';
  const CODE = [params.get('code1') || 'box(4, 2, 0.4)', params.get('code2') || '| cut(cyl(0.5, 1))  x4'];
  const st = stage(1920), DUR = 5.0, H = 480;
  const P0 = [150, 236], A = 70, B = 44, TH = 10, NA = 8, NB = 5;
  const at = (a, b) => [P0[0] + a * A - b * B, P0[1] + a * A * 0.5 + b * B * 0.5];
  const HOLES = [[0.15, 0.2], [0.85, 0.2], [0.85, 0.8], [0.15, 0.8]];
  const T0 = 1.4, PER = 0.8;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        blueprint(p, H);
        panel(p, 14, 70, 150, 62, C.navy2, C.steelL);
        const built = t > 1.35;
        if (built) {
          const c0 = at(0, 0), c1 = at(1, 0), c2 = at(1, 1), c3 = at(0, 1);
          poly(p, [c3, c2, [c2[0], c2[1] + TH], [c3[0], c3[1] + TH]], C.cubeL);
          poly(p, [c2, c1, [c1[0], c1[1] + TH], [c2[0], c2[1] + TH]], C.cubeR);
          poly(p, [c0, c1, c2, c3], C.cubeT);
        } else {
          for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) {
            const ta = 0.5 + ((i + j * NA) / (NA * NB)) * 0.8; if (t < ta) continue;
            const dy = Math.round((1 - ease.outCubic(clamp((t - ta) / 0.18))) * -40);
            const q = [at(i / NA, j / NB), at((i + 1) / NA, j / NB), at((i + 1) / NA, (j + 1) / NB), at(i / NA, (j + 1) / NB)].map(([x, y]) => [x, y + dy]);
            poly(p, q, (i + j) % 2 ? C.cubeT : '#ffd27a');
          }
        }
        HOLES.forEach(([a, b], i) => {
          const td = T0 + i * PER + 0.45, [x, y] = at(a, b);
          if (t > td) { disc(p, x, y + 0.5, 4.5, C.cubeR); disc(p, x, y + 1, 3.5, C.ink); }
          const k = (t - td) / 0.5;
          if (k > 0 && k < 1) { const py = Math.round(y - k * 30); disc(p, x, py, 3.5, C.cubeT); R(p, x - 3, py, 7, 3, C.cubeL); sparks(p, x, y, t - td, 8, 3 + i, 0.5); }
        });
        // void-deck floor, laptop, Muse
        R(p, 0, 420, 270, 60, GREYPL); R(p, 0, 420, 270, 2, C.ink);
        for (let y = 426; y < 480; y += 8) R(p, 0, y, 270, 1, GREYP);
        for (let x = 0; x < 270; x += 16) R(p, x, 422, 1, 58, GREYP);
        R(p, 30, 404, 34, 16, C.ink); R(p, 31, 405, 32, 14, C.navy); for (let k = 0; k < 3; k++) R(p, 34, 408 + k * 4, 8 + ((k * 7 + Math.floor(t * 4)) % 18), 1, C.mint);
        R(p, 26, 418, 42, 3, C.ink); R(p, 27, 418, 40, 2, '#c5cad6');
        mascot(p, 86, 420, t, { face: -1, talk: 1 });
      }, (ctx) => {
        titleChip(ctx, [[TITLE, C.navy]], 540, 150, range(t, 0.05, 0.4), 64);
        CODE.forEach((s, i) => { const k = clamp((t - 0.3 - i * 0.5) / 0.5), n = Math.floor(s.length * k); if (n > 0) label(ctx, s.slice(0, n), 26 * 4, (88 + i * 26) * 4, { font: F.mono(52), color: i ? C.cubeT : C.mint, align: 'left' }); });
        const done = HOLES.filter((_, i) => t > T0 + i * PER + 0.45).length;
        label(ctx, `${done}/4 corner holes`, 540, 1300, { font: F.cap(44), color: C.white });
        label(ctx, 'headless · no GUI · text in, mesh out', 540, 1380, { font: F.cap(28), color: C.steelL });
      });
    },
  };
}
