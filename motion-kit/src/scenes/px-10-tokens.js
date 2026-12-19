// Pixel split card: output tokens as coin stacks. Params: a, b, av, bv, badge, note.
import { stage, world, coin, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const A = g('a', 'Blender'), B = g('b', 'Sculta'), AV = +g('av', 294661), BV = +g('bv', 84551), BADGE = g('badge', '3.5× fewer tokens'), NOTE = g('note', 'avg of 12 models · Sculta benchmarks');
  const st = stage(960), DUR = 3.5, MAXC = 22;
  const na = MAXC, nb = Math.max(1, Math.round(MAXC * BV / AV));
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const ka = clamp((t - 0.3) / 1.4), kb = clamp((t - 0.3) / 1.4);
      st.frame((p) => {
        world(p, t);
        const stack = (cx, n, k) => { const m = Math.floor(n * k); for (let i = 0; i < m; i++) { R(p, cx - 12, 214 - i * 6, 24, 6, C.ink); R(p, cx - 11, 215 - i * 6, 22, 4, C.yellow); R(p, cx - 11, 215 - i * 6, 22, 1, C.cubeE); R(p, cx - 11, 218 - i * 6, 22, 1, C.cubeL); } return m; };
        const ma = stack(80, na, ka), mb = stack(190, nb, kb);
        if (ka < 1) coin(p, 77, 60 + Math.round(((t * 4) % 1) * (154 - ma * 6 - 60)));
        if (kb < 1 && mb < nb) coin(p, 187, 60 + Math.round(((t * 4) % 1) * (154 - mb * 6 - 60)));
        mascot(p, 240, 226, t, { face: -1, talk: t > 2.2 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['Output ', C.navy], ['tokens', C.red]], 540, 112, range(t, 0.05, 0.4));
        const va = Math.round(AV * ka), vb = Math.round(BV * kb);
        label(ctx, va.toLocaleString('en-US'), 80 * 4, (214 - Math.floor(na * ka) * 6) * 4 - 36, { font: F.mono(56), color: C.white, stroke: C.navy, sw: 10 });
        label(ctx, vb.toLocaleString('en-US'), 190 * 4, (214 - Math.floor(nb * kb) * 6) * 4 - 36, { font: F.mono(56), color: C.white, stroke: C.navy, sw: 10 });
        label(ctx, A, 80 * 4, 940 - 38, { font: F.cap(30), color: C.white, stroke: C.navy, sw: 10 });
        label(ctx, B, 190 * 4, 940 - 38, { font: F.cap(30), color: C.white, stroke: C.navy, sw: 10 });
        if (t > 1.9) {
          const k = ease.outBack(clamp((t - 1.9) / 0.3), 2);
          ctx.save(); ctx.translate(760, 400); ctx.rotate(-0.06); ctx.scale(k, k); ctx.font = F.num(38); const w = ctx.measureText(BADGE).width + 44;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -32, w, 72); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -38, w, 72);
          label(ctx, BADGE, 0, -2, { font: F.num(38), color: C.white }); ctx.restore();
          label(ctx, NOTE, 760, 470, { font: F.cap(20), color: C.white, stroke: C.navy, sw: 8 });
        }
      });
    },
  };
}
