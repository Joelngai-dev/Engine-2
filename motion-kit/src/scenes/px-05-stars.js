// Pixel split card: GitHub stars as a hawker-stall queue. Everyone in line holds a star;
// the stall signboard is the star button. Params: to (final count), days, sub.
import { stage, world, mascot, titleChip, label, C, F, R, range, ease, clamp } from '../pixel.js';
import { stall, person } from '../sg-props.js';

export default async function (params) {
  const TO = +(params.get('to') || 32657), DAYS = params.get('days') || '17', SUB = params.get('sub') || `in ${DAYS} days`;
  const st = stage(960), DUR = 3.5, N = 10, SX = 192, SW = 74;
  const short = (v) => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const k = ease.outExpo(clamp((t - 0.3) / 2.2)), v = TO * k;
      st.frame((p) => {
        world(p, t);
        stall(p, SX, 66, SW, 226, { awnA: '#2e8b57' });
        // star icon on the signboard
        const sx = SX + 10, sy = 71, c = Math.floor(t * 4) % 2 ? C.yellow : C.cubeL;
        R(p, sx + 2, sy, 2, 2, c); R(p, sx, sy + 2, 6, 2, c); R(p, sx + 1, sy + 4, 4, 1, c); R(p, sx, sy + 5, 2, 2, c); R(p, sx + 4, sy + 5, 2, 2, c);
        for (let i = 0; i < N; i++) {
          const appear = 0.15 + i * 0.13; if (t < appear) continue;
          const slot = 150 - i * 15, x = Math.round(slot - (1 - ease.outCubic(clamp((t - appear) / 0.4))) * 50);
          person(p, x, 226, t, i, { star: true });
        }
        mascot(p, 176, 226, t, { face: 1 });
      }, (ctx) => {
        titleChip(ctx, [['On GitHub', C.navy]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, 'Star', (SX + 20) * 4, 75 * 4 + 2, { font: F.body(30), color: C.white, align: 'left' });
        label(ctx, short(v), (SX + SW - 7) * 4, 75 * 4 + 2, { font: F.num(26), color: C.yellow, align: 'right' });
        label(ctx, Math.round(v).toLocaleString('en-US') + '+', 400, 330, { font: F.num(96), color: C.white, stroke: C.navy, sw: 16 });
        if (t > 1.6) label(ctx, SUB, 400, 430, { font: F.cap(44), color: C.white, stroke: C.navy, sw: 12 });
      });
    },
  };
}
