// "The pain of feedback" — a faceted core takes a barrage of red shards. Each hit dents it and
// sends a ripple across the surface; after the last hit it settles, bigger, glowing yellow.
import { THREE, W, H, PAL, rng, range, ease, lerp, makeRenderer, makeBroll, makePoints, makeDust, glowTexture } from '../core.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const HITS = [0.55, 1.05, 1.45, 1.78, 2.05, 2.28, 2.48, 2.66];
const FLIGHT = 0.5;

export default async function () {
  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050b);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);

  const key = new THREE.DirectionalLight(0xbfd0ff, 1.4); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.PointLight(PAL.blue, 70, 20); rim.position.set(3, -2, -3); scene.add(rim);
  const hitLight = new THREE.PointLight(PAL.red, 0, 8); scene.add(hitLight);

  const R = rng(42);
  const dirs = HITS.map(() => {
    const a = R() * Math.PI * 2;
    const v = new THREE.Vector3(Math.cos(a), Math.sin(a) * 1.3, 0.25 + R() * 0.45);
    return v.normalize();
  });

  // core with GPU impact deformation
  const uni = { uTime: { value: 0 }, uImp: { value: HITS.map((h, i) => new THREE.Vector4(dirs[i].x, dirs[i].y, dirs[i].z, h)) } };
  const mat = new THREE.MeshStandardMaterial({ color: 0x0c1530, metalness: 0.75, roughness: 0.22, flatShading: true, emissive: PAL.yellow, emissiveIntensity: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec4 uImp[${HITS.length}];
        float impactDisp(vec3 n){
          float d = 0.02*sin(n.x*4.0+uTime*1.3)*sin(n.y*5.0-uTime);
          for (int i=0;i<${HITS.length};i++){
            float dt = uTime - uImp[i].w; if (dt < 0.0) continue;
            float ang = acos(clamp(dot(n, uImp[i].xyz), -1.0, 1.0));
            d += -0.42*exp(-ang*ang*18.0)*exp(-dt*2.4);
            d += 0.1*sin(ang*13.0 - dt*15.0)*exp(-ang*1.2)*exp(-dt*2.0)*smoothstep(0.0,0.04,dt);
          }
          return d;
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 nn = normalize(position); transformed += nn * impactDisp(nn);`);
  };
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 9), mat);
  scene.add(core);

  // shards
  const shardGeo = new THREE.ConeGeometry(0.1, 0.95, 4); shardGeo.rotateX(-Math.PI / 2); // points along -z
  const shardMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.red).multiplyScalar(3) });
  const shards = HITS.map(() => { const s = new THREE.Mesh(shardGeo, shardMat); scene.add(s); return s; });
  const trailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.red).multiplyScalar(1.2), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  const trails = HITS.map(() => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.05, 1, 6).rotateX(Math.PI / 2), trailMat); scene.add(s); return s; });

  // sparks per hit
  const PER = 46;
  const sparks = makePoints(HITS.length * PER, { additive: true, star: 0.25 });
  scene.add(sparks.points);
  const sv = [];
  HITS.forEach((h, i) => {
    for (let k = 0; k < PER; k++) {
      const v = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(0.6).add(dirs[i]).normalize().multiplyScalar(1.5 + R() * 3.5);
      sv.push({ v, life: 0.35 + R() * 0.5, hot: R() });
    }
  });

  const dust = makeDust({ count: 400, box: [10, 16, 14], center: [0, 0, -4], size: 0.45, seed: 8, brightness: 0.6 });
  scene.add(dust.points);

  const fx = makeBroll(renderer, { scene, camera: cam, bloom: { strength: 0.85, threshold: 0.8, radius: 0.5 } });
  const tmp = new THREE.Vector3();
  const cDark = new THREE.Color(0x0c1530), cGold = new THREE.Color(0xd4a017);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(PAL.yellow).multiplyScalar(0.9), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -1.5; scene.add(halo);

  return {
    duration: 5, canvas: renderer.domElement,
    render(t) {
      uni.uTime.value = t;
      let shake = 0, flash = 0, lastDir = dirs[0];
      HITS.forEach((h, i) => {
        const d = dirs[i];
        const k = range(t, h - FLIGHT, h);
        const dist = lerp(6.5, 1.3, k * k);
        const vis = t >= h - FLIGHT && t < h;
        shards[i].visible = trails[i].visible = vis;
        shards[i].position.copy(d).multiplyScalar(dist);
        shards[i].lookAt(0, 0, 0);
        const tl = Math.min(2.2, 6.5 - dist);
        trails[i].position.copy(d).multiplyScalar(dist + tl / 2 + 0.3);
        trails[i].scale.set(1, 1, Math.max(tl, 0.01));
        trails[i].lookAt(0, 0, 0);
        const dt = t - h;
        if (dt >= 0) {
          shake += Math.exp(-dt * 10) * 0.06;
          const f = Math.exp(-dt * 7); if (f > flash) { flash = f; lastDir = d; }
        }
        for (let p = 0; p < PER; p++) {
          const j = i * PER + p, s = sv[j];
          const u = dt / s.life;
          if (dt < 0 || u > 1) { sparks.alpha[j] = 0; continue; }
          tmp.copy(d).multiplyScalar(1.3).addScaledVector(s.v, dt).add({ x: 0, y: -2.5 * dt * dt, z: 0 });
          sparks.pos.set([tmp.x, tmp.y, tmp.z], j * 3);
          sparks.col.set(s.hot > 0.6 ? [3, 2.2, 1.2] : [3, 0.5, 0.35], j * 3);
          sparks.alpha[j] = 1 - u; sparks.size[j] = 0.9 * (1 - u * 0.6);
        }
      });
      sparks.commit();
      hitLight.position.copy(lastDir).multiplyScalar(2.2); hitLight.intensity = flash * 40;

      // resolve: after the barrage the core grows and glows yellow from within
      const settle = ease.inOutCubic(range(t, 3.1, 4.3));
      core.scale.setScalar(1 + settle * 0.12 + 0.015 * Math.sin(t * 3));
      mat.emissiveIntensity = settle * 0.06;
      mat.color.lerpColors(cDark, cGold, settle);
      mat.metalness = lerp(0.75, 1, settle); mat.roughness = lerp(0.22, 0.16, settle);
      halo.material.opacity = settle * 0.55; halo.scale.setScalar(5.2 + Math.sin(t * 2) * 0.1);
      core.rotation.set(t * 0.12, t * 0.2, 0);

      const a = t * 0.15;
      cam.position.set(Math.sin(a) * 10.5 + (Math.sin(t * 83) * shake), 0.4 + Math.cos(t * 71) * shake, Math.cos(a) * 10.5);
      cam.lookAt(0, 0, 0);
      dust.update(t);
      fx.render(t);
    },
  };
}
