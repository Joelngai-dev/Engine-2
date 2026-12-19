// "The boredom of repetition" — an endless tunnel of identical rings (seamless 5 s loop),
// with a DAY counter grinding from 1 to 365. Options: counter=0 (clean loop), to=100 (end value),
// c0/c1 = when the counter starts climbing and when it lands, in seconds.
import { THREE, W, H, PAL, HEX, range, ease, lerp, fract, makeRenderer, makeBroll, makeHud, textPlane, makeDust } from '../core.js';

export default async function (params) {
  const showCounter = params.get('counter') !== '0';
  const TO = parseInt(params.get('to') || '365', 10); // final day on the counter
  const C0 = +(params.get('c0') || 0.2), C1 = +(params.get('c1') || 4.2); // counter starts climbing / lands (s)
  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  scene.fog = new THREE.FogExp2(0x02040a, 0.045);
  const cam = new THREE.PerspectiveCamera(70, W / H, 0.1, 200);

  const SEG = 28, RINGS = 26, SPACING = 2.4, RADIUS = 3.0, DUR = 5;
  const SPEED = (10 * SPACING) / DUR; // exactly 10 rings per loop → seamless
  const geo = new THREE.BoxGeometry(0.52, 0.09, 0.22);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: true }), SEG * RINGS);
  scene.add(mesh);

  const cBlue = new THREE.Color(PAL.blue).multiplyScalar(1.4);
  const cDim = new THREE.Color(0x1a2a55);
  const cYel = new THREE.Color(PAL.yellow).multiplyScalar(1.5);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  const c = new THREE.Color();

  const dust = makeDust({ count: 500, box: [6, 6, 50], center: [0, 0, -22], vel: [0, 0, SPEED * 0.6], size: 0.35, seed: 4 });
  scene.add(dust.points);

  const hud = makeHud();
  const dayLabel = textPlane('DAY', { size: 64, weight: 800, color: HEX.grey, letterSpacing: 10 });
  const counter = textPlane('365', { size: 230, color: HEX.yellow, width: 900 });
  dayLabel.position.y = H * 0.335; counter.position.y = H * 0.25;
  if (showCounter) hud.scene.add(dayLabel, counter);

  const fx = makeBroll(renderer, { scene, camera: cam, hud, bloom: { strength: 0.75, threshold: 0.75, radius: 0.55 } });

  return {
    duration: DUR, canvas: renderer.domElement,
    render(t) {
      const travel = SPEED * t;
      const base = Math.floor(travel / SPACING);
      const off = travel - base * SPACING;
      const spin = (t / DUR) * (Math.PI * 2 / SEG) * 2; // whole segments per loop → seamless
      for (let r = 0; r < RINGS; r++) {
        const k = base + r;                // global ring index (stable as rings scroll)
        const z = off - r * SPACING + 2;   // nearest ring just behind camera
        const yellow = k % 10 === 0;
        const twist = (k % 2) * (Math.PI / SEG);
        for (let j = 0; j < SEG; j++) {
          const a = (j / SEG) * Math.PI * 2 + twist + spin;
          p.set(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, z);
          q.setFromEuler(e.set(0, 0, a + Math.PI / 2));
          m.compose(p, q, s);
          const i = r * SEG + j;
          mesh.setMatrixAt(i, m);
          const pulse = 0.75 + 0.25 * Math.sin(j * 0.9 + k * 1.3 + t * 4);
          mesh.setColorAt(i, c.copy(yellow ? cYel : (j % 2 ? cBlue : cDim)).multiplyScalar(yellow ? 1 : pulse));
        }
      }
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
      cam.position.set(Math.sin(t * Math.PI * 2 / DUR) * 0.25, Math.cos(t * Math.PI * 2 / DUR) * 0.25, 0);
      cam.lookAt(0, 0, -20);
      cam.rotation.z += Math.sin(t * Math.PI * 2 / DUR) * 0.04;

      // counter: grinds slowly, then blurs through the year, lands on 365
      const k = ease.inExpo(range(t, C0, C1));
      const day = Math.max(1, Math.round(lerp(1, TO, k)));
      counter.userData.set(String(day));
      const land = range(t, C1, C1 + 0.3);
      counter.scale.setScalar(1 + Math.sin(land * Math.PI) * 0.12);
      dust.update(t);
      fx.render(t);
    },
  };
}
