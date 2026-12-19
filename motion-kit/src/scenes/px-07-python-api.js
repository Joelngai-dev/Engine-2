// Pixel split card: a point-and-click desktop at the void deck. The code types out on screen,
// a cursor clicks around, Muse is puzzled. Params: l1, l2, l3 (code lines).
import { stage, world, mascot, titleChip, label, C, F, R, range, clamp } from '../pixel.js';
import { panel2, qmark, WOOD, WOODD, WOODL } from '../sg-props.js';

export default async function (params) {
  const L = [params.get('l1') || 'import bpy', params.get('l2') || 'bpy.ops.mesh.primitive_cube_add()', params.get('l3') || 'bpy.ops.object.modifier_add(...)'];
  const st = stage(960), DUR = 4.0;
  return {
    duration: DUR, canvas: st.cv,
    render(t) {
      st.frame((p) => {
        world(p, t);
        // monitor
        R(p, 12, 52, 246, 96, C.ink); R(p, 13, 53, 244, 94, '#e9e2d0'); R(p, 13, 145, 244, 2, '#cfc6ad');
        R(p, 18, 58, 234, 84, C.navy);
        R(p, 18, 58, 234, 8, C.navy2); for (let i = 0; i < 3; i++) R(p, 22 + i * 6, 60, 4, 4, [C.red, C.yellow, C.green][i]);
        for (let i = 0; i < 4; i++) R(p, 60 + i * 26, 60, 18, 3, C.steel);
        R(p, 230, 136, 16, 3, C.green);
        R(p, 124, 148, 22, 8, '#cfc6ad'); R(p, 108, 156, 54, 3, '#b9b19a');
        // desk + keyboard + mouse
        R(p, 6, 159, 258, 5, WOODL); R(p, 6, 164, 258, 3, WOOD); R(p, 14, 167, 5, 59, WOODD); R(p, 251, 167, 5, 59, WOODD);
        R(p, 92, 155, 70, 4, '#d6d0be'); for (let k = 94; k < 160; k += 4) R(p, k, 156, 3, 2, '#b9b19a');
        R(p, 180, 154, 9, 5, C.ink); R(p, 181, 155, 7, 3, '#efe9d8');
        // cursor hopping between menu items
        const hop = Math.floor(t * 1.5) % 4, cx = 64 + hop * 26, cy = 64 + (Math.floor(t * 6) % 2);
        R(p, cx, cy, 1, 7, C.ink); for (let k = 1; k < 5; k++) R(p, cx + 1, cy + k, k, 1, C.white); R(p, cx + 1, cy + 5, 2, 1, C.white); R(p, cx, cy + 7, 3, 1, C.ink);
        mascot(p, 220, 226, t, { face: -1 });
        if (Math.floor(t * 2) % 2) qmark(p, 238, 180, C.white); else qmark(p, 230, 176, C.yellow);
      }, (ctx) => {
        titleChip(ctx, [["Blender's ", C.navy], ['Python API', C.red]], 540, 112, range(t, 0.05, 0.4));
        L.forEach((s, i) => {
          const k = clamp((t - 0.3 - i * 0.7) / 0.6), n = Math.floor(s.length * k); if (n <= 0) return;
          label(ctx, s.slice(0, n) + (k < 1 && Math.floor(t * 6) % 2 ? '_' : ''), 26 * 4, (80 + i * 20) * 4, { font: F.mono(i ? 40 : 48), color: i ? C.grey : C.mint, align: 'left' });
        });
        label(ctx, 'built for humans', 400, 800, { font: F.cap(34), color: C.white, stroke: C.navy, sw: 12 });
      });
    },
  };
}
