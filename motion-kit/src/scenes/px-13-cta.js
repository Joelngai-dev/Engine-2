// Pixel split card: call to action on an MRT wayfinding sign, with a bouncing arrow.
// Params: title, chip.
import { stage, world, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';
import { GREYPL, GREYP } from '../sg-props.js';

export default async function (params) {
  const TITLE = params.get('title') || 'Link + full setup guide', CHIP = params.get('chip') || 'Description below';
  const st = stage(960), DUR = 3.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const k = ease.outBack(clamp((t - 0.3) / 0.35), 1.6), sy = Math.round((1 - k) * -40);
      st.frame((p) => {
        world(p, t, { mrt: false });
        // station: ceiling beam, pillars, floor
        R(p, 0, 46, 270, 6, C.ink); R(p, 0, 47, 270, 4, '#d6d0be');
        for (const x of [8, 248]) { R(p, x, 52, 14, 174, C.ink); R(p, x + 1, 52, 12, 174, '#e9e2d0'); R(p, x + 9, 52, 4, 174, '#cfc6ad'); }
        R(p, 0, 204, 270, 22, GREYPL); R(p, 0, 204, 270, 2, C.yellow); for (let x = 0; x < 270; x += 18) R(p, x, 206, 1, 20, GREYP);
        // hanging sign
        R(p, 70, 52, 2, 22 + sy, C.ink); R(p, 198, 52, 2, 22 + sy, C.ink);
        R(p, 36, 74 + sy, 198, 38, C.ink); R(p, 37, 75 + sy, 196, 36, '#2b2f3a'); R(p, 37, 75 + sy, 196, 3, C.yellow);
        mascot(p, 135, 204, t, { talk: 1, wave: 1 });
      }, (ctx) => {
        titleChip(ctx, [['Link', C.red], [TITLE.replace(/^Link/, ''), C.navy]], 540, 112, range(t, 0.05, 0.4), 54);
        if (k > 0) {
          label(ctx, CHIP, 540, (95 + sy) * 4, { font: F.title(54), color: C.white });
          const b = Math.abs(Math.sin(t * 6)) * 18; ctx.fillStyle = C.white; ctx.strokeStyle = C.navy; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(500, 500 + b); ctx.lineTo(580, 500 + b); ctx.lineTo(540, 550 + b); ctx.closePath(); ctx.stroke(); ctx.fill();
        }
      });
    },
  };
}
