// Pixel split card: the native engine as a tap-to-pay transit card. Params: big, sub, alt.
import { stage, world, cube, mascot, titleChip, label, drop, C, F, R, range } from '../pixel.js';

export default async function (params) {
  const BIG = params.get('big') || '1.7 MB', SUB = params.get('sub') || 'native · pure Rust', ALT = params.get('alt') || '0.8 MB WASM';
  const st = stage(960), DUR = 2.5;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const dy = drop(t, 0.15, 60);
      st.frame((p) => {
        world(p, t);
        const x = 56, y = 64 + dy, w = 150, h = 94;
        R(p, x + 4, y + 4, w, h, 'rgba(10,14,30,0.35)');
        R(p, x + 2, y, w - 4, h, C.ink); R(p, x, y + 2, w, h - 4, C.ink);
        R(p, x + 3, y + 1, w - 6, h - 2, '#2a9d8f'); R(p, x + 1, y + 3, w - 2, h - 6, '#2a9d8f');
        for (let k = 0; k < h - 6; k++) R(p, x + 60 + k, y + 3 + k, Math.max(0, Math.min(30, w - 61 - k)), 1, '#37b3a4');
        R(p, x + 1, y + h - 20, w - 2, 12, '#23867a');
        R(p, x + 12, y + 14, 20, 15, C.ink); R(p, x + 13, y + 15, 18, 13, '#f2c14e'); R(p, x + 13, y + 21, 18, 1, '#c99a2a'); R(p, x + 21, y + 15, 1, 13, '#c99a2a'); R(p, x + 14, y + 16, 6, 4, '#ffe18a');
        for (let k = 0; k < 3; k++) R(p, x + 38 + k * 4, y + 17 - k, 2, 8 + k * 2, 'rgba(255,255,255,0.55)');
        cube(p, x + w - 20, y + 10, 9);
        // tap waves
        if (t > 0.6) for (let k = 0; k < 3; k++) { const r = ((t - 0.6) * 20 + k * 6) % 18; R(p, x + w + 4 + Math.round(r), y + 40 - Math.round(r), 2, 2 + Math.round(r * 1.2), `rgba(255,255,255,${(0.9 - r / 20).toFixed(2)})`); }
        mascot(p, 232, 226, t, { face: -1, wave: t > 1 ? 1 : 0 });
      }, (ctx) => {
        titleChip(ctx, [['The ', C.navy], ['native', C.red], [' engine', C.navy]], 540, 112, range(t, 0.05, 0.4));
        if (t > 0.35) { label(ctx, BIG, 131 * 4, (64 + dy + 48) * 4, { font: F.num(56), color: C.white, stroke: '#1b5e56', sw: 10 }); label(ctx, SUB, 131 * 4, (64 + dy + 66) * 4, { font: F.cap(26), color: '#dff7f2' }); }
        if (t > 1.0) label(ctx, 'or ' + ALT, 540, 900, { font: F.cap(30), color: C.white, stroke: C.navy, sw: 10 });
      });
    },
  };
}
