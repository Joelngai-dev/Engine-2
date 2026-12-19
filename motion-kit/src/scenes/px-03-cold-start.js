// Pixel split card: cold start race on an MRT next-train board. The fast row lands at once
// and its train pulls out of the platform. Params: a, b (row names), ams, bms, badge.
import { stage, world, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';
import { panel2, train, GREYPL, GREYP } from '../sg-props.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const A = g('a', 'Blender'), B = g('b', 'Sculta'), AMS = +g('ams', 1306.8), BMS = +g('bms', 15.3), BADGE = g('badge', '85× faster');
  const st = stage(960), DUR = 2.5;
  const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' ms';
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const ka = clamp((t - 0.3) / 1.9), kb = ease.outCubic(clamp((t - 0.3) / 0.12));
      st.frame((p) => {
        world(p, t, { mrt: false });
        R(p, 0, 198, 270, 28, GREYPL); R(p, 0, 198, 270, 2, C.yellow); R(p, 0, 224, 270, 2, GREYP);
        const tx = t > 0.42 ? Math.round(10 + (t - 0.42) ** 2 * 700) : 10;
        train(p, tx, 194, 250, 34);
        for (let x = 6; x < 270; x += 44) { R(p, x, 148, 2, 50, C.ink); R(p, x + 2, 148, 38, 4, C.navyL); R(p, x + 2, 152, 38, 46, 'rgba(200,230,255,0.30)'); R(p, x + 6, 158, 2, 32, 'rgba(255,255,255,0.5)'); }
        R(p, 0, 146, 270, 2, C.ink);
        panel2(p, 22, 50, 226, 84, '#101522');
        // progress bars under each row, dot-matrix style
        for (const [i, k, col] of [[0, ka, '#ffb43a'], [1, kb, '#6cf0a0']]) { const y = 82 + i * 38, w = Math.round(206 * k); for (let x = 32; x < 32 + w; x += 3) R(p, x, y, 2, 3, col); for (let x = 32 + w - (w % 3); x < 238; x += 3) R(p, x, y, 2, 3, '#26304a'); }
        mascot(p, 40, 226, t, { wave: t > 0.6 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['Cold start', C.red], [' + GLB export', C.navy]], 540, 112, range(t, 0.05, 0.4), 52);
        const amber = '#ffb43a', green = '#6cf0a0';
        label(ctx, A, 32 * 4, 70 * 4, { font: F.mono(60), color: amber, align: 'left' });
        label(ctx, fmt(AMS * ka), 238 * 4, 70 * 4, { font: F.mono(60), color: amber, align: 'right' });
        label(ctx, B, 32 * 4, 108 * 4, { font: F.mono(60), color: green, align: 'left' });
        label(ctx, fmt(BMS * kb), 238 * 4, 108 * 4, { font: F.mono(60), color: green, align: 'right' });
        if (t > 1.0) {
          const k = ease.outBack(clamp((t - 1.0) / 0.3), 2);
          ctx.save(); ctx.translate(700, 690); ctx.rotate(-0.05); ctx.scale(k, k); ctx.font = F.num(44); const w = ctx.measureText(BADGE).width + 50;
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -36, w, 76); ctx.fillStyle = C.red; ctx.fillRect(-w / 2, -42, w, 76);
          label(ctx, BADGE, 0, -2, { font: F.num(44), color: C.white }); ctx.restore();
        }
      });
    },
  };
}
