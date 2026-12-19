// Pixel split card: output tokens as two hawker receipts printing out, one long, one short.
// Params: a, b, av, bv, badge, note.
import { stage, world, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';
import { GREYPL, GREYP, GREYPD } from '../sg-props.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const A = g('a', 'Blender'), B = g('b', 'Sculta'), AV = +g('av', 294661), BV = +g('bv', 84551), BADGE = g('badge', '3.5× fewer tokens'), NOTE = g('note', 'avg of 12 models · Sculta benchmarks');
  const st = stage(960), DUR = 3.5, MAXL = 136;
  const LA = MAXL, LBn = Math.max(8, Math.round(MAXL * BV / AV)), CX = [70, 168];
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const k = clamp((t - 0.3) / 1.4);
      st.frame((p) => {
        world(p, t);
        [LA, LBn].forEach((L, i) => {
          const cx = CX[i], len = Math.round(L * k), x = cx - 22;
          // paper with printed rows and a torn edge
          if (len > 0) {
            R(p, x, 66, 44, len, C.ink); R(p, x + 1, 66, 42, len, C.white);
            for (let y = 72; y < 64 + len - 4; y += 5) { R(p, x + 5, y, 18 + ((y * 7) % 11), 1, '#b9bcc8'); R(p, x + 33, y, 6, 1, '#b9bcc8'); }
            for (let z = 0; z < 44; z += 4) R(p, x + z, 66 + len, 2, 2, C.ink);
          }
          // printer
          R(p, cx - 30, 46, 60, 22, C.ink); R(p, cx - 29, 47, 58, 20, GREYPL); R(p, cx - 29, 47, 58, 3, C.white); R(p, cx - 26, 62, 52, 4, GREYPD);
          R(p, cx + 18, 52, 6, 4, (Math.floor(t * 6) % 2 && k < 1) ? C.green : GREYP);
        });
        mascot(p, 240, 226, t, { face: -1, talk: t > 2.2 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['Output ', C.navy], ['tokens', C.red]], 540, 112, range(t, 0.05, 0.4));
        const vals = [Math.round(AV * k), Math.round(BV * k)];
        [LA, LBn].forEach((L, i) => {
          label(ctx, [A, B][i], CX[i] * 4 - 20, 56 * 4 + 2, { font: F.cap(26), color: C.navy });
          label(ctx, vals[i].toLocaleString('en-US'), CX[i] * 4, (66 + Math.round(L * k)) * 4 + 44, { font: F.mono(56), color: C.white, stroke: C.navy, sw: 10 });
        });
        if (t > 1.9) {
          const kk = ease.outBack(clamp((t - 1.9) / 0.3), 2);
          ctx.save(); ctx.translate(690, 600); ctx.rotate(-0.06); ctx.scale(kk, kk); ctx.font = F.num(38); const w = ctx.measureText(BADGE).width + 44;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -32, w, 72); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -38, w, 72);
          label(ctx, BADGE, 0, -2, { font: F.num(38), color: C.white }); ctx.restore();
          label(ctx, NOTE, 690, 670, { font: F.cap(20), color: C.white, stroke: C.navy, sw: 8 });
        }
      });
    },
  };
}
