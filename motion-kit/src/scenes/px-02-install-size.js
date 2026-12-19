// Pixel split card: install size. A tall server rack (the big install) vs a tiny chip (the native engine).
// Params: big, bigSub, small, smallSub, badge.
import { stage, world, panel, box, rail, cube, mascot, titleChip, label, drop, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const BIG = g('big', '953 MB'), BIGS = g('bigSub', 'Blender 5.3'), SMALL = g('small', '1.7 MB'), SMALLS = g('smallSub', 'native binary'), BADGE = g('badge', '530× smaller');
  const st = stage(960), DUR = 3.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const dy1 = drop(t, 0.25, 60), dy2 = drop(t, 0.7, 60);
      st.frame((p) => {
        world(p, t, { scroll: 0 });
        // server rack
        const rx = 34, ry = 70 + dy1;
        panel(p, rx, ry, 74, 150, C.navy, C.steelL);
        for (let i = 0; i < 9; i++) {
          const y = ry + 8 + i * 15; R(p, rx + 6, y, 62, 11, C.ink); R(p, rx + 7, y + 1, 60, 9, C.navy2);
          for (let k = 0; k < 4; k++) R(p, rx + 10 + k * 5, y + 4, 2, 2, (Math.floor(t * 6 + i * 3 + k) % 5) ? C.green : C.yellow);
          R(p, rx + 40, y + 4, 22, 2, C.steel);
        }
        // rail + chip with a little cube on top
        rail(p, 150, 214, 96);
        const cx = 198, cy = 168 + dy2;
        R(p, cx - 22, cy + 8, 44, 30, C.ink);
        for (let k = 0; k < 6; k++) { R(p, cx - 26, cy + 12 + k * 4, 4, 2, C.steelL); R(p, cx + 22, cy + 12 + k * 4, 4, 2, C.steelL); }
        box(p, cx - 21, cy + 9, 42, 28, C.navy2, C.steelL);
        cube(p, cx, cy - 14, 10);
        mascot(p, 250, 226, t, { face: -1 });
      }, (ctx) => {
        titleChip(ctx, [['Install size', C.navy]], 540, 112, range(t, 0.05, 0.4));
        if (t > 0.45) { label(ctx, BIG, (34 + 37) * 4, (70 + dy1 + 75) * 4, { font: F.num(52), color: C.white, stroke: C.ink, sw: 14 }); label(ctx, BIGS, (34 + 37) * 4, (70 + dy1) * 4 - 30, { font: F.cap(30), color: C.white, stroke: C.navy, sw: 10 }); }
        if (t > 0.9) { label(ctx, SMALL, 198 * 4, (168 + dy2 + 23) * 4, { font: F.num(34), color: C.white }); label(ctx, SMALLS, 198 * 4, (168 + dy2 + 46) * 4 + 6, { font: F.cap(26), color: C.white, stroke: C.navy, sw: 10 }); }
        if (t > 1.5) {
          const k = ease.outBack(clamp((t - 1.5) / 0.35), 2);
          ctx.save(); ctx.translate(790, 330); ctx.rotate(-0.08); ctx.scale(k, k);
          ctx.font = F.num(44); const w = ctx.measureText(BADGE).width + 50;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -40 + 6, w, 80); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -40, w, 80);
          label(ctx, BADGE, 0, 3, { font: F.num(44), color: C.white }); ctx.restore();
        }
      });
    },
  };
}
