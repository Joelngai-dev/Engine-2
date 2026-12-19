// "You can beat 99% of people" — a 10×10 field of spheres; 99 go dark and drop away,
// one ignites yellow and the camera pushes in on it.
import { THREE, W, H, PAL, HEX, rng, range, ease, lerp, makeRenderer, makeBroll, makeHud, textPlane, makeDust } from '../core.js';

export default async function () {
  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAL.bg);
  scene.fog = new THREE.FogExp2(PAL.bg, 0.055);
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0x4a6cff, 0x020308, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 8, 6); scene.add(key);
  const rim = new THREE.PointLight(PAL.blue, 80, 25); rim.position.set(-4, 3, -5); scene.add(rim);

  const N = 10, gap = 0.44, r = 0.16;
  const geo = new THREE.SphereGeometry(r, 32, 16);
  const field = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.25 }), N * N);
  scene.add(field);

  const WIN = 4 * N + 5; // row 4, col 5 — just off centre
  const winMat = new THREE.MeshStandardMaterial({ color: PAL.yellow, emissive: PAL.yellow, emissiveIntensity: 0, roughness: 0.25 });
  const winner = new THREE.Mesh(geo, winMat); scene.add(winner);
  const winLight = new THREE.PointLight(PAL.yellow, 0, 5); winner.add(winLight);
  const halo = new THREE.Mesh(new THREE.RingGeometry(r * 1.6, r * 1.75, 64),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.yellow).multiplyScalar(1.6), transparent: true, side: THREE.DoubleSide }));
  scene.add(halo);

  const R = rng(11);
  const cells = Array.from({ length: N * N }, (_, i) => ({
    x: (i % N - (N - 1) / 2) * gap, z: (Math.floor(i / N) - (N - 1) / 2) * gap,
    delay: R(), drift: (R() - 0.5) * 1.5, spin: R() * 6,
  }));
  const wc = cells[WIN];

  const dust = makeDust({ count: 700, box: [14, 14, 18], center: [0, 1, -2], size: 0.55, seed: 5, brightness: 0.8 });
  scene.add(dust.points);

  const hud = makeHud();
  const label = textPlane('TOP 1%', { size: 170, color: HEX.yellow, letterSpacing: 4 });
  label.position.y = H * 0.3; hud.scene.add(label);

  const fx = makeBroll(renderer, { scene, camera: cam, hud, bloom: { strength: 0.75, threshold: 0.85, radius: 0.45 } });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const cLive = new THREE.Color(0xdfe6ff), cDead = new THREE.Color(0x10131b), c = new THREE.Color();
  const target = new THREE.Vector3();

  return {
    duration: 5, canvas: renderer.domElement,
    render(t) {
      cells.forEach((cl, i) => {
        const d = Math.hypot(cl.x, cl.z);
        const pop = ease.outBack(range(t, 0.05 + d * 0.18, 0.45 + d * 0.18));
        const dim = range(t, 1.0 + cl.delay * 0.4, 1.4 + cl.delay * 0.4);
        const fall = ease.inCubic(range(t, 1.5 + cl.delay * 1.1, 2.9 + cl.delay * 1.1));
        p.set(cl.x + cl.drift * fall, -fall * 9, cl.z - fall * 1.5);
        const sc = i === WIN ? 0 : pop;
        s.setScalar(Math.max(sc, 1e-4));
        m.compose(p, q, s); field.setMatrixAt(i, m);
        field.setColorAt(i, c.copy(cLive).lerp(cDead, dim));
      });
      field.instanceMatrix.needsUpdate = true; field.instanceColor.needsUpdate = true;

      const dW = Math.hypot(wc.x, wc.z);
      const pop = ease.outBack(range(t, 0.05 + dW * 0.18, 0.45 + dW * 0.18));
      const glow = ease.outCubic(range(t, 1.1, 1.9));
      const lift = ease.inOutCubic(range(t, 1.6, 3.2)) * 0.35;
      winner.position.set(wc.x, lift, wc.z);
      winner.scale.setScalar(Math.max(pop * (1 + glow * 0.15 + 0.04 * Math.sin(t * 6) * glow), 1e-4));
      winMat.emissiveIntensity = glow * 1.4;
      winMat.color.set(glow > 0 ? PAL.yellow : 0xdfe6ff).lerp(new THREE.Color(0xdfe6ff), 1 - glow);
      winLight.intensity = glow * 3;
      const hp = range(t, 1.4, 2.4);
      halo.position.copy(winner.position);
      halo.scale.setScalar(1 + ease.outCubic(hp) * 2.5);
      halo.material.opacity = (1 - hp) * glow;

      // camera: high wide orbit → low push-in on the survivor
      const k = ease.inOutCubic(range(t, 1.8, 4.6));
      const ang = -0.5 + t * 0.09;
      const dist = lerp(6.6, 3.3, k), hgt = lerp(4.6, 0.5, k);
      target.set(lerp(0, wc.x, k), lerp(-0.4, lift, k), lerp(0, wc.z, k));
      cam.position.set(target.x + Math.sin(ang) * dist, target.y + hgt, target.z + Math.cos(ang) * dist);
      cam.lookAt(target);

      dust.update(t);
      const lp = range(t, 3.3, 3.9);
      label.material.opacity = ease.outCubic(lp);
      label.position.y = H * 0.3 - (1 - ease.outCubic(lp)) * 60;
      label.scale.setScalar(lerp(0.9, 1, ease.outBack(lp)));
      fx.render(t);
    },
  };
}
