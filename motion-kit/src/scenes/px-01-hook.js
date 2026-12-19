// Pixel split-screen card (top half, 1080×960): "Blender for AI agents".
// A hydraulic press stamps a raw block into a 3D cube on a conveyor; the mascot walks in and waves.
// Params: a (red word), b (rest of the title), press (press label).
import { stage, world, conveyor, cube, panel, hazard, sparks, mascot, titleChip, label, C, F, R, range, ease, lerp } from '../pixel.js';

export default async function (params) {
  const A = params.get('a') || 'Blender', B = params.get('b') || ' for AI agents', PRESS = params.get('press') || '3D MODELING';
  const st = stage(960), DUR = 3.0;
  const GREY = ['#d5dae6', '#a3abc0', '#7d86a0'];
  const headAt = (t) => {
    if (t < 0.7) return 70;
    if (t < 0.85) return Math.round(lerp(70, 136, ease.inCubic(range(t, 0.7, 0.85))));
    if (t < 1.1) return 136;
    return Math.round(lerp(136, 70, ease.outCubic(range(t, 1.1, 1.5))));
  };
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const hy = headAt(t);
      st.frame((p) => {
        world(p, t);
        conveyor(p, 70, 198, 130, t < 1.6 ? 0 : t);
        const stamped = t >= 0.85;
        const cx = 135 + (t > 1.6 ? Math.round((t - 1.6) * 12) : 0);
        cube(p, cx, 151, 22, stamped ? undefined : GREY);
        // press column, head and stripe
        R(p, 121, 0, 28, hy, C.ink); R(p, 122, 0, 26, hy, C.steel); R(p, 124, 0, 4, hy, C.steelL);
        panel(p, 80, hy, 110, 13, C.navy2, C.steel);
        hazard(p, 82, hy + 12, 106, 3, 0);
        if (t > 0.85) sparks(p, 135, 150, t - 0.85, 12, 4, 0.55);
        const tx = t < 1.2 ? Math.round(lerp(-15, 40, range(t, 0, 1.2))) : 40;
        mascot(p, tx, 226, t, { walk: t < 1.2 ? 4 : 0, wave: t > 1.4 && t < 2.4 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [[A, C.red], [B, C.navy]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, PRESS, 540, (hy + 6.5) * 4, { font: F.cap(26), color: C.white });
      });
    },
  };
}
