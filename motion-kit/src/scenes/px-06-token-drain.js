// Pixel split card: an AI agent driving a heavy 3D app. A token meter drains, coins fly into a box that just says "...".
// Params: a (agent label), b (app label).
import { stage, world, panel, box, coin, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const A = params.get('a') || 'AI agent', B = params.get('b') || 'Blender';
  const st = stage(960), DUR = 4.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const fill = 1 - clamp((t - 0.4) / 3.2) * 0.9;
      st.frame((p) => {
        world(p, t);
        // token meter (left)
        panel(p, 22, 66, 44, 150, C.navy, C.steelL);
        const mh = Math.round(132 * fill); R(p, 30, 75 + 132 - mh, 28, mh, fill < 0.35 ? C.red : C.yellow);
        for (let y = 75; y < 207; y += 11) R(p, 30, y, 28, 1, 'rgba(20,24,38,0.35)');
        // agent chip (middle-left) + app box (right)
        box(p, 86, 120, 56, 34, C.cream, C.ink);
        panel(p, 172, 88, 80, 96, C.navy2, C.steelL);
        // flying coins
        for (let i = 0; i < 10; i++) {
          const k = ((t - 0.5 - i * 0.32) / 0.8); if (k <= 0 || k >= 1) continue;
          const x = 60 + k * 150, y = 110 - Math.sin(k * Math.PI) * 50 + k * 20;
          coin(p, Math.round(x), Math.round(y));
        }
        // loading dots in the app box
        for (let i = 0; i < 3; i++) R(p, 196 + i * 12, 150, 6, 6, Math.floor(t * 3) % 4 > i ? C.white : C.steel);
        mascot(p, 114, 226, t, { face: 1, talk: 0 });
      }, (ctx) => {
        titleChip(ctx, [[A, C.red], [' + ' + B, C.navy]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, 'TOKENS', 44 * 4, 236 * 4 - 30, { font: F.cap(28), color: C.white, stroke: C.navy, sw: 10 });
        label(ctx, A, 114 * 4, 137 * 4 + 2, { font: F.body(34), color: C.navy });
        label(ctx, B, 212 * 4, 112 * 4, { font: F.body(40), color: C.white });
        if (t > 2.4) label(ctx, 'slow + token hungry', 540, 760, { font: F.cap(34), color: C.white, stroke: C.red, sw: 12 });
      });
    },
  };
}
