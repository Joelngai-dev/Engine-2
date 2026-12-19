// Pixel split card: the repo as a poster pinned on the void-deck notice board.
// Params: name, vis, c1, c2, c3.
import { stage, world, cube, mascot, titleChip, label, drop, C, F, R, range, ease, clamp } from '../pixel.js';
import { WOOD, WOODD } from '../sg-props.js';

export default async function (params) {
  const g = (k, d) => params.get(k) || d;
  const NAME = g('name', 'sculta'), VIS = g('vis', 'Public'), CHIPS = [g('c1', 'Open source'), g('c2', 'GPL-3.0'), g('c3', 'Free')];
  const st = stage(960), DUR = 3.0, PX = 34, PW = 202, PY = 58;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const dy = drop(t, 0.15, 50);
      st.frame((p) => {
        world(p, t);
        R(p, 30, 160, 4, 66, WOODD); R(p, 236, 160, 4, 66, WOODD);
        R(p, 20, 48, 230, 120, C.ink); R(p, 21, 49, 228, 118, WOOD); R(p, 25, 53, 220, 110, '#c89a5e');
        for (const [x, y, w, h, c] of [[28, 140, 30, 20, '#e6f0ff'], [212, 136, 30, 24, '#ffd7cf'], [130, 142, 28, 18, '#ffe7a8']]) { R(p, x, y, w, h, c); for (let k = y + 5; k < y + h - 3; k += 4) R(p, x + 3, k, w - 6, 1, 'rgba(40,40,60,0.25)'); R(p, x + w / 2 - 1, y + 1, 2, 2, C.red); }
        R(p, PX, PY + dy, PW, 76, C.ink); R(p, PX + 1, PY + 1 + dy, PW - 2, 74, C.cream); R(p, PX + 1, PY + 73 + dy, PW - 2, 2, C.creamD);
        R(p, PX + 3, PY + 2 + dy, 3, 3, C.red); R(p, PX + PW - 6, PY + 2 + dy, 3, 3, C.red);
        R(p, PX + 12, PY + 12 + dy, 14, 18, C.ink); R(p, PX + 13, PY + 13 + dy, 12, 16, C.steel); R(p, PX + 15, PY + 13 + dy, 1, 16, C.navy);
        cube(p, PX + PW - 24, PY + 10 + dy, 11);
        mascot(p, 128, 226, t, { wave: t > 0.8 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['Sculta', C.red]], 540, 112, range(t, 0.05, 0.4));
        const ny = (PY + 22 + dy) * 4;
        label(ctx, NAME, (PX + 32) * 4, ny, { font: F.title(64), color: C.navy, align: 'left' });
        ctx.font = F.title(64); const nw = ctx.measureText(NAME).width;
        const px0 = (PX + 32) * 4 + nw + 26; ctx.font = F.body(30); const pw = ctx.measureText(VIS).width + 34;
        ctx.strokeStyle = C.steel; ctx.lineWidth = 4; ctx.strokeRect(px0, ny - 24, pw, 48);
        label(ctx, VIS, px0 + pw / 2, ny + 2, { font: F.body(30), color: C.steel });
        let x = (PX + 12) * 4; CHIPS.forEach((c, i) => {
          const k = ease.outBack(clamp((t - 0.6 - i * 0.25) / 0.3), 2); if (k <= 0) return;
          ctx.font = F.cap(30); const w = ctx.measureText(c).width + 44;
          ctx.save(); ctx.translate(x + w / 2, (PY + 56 + dy) * 4); ctx.scale(k, k);
          ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 + 5, -27, w, 54); ctx.fillStyle = i === 2 ? C.red : C.navy; ctx.fillRect(-w / 2, -32, w, 54);
          label(ctx, c, 0, -4, { font: F.cap(30), color: C.white }); ctx.restore(); x += w + 22;
        });
      });
    },
  };
}
