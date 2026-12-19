// Pixel split card: built in Rust. Three meshed gears spin. Params: a, b.
import { stage, world, gear, mascot, titleChip, label, C, F, range } from '../pixel.js';

export default async function (params) {
  const A = params.get('a') || 'Built in ', B = params.get('b') || 'Rust';
  const st = stage(960), DUR = 2.5;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const a = t * 2.4;
      st.frame((p) => {
        world(p, t);
        gear(p, 100, 130, 34, 12, a);
        gear(p, 165, 92, 22, 8, -a * 34 / 22 + 0.2, C.steelL, C.navy, C.cream);
        gear(p, 178, 168, 26, 9, -a * 34 / 26 + 0.15, C.yellow, C.cubeL, C.cream);
        mascot(p, 40, 226, t, { talk: 1 });
      }, (ctx) => {
        titleChip(ctx, [[A, C.navy], [B, C.red]], 540, 112, range(t, 0.05, 0.4));
        if (t > 0.6) label(ctx, 'memory-safe · fast', 540, 870, { font: F.cap(34), color: C.white, stroke: C.navy, sw: 12 });
      });
    },
  };
}
