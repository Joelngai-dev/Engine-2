// Transparent overlay: a diagonal light streak with anamorphic flare and a soft flash —
// drop it over a jump cut / punch-in to hide the cut and add energy (1 s).
import { THREE, W, H, HEX, range, ease, lerp, makeRenderer, makeHud, canvasTexture } from '../core.js';

const band = (core, edge) => canvasTexture(16, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,214,10,0)'); g.addColorStop(0.3, edge); g.addColorStop(0.5, core);
  g.addColorStop(0.7, edge); g.addColorStop(1, 'rgba(255,214,10,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
});

export default async function () {
  const renderer = makeRenderer({ alpha: true });
  const { scene, camera } = makeHud();
  const mk = (tex, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    scene.add(m); return m;
  };
  const ANG = -0.42;
  const wide = mk(band('rgba(255,250,225,0.85)', 'rgba(255,214,10,0.35)'), 3600, 620);
  const thin = mk(band('rgba(255,255,255,0.95)', 'rgba(255,230,120,0.4)'), 3600, 120);
  const flare = mk(canvasTexture(512, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,240,190,0.7)'); g.addColorStop(1, 'rgba(255,214,10,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }), 2400, 70);
  const flash = mk(canvasTexture(4, 4, (c) => { c.fillStyle = '#fff6d6'; c.fillRect(0, 0, 4, 4); }), W, H);
  wide.rotation.z = thin.rotation.z = ANG;
  const nx = -Math.sin(ANG), ny = Math.cos(ANG); // band normal — the sweep travels along it

  return {
    duration: 1, alpha: true, canvas: renderer.domElement,
    render(t) {
      const k = ease.inOutCubic(range(t, 0.08, 0.78));
      const d = lerp(1500, -1500, k);
      wide.position.set(nx * d, ny * d, 0);
      const d2 = lerp(1650, -1350, ease.inOutCubic(range(t, 0.14, 0.82)));
      thin.position.set(nx * d2, ny * d2, 0);
      const mid = Math.exp(-Math.pow((t - 0.43) / 0.12, 2));
      wide.material.opacity = 0.9; thin.material.opacity = 1;
      flare.position.set(nx * d * 0.2, ny * d * 0.2, 0);
      flare.material.opacity = mid; flare.scale.set(0.6 + mid * 0.6, 1, 1);
      flash.material.opacity = mid * 0.32;
      renderer.render(scene, camera);
    },
  };
}
