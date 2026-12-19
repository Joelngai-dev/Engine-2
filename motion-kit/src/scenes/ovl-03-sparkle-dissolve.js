// Transparent overlay: a band of yellow/white sparkles that sweeps left→right and drifts away —
// the reference's caption-exit effect. Lay it over the moment a caption disappears.
import { THREE, W, H, rng, range, ease, makeRenderer, makeHud, makePoints } from '../core.js';

export default async function () {
  const renderer = makeRenderer({ alpha: true });
  const { scene, camera } = makeHud();
  const N = 1400, R = rng(7);
  const P = makePoints(N, { premultiplied: true, perspective: false, star: 0.55 });
  scene.add(P.points);
  const BAND_W = 880, BAND_H = 210, CY = -H * 0.03; // matches a 2–3 line caption block at frame centre
  const parts = Array.from({ length: N }, () => {
    const x = (R() - 0.5) * BAND_W, y = CY + (R() - 0.5) * BAND_H;
    const ang = -Math.PI / 2 + (R() - 0.5) * 2.4 + Math.PI; // mostly up-and-out
    return {
      x, y, born: 0.04 + ((x / BAND_W) + 0.5) * 0.4 + R() * 0.08,
      vx: Math.cos(ang) * (60 + R() * 260) + 90, vy: -Math.sin(ang) * (90 + R() * 280),
      life: 0.45 + R() * 0.55, s: 4 + R() * R() * 26, tw: R() * 40, yellow: R() > 0.3,
    };
  });
  return {
    duration: 1.4, alpha: true, canvas: renderer.domElement,
    render(t) {
      parts.forEach((p, i) => {
        const dt = t - p.born, u = dt / p.life;
        if (dt < 0 || u > 1) { P.alpha[i] = 0; return; }
        const e = ease.outCubic(Math.min(1, u));
        P.pos.set([p.x + p.vx * e * p.life, p.y + p.vy * e * p.life + 30 * u * u, 0], i * 3);
        P.col.set(p.yellow ? [1, 0.84, 0.04] : [1, 1, 1], i * 3);
        const flick = 0.65 + 0.35 * Math.sin(p.tw + t * 38);
        P.alpha[i] = Math.min(1, dt * 20) * (1 - u) * flick;
        P.size[i] = p.s * (1 - u * 0.6);
      });
      P.commit();
      renderer.render(scene, camera);
    },
  };
}
