// FULL-FRAME pixel card (1080×1920): "Inside the engine". Blueprint grid, code on the left,
// a CNC drill cuts four corner holes in a plate, the mascot rides a rail at the bottom.
// Params: title, code1, code2.
import { stage, blueprint, panel, rail, mascot, titleChip, label, poly, disc, R, C, F, range, ease, clamp, lerp } from '../pixel.js';

export default async function (params) {
  const TITLE = params.get('title') || 'Inside Sculta';
  const CODE = [params.get('code1') || 'box(4, 2, 0.4)', params.get('code2') || '| cut(cyl(0.5, 1))  x4'];
  const st = stage(1920), DUR = 5.0, H = 480;
  // plate in iso: top vertex P0, u axis (1, .5)*A, v axis (-1, .5)*B, thickness TH
  const P0 = [150, 236], A = 70, B = 44, TH = 10;
  const at = (a, b) => [P0[0] + a * A - b * B, P0[1] + a * A * 0.5 + b * B * 0.5];
  const HOLES = [[0.15, 0.2], [0.85, 0.2], [0.85, 0.8], [0.15, 0.8]];
  const T0 = 1.4, PER = 0.8; // first hole time, time per hole
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        blueprint(p, H);
        // code panel
        panel(p, 14, 70, 150, 62, C.navy2, C.steelL);
        // plate
        const k = ease.outBack(clamp((t - 0.6) / 0.4), 1.4), dy = Math.round((1 - k) * -60);
        const c0 = at(0, 0), c1 = at(1, 0), c2 = at(1, 1), c3 = at(0, 1);
        const sh = (q) => [q[0], q[1] + dy];
        poly(p, [sh(c3), sh(c2), [c2[0], c2[1] + TH + dy], [c3[0], c3[1] + TH + dy]], C.cubeL);
        poly(p, [sh(c2), sh(c1), [c1[0], c1[1] + TH + dy], [c2[0], c2[1] + TH + dy]], C.cubeR);
        poly(p, [sh(c0), sh(c1), sh(c2), sh(c3)], C.cubeT);
        // holes drilled so far
        HOLES.forEach(([a, b], i) => { const td = T0 + i * PER + 0.45; if (t > td) { const [x, y] = at(a, b); disc(p, x, y + dy + 0.5, 4.5, C.cubeR); disc(p, x, y + dy + 1, 3.5, C.ink); } });
        // drill gantry
        let hi = Math.min(3, Math.max(0, Math.floor((t - T0) / PER)));
        const ph = (t - T0 - hi * PER) / PER;
        const [tx, ty] = t < T0 ? at(0.15, 0.2) : at(...HOLES[hi]);
        let hx = tx, hy0 = ty + dy;
        if (t >= T0 && hi < 3 && ph > 0.7) { const [nx, ny] = at(...HOLES[hi + 1]); const m = ease.inOutCubic((ph - 0.7) / 0.3); hx = lerp(tx, nx, m); hy0 = lerp(ty, ny, m) + dy; }
        const down = t < T0 ? 0 : (ph < 0.25 ? ph / 0.25 : ph < 0.55 ? 1 : ph < 0.7 ? 1 - (ph - 0.55) / 0.15 : 0);
        const drillY = Math.round(hy0 - 34 + down * 28);
        R(p, 20, 150, 250, 6, C.ink); R(p, 21, 151, 248, 4, C.steel);
        R(p, Math.round(hx) - 9, 148, 18, 10, C.ink); R(p, Math.round(hx) - 8, 149, 16, 8, C.navyL);
        R(p, Math.round(hx) - 2, 158, 4, drillY - 158, C.steelL);
        R(p, Math.round(hx) - 8, drillY - 12, 16, 12, C.ink); R(p, Math.round(hx) - 7, drillY - 11, 14, 10, C.yellow);
        R(p, Math.round(hx) - 7, drillY - 5, 14, 2, C.ink);
        R(p, Math.round(hx) - 1, drillY, 2, 7, (Math.floor(t * 20) % 2 && down > 0.9) ? C.white : C.grey);
        if (down > 0.95) for (let i = 0; i < 6; i++) { const a = t * 30 + i; R(p, Math.round(hx + Math.cos(a) * (5 + (i % 3) * 2)), Math.round(hy0 + 4 + Math.sin(a) * 2), 1, 1, i % 2 ? C.yellow : C.cubeE); }
        // rail + mascot riding
        rail(p, 0, 420, 270);
        mascot(p, Math.round(lerp(40, 230, t / DUR)), 420, t, { walk: 4 });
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
