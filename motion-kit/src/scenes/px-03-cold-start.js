// Pixel split card: cold start race. Two lanes; the slow bar crawls, the fast one snaps full.
// Params: a, b (lane names), ams, bms (milliseconds), badge.
import { stage, world, panel, box, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const A = g('a', 'Blender'), B = g('b', 'Sculta'), AMS = +g('ams', 1306.8), BMS = +g('bms', 15.3), BADGE = g('badge', '85× faster');
  const st = stage(960), DUR = 2.5;
  const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' ms';
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const ka = clamp((t - 0.3) / 1.9), kb = ease.outCubic(clamp((t - 0.3) / 0.12));
      st.frame((p) => {
        world(p, t, { scroll: t * 30 });
        panel(p, 16, 62, 238, 132, C.navy, C.steelL);
        for (const [i, k, col] of [[0, ka, C.steel], [1, kb, C.cubeL]]) {
          const y = 92 + i * 50; R(p, 76, y, 164, 18, C.ink); R(p, 77, y + 1, 162, 16, C.navy2);
          const w = Math.round(160 * k); if (w > 0) { R(p, 78, y + 2, w, 14, col); R(p, 78, y + 2, w, 2, i ? C.cubeT : C.steelL); }
          for (let x = 78; x < 238; x += 16) R(p, x, y + 18, 1, 2, C.steel);
        }
        mascot(p, 30 + Math.round(t * 30) % 300 - 20, 226, t, { walk: 6 });
      }, (ctx) => {
        titleChip(ctx, [['Cold start', C.red], [' + GLB export', C.navy]], 540, 112, range(t, 0.05, 0.4), 52);
        label(ctx, A, 70 * 4 - 20, 101 * 4, { font: F.body(40), color: C.white, align: 'right' });
        label(ctx, B, 70 * 4 - 20, 151 * 4, { font: F.body(40), color: C.cubeT, align: 'right' });
        label(ctx, fmt(AMS * ka), 238 * 4, 101 * 4 + 52, { font: F.mono(48), color: C.grey, align: 'right' });
        label(ctx, fmt(BMS * kb), 238 * 4, 151 * 4 + 52, { font: F.mono(48), color: C.cubeT, align: 'right' });
        if (t > 1.0) {
          const k = ease.outBack(clamp((t - 1.0) / 0.3), 2);
          ctx.save(); ctx.translate(540, 845); ctx.scale(k, k); ctx.font = F.num(44); const w = ctx.measureText(BADGE).width + 50;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -36, w, 76); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -42, w, 76);
          label(ctx, BADGE, 0, -2, { font: F.num(44), color: C.white }); ctx.restore();
        }
      });
    },
  };
}
