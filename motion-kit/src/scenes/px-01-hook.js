// Pixel split card (top half, 1080×960): "Blender for AI agents".
// Muse walks up to a 3D-modelling hawker stall and a cube is served on the counter.
// Params: a (red word), b (rest of the title), press (stall signboard).
import { stage, world, cube, sparks, mascot, titleChip, label, drop, C, F, R, range, lerp, ease } from '../pixel.js';
import { stall } from '../sg-props.js';

export default async function (params) {
  const A = params.get('a') || 'Blender', B = params.get('b') || ' for AI agents', PRESS = params.get('press') || '3D MODELING';
  const st = stage(960), DUR = 3.0, SX = 128, SW = 128;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const mx = t < 1.0 ? Math.round(lerp(-20, 100, ease.outCubic(range(t, 0, 1.0)))) : 100;
      st.frame((p) => {
        world(p, t);
        stall(p, SX, 58, SW, 226);
        if (t > 0.85) { const dy = drop(t, 0.85, 30, 0.3); R(p, SX + 32, 134, 44, 3, C.grey); cube(p, SX + 54, 104 + dy, 12); }
        if (t > 1.0) sparks(p, SX + 54, 118, t - 1.0, 12, 6, 0.6);
        mascot(p, mx, 226, t, { walk: t < 1.0 ? 4 : 0, wave: t > 1.4 && t < 2.4 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [[A, C.red], [B, C.navy]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, PRESS, (SX + SW / 2) * 4, 67 * 4 + 2, { font: F.cap(30), color: C.cream });
      });
    },
  };
}
