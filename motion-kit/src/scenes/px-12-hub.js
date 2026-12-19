// Pixel split card: one engine, any agent, drawn as an MRT network map with the engine
// as the interchange. Params: hub, t1..t4.
import { stage, world, cube, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';
import { panel2 } from '../sg-props.js';

export default async function (params) {
  const HUB = params.get('hub') || 'Sculta';
  const TAGS = [params.get('t1') || 'Claude Code', params.get('t2') || 'Codex', params.get('t3') || 'Cursor', params.get('t4') || 'Antigravity'];
  const st = stage(960), DUR = 4.5;
  const POS = [[52, 70], [218, 70], [52, 176], [218, 176]], HC = [135, 124];
  const COLS = ['#d6391c', '#2e8b57', '#8a4fbf', '#e0a21b'];
  // path: 45° diagonal from the hub, then horizontal into the station
  const PATHS = POS.map(([x, y]) => { const sx = Math.sign(x - HC[0]), sy = Math.sign(y - HC[1]), d = Math.abs(y - HC[1]); const pts = []; for (let k = 0; k <= d; k++) pts.push([HC[0] + sx * k, HC[1] + sy * k]); for (let xx = HC[0] + sx * d; xx !== x; xx += sx) pts.push([xx, y]); return pts; });
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t);
        panel2(p, 8, 48, 254, 150, '#f7f3ea');
        for (let y = 56; y < 194; y += 10) R(p, 10, y, 250, 1, '#ece6d6');
        PATHS.forEach((pts, i) => {
          const k = clamp((t - 0.3 - i * 0.2) / 0.6), n = Math.floor(pts.length * k);
          for (let j = 0; j < n; j++) R(p, pts[j][0] - 2, pts[j][1] - 2, 5, 5, COLS[i]);
          if (k >= 1) { const j = Math.floor(((t * 40) + i * 17) % pts.length); R(p, pts[j][0] - 3, pts[j][1] - 3, 7, 7, C.ink); R(p, pts[j][0] - 2, pts[j][1] - 2, 5, 5, C.white); }
        });
        R(p, HC[0] - 18, HC[1] - 14, 36, 28, C.ink); R(p, HC[0] - 16, HC[1] - 12, 32, 24, C.white); R(p, HC[0] - 14, HC[1] - 10, 28, 20, C.ink); R(p, HC[0] - 13, HC[1] - 9, 26, 18, C.white);
        cube(p, HC[0], HC[1] - 8, 7);
        mascot(p, 135, 226, t, { wave: 1 });
      }, (ctx) => {
        titleChip(ctx, [['One ', C.navy], ['engine', C.red]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, HUB, HC[0] * 4, (HC[1] + 22) * 4, { font: F.cap(26), color: C.navy });
        TAGS.forEach((s, i) => {
          const k = ease.outBack(clamp((t - 0.8 - i * 0.2) / 0.3), 2); if (k <= 0) return;
          const [x, y] = POS[i]; ctx.font = F.body(38); const w = ctx.measureText(s).width + 40;
          ctx.save(); ctx.translate(x * 4, y * 4); ctx.scale(k, k);
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 - 6, -38, w + 12, 70); ctx.fillStyle = COLS[i]; ctx.fillRect(-w / 2 - 2, -34, w + 4, 62); ctx.fillStyle = C.white; ctx.fillRect(-w / 2 + 4, -28, w - 8, 50);
          label(ctx, s, 0, -3, { font: F.body(38), color: C.navy }); ctx.restore();
        });
        if (t > 1.8) label(ctx, 'via MCP · 4 tools', 540, 720, { font: F.cap(26), color: C.navy });
      });
    },
  };
}
