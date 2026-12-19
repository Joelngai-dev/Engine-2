// Pixel split card: call to action. A monitor showing a spinning cube, chip with a bouncing arrow.
// Params: title, chip.
import { stage, world, panel, poly, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const TITLE = params.get('title') || 'Link + full setup guide', CHIP = params.get('chip') || 'Description below';
  const st = stage(960), DUR = 3.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t);
        panel(p, 75, 56, 120, 86, C.navy, C.steelL);
        R(p, 125, 142, 20, 10, C.ink); R(p, 105, 152, 60, 5, C.ink); R(p, 106, 153, 58, 3, C.steel);
        // spinning cube on screen (rotating iso square)
        const a = t * 2, cx = 135, cy = 92, s = 18;
        const pt = (k) => [cx + Math.cos(a + k * Math.PI / 2) * s, cy + Math.sin(a + k * Math.PI / 2) * s * 0.5];
        const top = [0, 1, 2, 3].map(pt);
        const H = 18;
        for (let k = 0; k < 4; k++) { const q1 = top[k], q2 = top[(k + 1) % 4]; if (q1[1] + q2[1] > 2 * cy - 2) poly(p, [q1, q2, [q2[0], q2[1] + H], [q1[0], q1[1] + H]], k % 2 ? C.cubeL : C.cubeR); }
        poly(p, top, C.cubeT);
        mascot(p, 60, 226, t, { talk: 1 });
      }, (ctx) => {
        titleChip(ctx, [['Link', C.red], [TITLE.replace(/^Link/, ''), C.navy]], 540, 112, range(t, 0.05, 0.4), 54);
        const k = ease.outBack(clamp((t - 0.4) / 0.3), 2);
        if (k > 0) {
          ctx.save(); ctx.translate(540, 720); ctx.scale(k, k); ctx.font = F.title(54); const w = ctx.measureText(CHIP).width + 60;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 7, -36, w, 80); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -43, w, 80);
          label(ctx, CHIP, 0, -2, { font: F.title(54), color: C.white }); ctx.restore();
          const b = Math.abs(Math.sin(t * 6)) * 18; ctx.fillStyle = C.white; ctx.strokeStyle = C.navy; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(500, 790 + b); ctx.lineTo(580, 790 + b); ctx.lineTo(540, 840 + b); ctx.closePath(); ctx.stroke(); ctx.fill();
        }
      });
    },
  };
}
