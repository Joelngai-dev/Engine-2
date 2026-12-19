// Pixel split card: the repo card with "open source" and "free" chips.
// Params: name, vis, c1, c2, c3.
import { stage, world, card, cube, mascot, titleChip, label, drop, C, F, R, range, ease, clamp } from '../pixel.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const NAME = g('name', 'sculta'), VIS = g('vis', 'Public'), CHIPS = [g('c1', 'Open source'), g('c2', 'GPL-3.0'), g('c3', 'Free')];
  const st = stage(960), DUR = 3.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const dy = drop(t, 0.15, 50);
      st.frame((p) => {
        world(p, t);
        card(p, 30, 60 + dy, 210, 86);
        // repo glyph: little book
        R(p, 44, 74 + dy, 14, 18, C.ink); R(p, 45, 75 + dy, 12, 16, C.steel); R(p, 47, 75 + dy, 1, 16, C.navy);
        cube(p, 212, 70 + dy, 12);
        mascot(p, 128, 226, t, { wave: t > 0.8 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['Sculta', C.red]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, NAME, 66 * 4, (83 + dy) * 4, { font: F.title(64), color: C.navy, align: 'left' });
        ctx.font = F.title(64); const nw = ctx.measureText(NAME).width;
        // "Public" pill
        const px0 = 66 * 4 + nw + 26; ctx.font = F.body(30); const pw = ctx.measureText(VIS).width + 34;
        ctx.strokeStyle = C.steel; ctx.lineWidth = 4; ctx.strokeRect(px0, (83 + dy) * 4 - 24, pw, 48);
        label(ctx, VIS, px0 + pw / 2, (83 + dy) * 4 + 2, { font: F.body(30), color: C.steel });
        // chips
        let x = 44 * 4; CHIPS.forEach((c, i) => {
          const k = ease.outBack(clamp((t - 0.6 - i * 0.25) / 0.3), 2); if (k <= 0) return;
          ctx.font = F.cap(30); const w = ctx.measureText(c).width + 44;
          ctx.save(); ctx.translate(x + w / 2, (124 + dy) * 4); ctx.scale(k, k);
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 5, -27, w, 54); ctx.fillStyle = i === 2 ? C.red : C.navy; ctx.fillRect(-w / 2, -32, w, 54);
          label(ctx, c, 0, -4, { font: F.cap(30), color: C.white }); ctx.restore(); x += w + 22;
        });
      });
    },
  };
}
