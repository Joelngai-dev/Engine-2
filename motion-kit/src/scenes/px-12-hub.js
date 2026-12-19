// Pixel split card: one engine, any agent. A hub with cables to four agent tags, pulses flowing.
// Params: hub, t1..t4.
import { stage, world, panel, cube, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const HUB = params.get('hub') || 'Sculta';
  const TAGS = [params.get('t1') || 'Claude Code', params.get('t2') || 'Codex', params.get('t3') || 'Cursor', params.get('t4') || 'Antigravity'];
  const st = stage(960), DUR = 4.5;
  const POS = [[52, 70], [218, 70], [52, 176], [218, 176]], HC = [135, 124];
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t);
        POS.forEach(([x, y], i) => {
          if (t < 0.5 + i * 0.25) return;
          // L-shaped cable: horizontal then vertical
          const mx = x; R(p, Math.min(mx, HC[0]), HC[1] - 1, Math.abs(HC[0] - mx), 3, C.ink); R(p, mx - 1, Math.min(y, HC[1]), 3, Math.abs(HC[1] - y), C.ink);
          const L = Math.abs(HC[0] - mx) + Math.abs(HC[1] - y);
          for (let d = (t * 50 + i * 13) % 20; d < L; d += 20) {
            let px_, py_; const h = Math.abs(HC[0] - mx);
            if (d < h) { px_ = HC[0] + Math.sign(mx - HC[0]) * d; py_ = HC[1]; } else { px_ = mx; py_ = HC[1] + Math.sign(y - HC[1]) * (d - h); }
            R(p, Math.round(px_) - 1, Math.round(py_) - 1, 3, 3, C.yellow);
          }
        });
        panel(p, HC[0] - 30, HC[1] - 26, 60, 52, C.navy, C.steelL);
        cube(p, HC[0], HC[1] - 18, 11);
        mascot(p, 135, 226, t, { wave: 1 });
      }, (ctx) => {
        titleChip(ctx, [['One ', C.navy], ['engine', C.red]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, HUB, HC[0] * 4, (HC[1] + 17) * 4, { font: F.cap(26), color: C.white });
        TAGS.forEach((s, i) => {
          const k = ease.outBack(clamp((t - 0.5 - i * 0.25) / 0.3), 2); if (k <= 0) return;
          const [x, y] = POS[i]; ctx.font = F.body(38); const w = ctx.measureText(s).width + 40;
          ctx.save(); ctx.translate(x * 4, y * 4); ctx.scale(k, k);
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 6, -30, w, 64); ctx.fillStyle = C.cream; ctx.fillRect(-w / 2, -36, w, 64);
          label(ctx, s, 0, -3, { font: F.body(38), color: C.navy }); ctx.restore();
        });
        if (t > 1.8) label(ctx, 'via MCP · 4 tools', 540, 668, { font: F.cap(26), color: C.white, stroke: C.navy, sw: 10 });
      });
    },
  };
}
