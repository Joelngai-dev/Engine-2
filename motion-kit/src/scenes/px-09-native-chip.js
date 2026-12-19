// Pixel split card: the native engine as a chip on a rail. Params: big, sub, alt.
import { stage, world, box, rail, cube, mascot, titleChip, label, drop, C, F, R, range } from '../pixel.js';

export default async function (params) {
  const BIG = params.get('big') || '1.7 MB', SUB = params.get('sub') || 'native · pure Rust', ALT = params.get('alt') || '0.8 MB WASM';
  const st = stage(960), DUR = 2.5;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const dy = drop(t, 0.15, 60);
      st.frame((p) => {
        world(p, t);
        rail(p, 30, 214, 210);
        const x = 85, y = 74 + dy, w = 100, h = 100;
        R(p, x + 4, y + 4, w, h, 'rgba(10,14,30,0.35)');
        for (let k = 0; k < 9; k++) { R(p, x + 8 + k * 10, y - 6, 4, 6, C.steelL); R(p, x + 8 + k * 10, y + h, 4, 6, C.steelL); R(p, x - 6, y + 8 + k * 10, 6, 4, C.steelL); R(p, x + w, y + 8 + k * 10, 6, 4, C.steelL); }
        box(p, x, y, w, h, C.navy2, C.ink); box(p, x + 6, y + 6, w - 12, h - 12, C.navy, C.steel);
        cube(p, 135, y + 14, 12);
        R(p, 140 + Math.round(Math.sin(t * 3) * 4), 214 - 2, 1, 1, C.white);
        mascot(p, 222, 214, t, { face: -1, wave: t > 1 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['The ', C.navy], ['native', C.red], [' engine', C.navy]], 540, 112, range(t, 0.05, 0.4));
        if (t > 0.35) { label(ctx, BIG, 540, (74 + dy + 66) * 4, { font: F.num(50), color: C.white }); label(ctx, SUB, 540, (74 + dy + 84) * 4, { font: F.cap(24), color: C.steelL }); }
        if (t > 1.0) label(ctx, 'or ' + ALT, 540, 900, { font: F.cap(30), color: C.white, stroke: C.navy, sw: 10 });
      });
    },
  };
}
