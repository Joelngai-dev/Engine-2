// "Keep going long after it stopped being convenient" — a glowing orb climbs an endless floating
// staircase into the dark. Seamless 6 s loop (exactly 12 steps per loop).
import { THREE, W, H, PAL, range, ease, lerp, fract, makeRenderer, makeBroll, makeDust, makePoints } from '../core.js';

export default async function () {
  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050b);
  scene.fog = new THREE.FogExp2(0x03050b, 0.055);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0x4466ee, 0x000000, 1.4));
  const key = new THREE.DirectionalLight(0x9fb4ff, 0.8); key.position.set(4, 6, 3); scene.add(key);

  const DUR = 6, STEPS_PER_SEC = 2, RISE = 0.4, RUN = 0.5, WIDTH = 1.9, SLOTS = 40;
  const stepGeo = new THREE.BoxGeometry(WIDTH, 0.16, RUN * 0.96);
  const steps = new THREE.InstancedMesh(stepGeo, new THREE.MeshStandardMaterial({ color: 0x26324f, metalness: 0.45, roughness: 0.5 }), SLOTS);
  const edgeGeo = new THREE.BoxGeometry(WIDTH, 0.025, 0.025);
  const edges = new THREE.InstancedMesh(edgeGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.blue).multiplyScalar(2.2) }), SLOTS);
  const world = new THREE.Group(); world.add(steps, edges); scene.add(world);

  const orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.yellow).multiplyScalar(1.7) });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 16), orbMat);
  const orbLight = new THREE.PointLight(PAL.yellow, 2.2, 2.6);
  orb.add(orbLight); scene.add(orb);

  const TRAIL = 60;
  const trail = makePoints(TRAIL, { additive: true, star: 0 });
  scene.add(trail.points);

  const dust = makeDust({ count: 500, box: [10, 14, 14], center: [0, 2, -4], size: 0.4, seed: 17, vel: [0.02, -0.05, 0] });
  scene.add(dust.points);

  const fx = makeBroll(renderer, { scene, camera: cam, bloom: { strength: 0.8, threshold: 0.8, radius: 0.5 } });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);

  // orb position (in "step space") at climb progress u (steps)
  const orbAt = (u, out) => {
    const k = Math.floor(u), f = fract(u);
    const hop = Math.sin(f * Math.PI) * 0.32;          // arc between steps
    const ff = ease.inOutCubic(f);
    return out.set(0, (k + ff) * RISE + 0.08 + 0.13 + hop, -(k + ff) * RUN);
  };

  return {
    duration: DUR, canvas: renderer.domElement,
    render(t) {
      const u = t * STEPS_PER_SEC; // climb progress in steps
      const base = Math.floor(u) - 8;
      // the world slides down/forward so the orb stays roughly put → infinite climb
      world.position.set(0, -u * RISE, u * RUN);
      for (let i = 0; i < SLOTS; i++) {
        const k = base + i;
        p.set(0, k * RISE, -k * RUN);
        m.compose(p, q, s); steps.setMatrixAt(i, m);
        p.set(0, k * RISE + 0.08, -k * RUN + RUN * 0.48);
        m.compose(p, q, s); edges.setMatrixAt(i, m);
      }
      steps.instanceMatrix.needsUpdate = true; edges.instanceMatrix.needsUpdate = true;

      orbAt(u, orb.position).add(world.position);
      for (let i = 0; i < TRAIL; i++) {
        const lag = i * 0.022;
        orbAt(u - lag * STEPS_PER_SEC, p).add(world.position);
        trail.pos.set([p.x, p.y, p.z], i * 3);
        const a = 1 - i / TRAIL;
        trail.col.set([2.4, 1.7, 0.3], i * 3);
        trail.alpha[i] = a * a * 0.6; trail.size[i] = 1.6 * a + 0.3;
      }
      trail.commit();

      // camera: 3/4 side view, gentle loop-safe sway
      const w = (t / DUR) * Math.PI * 2;
      cam.position.set(1.9 + Math.sin(w) * 0.25, -0.3 + Math.cos(w) * 0.08, 4.8);
      cam.lookAt(-0.35, 1.9, -2.6);
      dust.update(t);
      fx.render(t);
    },
  };
}
