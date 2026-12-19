// Pixel split card: GitHub-style star button counting up, stars raining.
// Params: to (final count), days, sub.
import { stage, world, card, star, mascot, titleChip, label, C, F, R, range, ease, clamp, rng } from '../pixel.js';

export default async function (params) {
  const TO = +(params.get('to') || 32657), DAYS = params.get('days') || '17', SUB = params.get('sub') || `in ${DAYS} days`;
  const st = stage(960), DUR = 3.5;
  const r = rng(11); const RAIN = Array.from({ length: 22 }, () => ({ x: 10 + r() * 250, t0: 0.4 + r() * 2.6, v: 60 + r() * 50, s: r() < 0.3 ? 2 : 1 }));
  const short = (v) => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const k = ease.outExpo(clamp((t - 0.3) / 2.2)), v = TO * k;
      st.frame((p) => {
        world(p, t);
        for (const s of RAIN) { const dt = t - s.t0; if (dt < 0) continue; const y = -10 + dt * s.v; if (y < 220) star(p, Math.round(s.x), Math.round(y), s.s); }
        card(p, 55, 74, 160, 44);
        R(p, 120, 76, 1, 40, C.creamD);
        star(p, 76, 94, 2, Math.floor(t * 4) % 2 ? C.yellow : C.cubeL);
        mascot(p, 222, 226, t, { face: -1, talk: t > 2.6 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['On GitHub', C.navy]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, 'Star', 98 * 4 - 8, 96 * 4, { font: F.body(44), color: C.navy, align: 'left' });
        label(ctx, short(v), 167 * 4, 96 * 4, { font: F.num(40), color: C.navy });
        label(ctx, Math.round(v).toLocaleString('en-US') + '+', 540, 590, { font: F.num(104), color: C.white, stroke: C.navy, sw: 16 });
        if (t > 1.6) label(ctx, SUB, 540, 700, { font: F.cap(44), color: C.white, stroke: C.navy, sw: 12 });
      });
    },
  };
}
