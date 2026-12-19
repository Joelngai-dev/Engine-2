// "If you're willing to fail 20 times in a row" — 20 attempt tiles flip to red ✕ one after
// another, accelerating; then attempt 21 drops in front and flips to a gold ✓.
import { THREE, W, H, PAL, HEX, range, ease, lerp, makeRenderer, makeBroll, makeHud, textPlane, makeDust, canvasTexture, roundRect, font } from '../core.js';

const COLS = 4, ROWS = 5, N = COLS * ROWS;

function face(label, { bg, fg, border, mark }) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    roundRect(ctx, 8, 8, w - 16, h - 16, 64); ctx.fillStyle = bg; ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = border; ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (mark === 'x') {
      ctx.lineCap = 'round'; ctx.lineWidth = 46; ctx.strokeStyle = fg;
      ctx.beginPath(); ctx.moveTo(150, 150); ctx.lineTo(362, 362); ctx.moveTo(362, 150); ctx.lineTo(150, 362); ctx.stroke();
    } else if (mark === 'check') {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 50; ctx.strokeStyle = fg;
      ctx.beginPath(); ctx.moveTo(130, 270); ctx.lineTo(220, 360); ctx.lineTo(390, 160); ctx.stroke();
    } else {
      ctx.font = font(220, 900); ctx.fillText(label, w / 2, h / 2 + 10);
    }
  });
}

export default async function () {
  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050b);
  scene.fog = new THREE.Fog(0x03050b, 18, 36);
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0x5577ff, 0x000000, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2, 3, 6); scene.add(key);

  const S = 0.92, GAP = 0.2, D = 0.14;
  const geo = new THREE.BoxGeometry(S, S, D);
  const side = new THREE.MeshStandardMaterial({ color: 0x1b2440, metalness: 0.4, roughness: 0.4 });
  const backTex = face('', { bg: '#3a0910', fg: HEX.red, border: '#ff2e3b', mark: 'x' });
  const backMat = new THREE.MeshBasicMaterial({ map: backTex });
  backMat.color.setScalar(1.25);
  const grid = new THREE.Group(); scene.add(grid);
  const tiles = [];
  for (let i = 0; i < N; i++) {
    const front = new THREE.MeshBasicMaterial({ map: face(String(i + 1).padStart(2, '0'), { bg: '#0e1528', fg: '#5d6a8a', border: '#24304f' }) });
    const tile = new THREE.Mesh(geo, [side, side, side, side, front, backMat]);
    const col = i % COLS, row = Math.floor(i / COLS);
    tile.userData.home = new THREE.Vector3((col - (COLS - 1) / 2) * (S + GAP), ((ROWS - 1) / 2 - row) * (S + GAP), 0);
    // accelerating rhythm: big gaps first, machine-gun at the end
    tile.userData.flip = 0.45 + 3.5 * Math.pow(i / (N - 1), 0.62);
    grid.add(tile); tiles.push(tile);
  }

  // attempt 21
  const goldFront = new THREE.MeshBasicMaterial({ map: face('21', { bg: '#0e1528', fg: '#c9d3f0', border: '#3a4a75' }) });
  const goldBack = new THREE.MeshBasicMaterial({ map: face('', { bg: '#3d2f00', fg: HEX.yellow, border: HEX.yellow, mark: 'check' }) });
  goldBack.color.setScalar(1.6);
  const hero = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 0.2), [side, side, side, side, goldFront, goldBack]);
  scene.add(hero);
  const heroLight = new THREE.PointLight(PAL.yellow, 0, 6); heroLight.position.z = 1.2; hero.add(heroLight);

  const dust = makeDust({ count: 400, box: [10, 16, 16], center: [0, 0, -6], size: 0.4, seed: 12 });
  scene.add(dust.points);

  const hud = makeHud();
  const label = textPlane('FAILED', { size: 60, weight: 800, color: HEX.grey, letterSpacing: 12, width: 700 });
  const count = textPlane('00', { size: 200, color: HEX.red, width: 700 });
  label.position.y = H * 0.38; count.position.y = H * 0.3;
  hud.scene.add(label, count);

  const fx = makeBroll(renderer, { scene, camera: cam, hud, bloom: { strength: 0.7, threshold: 0.8 } });
  let lastText = '';

  return {
    duration: 6, canvas: renderer.domElement,
    render(t) {
      let fails = 0;
      const retreat = ease.inOutCubic(range(t, 4.15, 4.8));
      tiles.forEach((tile, i) => {
        const f = tile.userData.flip;
        const k = range(t, f, f + 0.32);
        if (t >= f + 0.16) fails++;
        const intro = ease.outBack(range(t, 0.02 * i, 0.3 + 0.02 * i));
        tile.position.copy(tile.userData.home);
        tile.position.z = Math.sin(k * Math.PI) * 0.6 - retreat * 2.5;
        tile.rotation.set(Math.sin(k * Math.PI) * 0.2, ease.outBack(k, 1.2) * Math.PI, 0);
        tile.scale.setScalar(Math.max(intro, 1e-4));
      });
      backMat.color.setScalar(lerp(1.25, 0.45, retreat));
      grid.position.y = -0.6;

      // hero drop + flip
      const drop = ease.outBounce(range(t, 4.3, 4.95));
      const flip = ease.outBack(range(t, 5.05, 5.45), 1.4);
      hero.visible = t > 4.3;
      hero.position.set(0, lerp(6, -0.3, drop), 2.2);
      hero.rotation.set(0, flip * Math.PI, Math.sin(range(t, 4.3, 4.95) * Math.PI) * 0.25 * (1 - drop));
      heroLight.intensity = flip * 4;
      heroLight.position.z = -1.2;

      const won = t >= 5.15;
      const txt = won ? '21' : String(fails).padStart(2, '0');
      if (txt !== lastText) {
        count.userData.set(txt, won ? HEX.yellow : HEX.red);
        label.userData.set(won ? 'ATTEMPT' : 'FAILED', won ? HEX.white : HEX.grey);
        lastText = txt;
      }
      // tiny punch on each new number
      const lastFlip = fails > 0 && !won ? tiles[fails - 1].userData.flip + 0.16 : 5.15;
      const punch = Math.exp(-(t - lastFlip) * 14) * (t >= lastFlip ? 1 : 0);
      count.scale.setScalar(1 + punch * 0.15);

      const push = ease.inOutCubic(range(t, 4.2, 6));
      cam.position.set(Math.sin(t * 0.3) * 0.6, lerp(0.2, -0.1, push), lerp(17.5, 14.5, push));
      cam.lookAt(0, -0.25, 0);
      dust.update(t);
      fx.render(t);
    },
  };
}
