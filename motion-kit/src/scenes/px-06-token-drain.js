// Pixel split card: an AI agent driving a heavy 3D app, as Muse stuck at the MRT fare gantry.
// Coins drop into the gate, the token meter drains, the gate light stays red.
// Params: a (agent label), b (app label).
import { stage, world, coin, mascot, titleChip, label, C, F, R, range, clamp } from '../pixel.js';
import { gantry, panel2 } from '../sg-props.js';

export default async function (params) {
  const A = params.get('a') || 'AI agent', B = params.get('b') || 'Blender';
  const st = stage(960), DUR = 4.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      const fill = 1 - clamp((t - 0.4) / 3.2) * 0.9;
      st.frame((p) => {
        world(p, t);
        panel2(p, 22, 56, 40, 150, '#101522');
        const mh = Math.round(140 * fill); R(p, 27, 61 + 140 - mh, 30, mh, fill < 0.35 ? C.red : C.yellow);
        for (let y = 61; y < 201; y += 10) R(p, 27, y, 30, 1, 'rgba(16,21,34,0.5)');
        // overhead sign with loading dots, gantry row
        R(p, 120, 96, 2, 34, C.ink); R(p, 232, 96, 2, 34, C.ink);
        panel2(p, 112, 108, 130, 26, C.navy2);
        for (let i = 0; i < 3; i++) R(p, 198 + i * 10, 118, 6, 6, Math.floor(t * 3) % 4 > i ? C.white : C.steel);
        for (let i = 0; i < 3; i++) gantry(p, 128 + i * 40, 226, i === 0 ? (Math.floor(t * 3) % 2 ? C.red : '#5a1a10') : C.green);
        R(p, 146, 200, 22, 3, C.ink); R(p, 146, 200, 22, 2, C.red);
        for (let i = 0; i < 10; i++) { const k = (t - 0.5 - i * 0.32) / 0.5; if (k > 0 && k < 1) coin(p, 104 + Math.round(k * 26), 140 + Math.round(k * k * 50) - Math.round(Math.sin(k * Math.PI) * 16)); }
        mascot(p, 100, 226, t, { face: 1, wave: Math.floor(t * 2.5) % 2 });
      }, (ctx) => {
        titleChip(ctx, [[A, C.red], [' + ' + B, C.navy]], 540, 112, range(t, 0.05, 0.4));
        label(ctx, 'TOKENS', 42 * 4, 236 * 4 - 30, { font: F.cap(28), color: C.white, stroke: C.navy, sw: 10 });
        label(ctx, B, 126 * 4, 121 * 4 + 2, { font: F.body(40), color: C.white, align: 'left' });
        ctx.font = F.body(34); const w = ctx.measureText(A).width + 36;
        ctx.fillStyle = C.ink; ctx.fillRect(100 * 4 - w / 2 - 4, 170 * 4 - 32 - 4, w + 8, 64 + 8); ctx.fillStyle = C.cream; ctx.fillRect(100 * 4 - w / 2, 170 * 4 - 32, w, 64);
        label(ctx, A, 100 * 4, 170 * 4 + 2, { font: F.body(34), color: C.navy });
        if (t > 2.4) label(ctx, 'slow + token hungry', 600, 760, { font: F.cap(34), color: C.white, stroke: C.red, sw: 12 });
      });
    },
  };
}
