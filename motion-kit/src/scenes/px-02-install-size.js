// Pixel split card: install size. A whole HDB block is the big install; one void-deck
// letterbox is the small engine, and Muse posts it in.
// Params: big, bigSub, small, smallSub, badge.
import { stage, world, mascot, titleChip, label, C, F, R, range, ease, clamp, lerp } from '../pixel.js';
import { panel2 } from '../sg-props.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const BIG = g('big', '953 MB'), BIGS = g('bigSub', 'Blender 5.3'), SMALL = g('small', '1.7 MB'), SMALLS = g('smallSub', 'native binary'), BADGE = g('badge', '530× smaller');
  const st = stage(960), DUR = 3.0;
  const LB = { x: 146, y: 142, cols: 6, rows: 5, w: 15, h: 13 }, HOT = [3, 2];
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t, { scroll: 0 });
        const bx = 14, bw = 104, top = 48;
        R(p, bx - 1, top - 1, bw + 2, 226 - top + 1, C.ink); R(p, bx, top, bw, 226 - top, '#f1ece0'); R(p, bx + bw - 6, top, 6, 226 - top, '#ddd5c2');
        R(p, bx, top, bw, 5, '#ee957f'); R(p, bx + 4, top + 5, 8, 226 - top - 19, '#ee957f');
        for (let y = top + 10; y < 206; y += 9) { R(p, bx + 14, y + 7, bw - 20, 1, '#d6ccb6'); for (let x = bx + 16; x < bx + bw - 8; x += 9) { R(p, x, y + 1, 5, 4, '#a9b4bf'); R(p, x, y + 1, 5, 1, '#8d99a6'); } }
        R(p, bx, 212, bw, 14, '#a59e90'); for (let x = bx + 2; x < bx + bw - 2; x += 12) R(p, x, 212, 3, 14, '#f1ece0');
        panel2(p, LB.x - 3, LB.y - 3, LB.cols * LB.w + 6, LB.rows * LB.h + 6, '#6e7a8c');
        for (let c = 0; c < LB.cols; c++) for (let r = 0; r < LB.rows; r++) {
          const x = LB.x + c * LB.w, y = LB.y + r * LB.h, hot = c === HOT[0] && r === HOT[1] && t > 1.3;
          R(p, x, y, LB.w - 1, LB.h - 1, hot ? (Math.floor(t * 6) % 2 ? C.yellow : '#ffe18a') : '#c5cad6'); R(p, x + 3, y + 3, LB.w - 7, 2, C.ink); R(p, x + LB.w - 4, y + 7, 2, 2, '#5d6272');
        }
        const ex = LB.x + HOT[0] * LB.w + 3, ey = LB.y + HOT[1] * LB.h + 2;
        if (t > 0.6 && t < 1.3) { const k = ease.inOutCubic(range(t, 0.6, 1.3)); const x = lerp(232, ex, k), y = lerp(196, ey, k) - Math.sin(k * Math.PI) * 20; R(p, x, y, 9, 6, C.ink); R(p, x + 1, y + 1, 7, 4, C.white); R(p, x + 1, y + 1, 4, 2, C.creamD); }
        mascot(p, 248, 226, t, { face: -1, wave: t > 0.5 && t < 1.0 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['Install size', C.navy]], 540, 112, range(t, 0.05, 0.4));
        if (t > 0.3) { label(ctx, BIG, 66 * 4, 118 * 4, { font: F.num(56), color: C.white, stroke: C.ink, sw: 14 }); label(ctx, BIGS, 66 * 4, 118 * 4 + 64, { font: F.cap(30), color: C.white, stroke: C.navy, sw: 10 }); }
        if (t > 1.3) { const x = (LB.x + HOT[0] * LB.w + 7) * 4; label(ctx, SMALL, x, (LB.y - 24) * 4, { font: F.num(40), color: C.white, stroke: C.navy, sw: 12 }); label(ctx, SMALLS, x, (LB.y - 12) * 4, { font: F.cap(26), color: C.white, stroke: C.navy, sw: 10 }); }
        if (t > 1.6) {
          const k = ease.outBack(clamp((t - 1.6) / 0.35), 2);
          ctx.save(); ctx.translate(800, 300); ctx.rotate(-0.06); ctx.scale(k, k); ctx.font = F.num(44); const w = ctx.measureText(BADGE).width + 50;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -34, w, 80); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -40, w, 80);
          label(ctx, BADGE, 0, 3, { font: F.num(44), color: C.white }); ctx.restore();
        }
      });
    },
  };
}
