// Pixel split card: built in Rust, shown as a steaming chilli crab (the Rust language's crab). Params: a, b.
import { stage, world, mascot, titleChip, label, C, F, range } from '../pixel.js';
import { chilliCrab } from '../sg-props.js';

export default async function (params) {
  const A = params.get('a') || 'Built in ', B = params.get('b') || 'Rust';
  const st = stage(960), DUR = 2.5;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t);
        chilliCrab(p, 150, 128, t);
        mascot(p, 40, 226, t, { talk: 1 });
      }, (ctx) => {
        titleChip(ctx, [[A, C.navy], [B, C.red]], 540, 112, range(t, 0.05, 0.4));
        if (t > 0.6) label(ctx, 'memory-safe · fast', 540, 870, { font: F.cap(34), color: C.white, stroke: C.navy, sw: 12 });
      });
    },
  };
}
