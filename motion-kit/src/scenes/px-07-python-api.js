// Pixel split card: a scripting API built for humans. Code types out, the pipe to the app clogs.
// Params: l1, l2, l3 (code lines).
import { stage, world, panel, mascot, titleChip, label, C, F, R, range, clamp } from '../pixel.js';

export default async function (params) {
  const L = [params.get('l1') || 'import bpy', params.get('l2') || 'bpy.ops.mesh.primitive_cube_add()', params.get('l3') || 'bpy.ops.object.modifier_add(...)'];
  const st = stage(960), DUR = 4.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t);
        panel(p, 14, 56, 242, 84, C.navy, C.steelL);
        R(p, 16, 58, 238, 8, C.navy2); for (let i = 0; i < 3; i++) R(p, 20 + i * 6, 60, 4, 4, [C.red, C.yellow, C.green][i]);
        // pipe: from the panel down to a machine, with a clog that pulses
        const py = 168; R(p, 30, py, 200, 14, C.ink); R(p, 31, py + 1, 198, 12, C.steel); R(p, 31, py + 2, 198, 3, C.steelL);
        for (const x of [70, 140, 200]) { R(p, x, py - 2, 6, 18, C.ink); R(p, x + 1, py - 1, 4, 16, C.navyL); }
        const flow = (t * 40) % 30; for (let x = 32 + flow; x < 110; x += 30) R(p, Math.round(x), py + 6, 8, 3, C.cubeT);
        const pulse = Math.floor(t * 4) % 2;
        R(p, 112, py - 4 - pulse, 22, 22 + pulse * 2, C.ink); R(p, 113, py - 3 - pulse, 20, 20 + pulse * 2, C.red);
        R(p, 118, py + 2, 10, 2, C.white); R(p, 118, py + 8, 10, 2, C.white);
        // octagon "stop" at the far end
        R(p, 232, 158, 30, 34, C.ink); R(p, 236, 154, 22, 42, C.ink); R(p, 233, 159, 28, 32, C.navy2); R(p, 237, 155, 20, 40, C.navy2);
        mascot(p, 222, 226, t, { face: -1 });
      }, (ctx) => {
        titleChip(ctx, [["Blender's ", C.navy], ['Python API', C.red]], 540, 112, range(t, 0.05, 0.4));
        L.forEach((s, i) => {
          const k = clamp((t - 0.3 - i * 0.7) / 0.6), n = Math.floor(s.length * k); if (n <= 0) return;
          label(ctx, s.slice(0, n) + (k < 1 && Math.floor(t * 6) % 2 ? '_' : ''), 26 * 4, (76 + i * 20) * 4, { font: F.mono(i ? 40 : 48), color: i ? C.grey : C.mint, align: 'left' });
        });
        label(ctx, 'built for humans', 540, 810, { font: F.cap(34), color: C.white, stroke: C.navy, sw: 12 });
      });
    },
  };
}
