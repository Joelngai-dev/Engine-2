// Transparent overlay: a chunky extruded "99%" counts up, turns in 3D, lands with a spark ring.
// Options: --args "value=99&suffix=%&sub=OF PEOPLE"
import { THREE, W, H, HEX, rng, range, ease, lerp, makeRenderer, pxCamera, makePoints, canvasTexture, font } from '../core.js';

export default async function (params) {
  const VALUE = parseInt(params.get('value') || '99', 10);
  const SUFFIX = params.get('suffix') ?? '%';
  const SUB = params.get('sub') ?? 'OF PEOPLE';
  const renderer = makeRenderer({ alpha: true });
  const scene = new THREE.Scene();
  const cam = pxCamera(30);
  const group = new THREE.Group(); group.position.y = H * 0.17; scene.add(group);

  // fake extrusion: a stack of text layers, darker toward the back
  const LAYERS = 16, DEPTH = 64, TW = 1000, TH = 400;
  const layers = [];
  for (let i = 0; i < LAYERS; i++) {
    const canvas = document.createElement('canvas'); canvas.width = TW; canvas.height = TH;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), mat);
    mesh.position.z = -(LAYERS - 1 - i) * (DEPTH / LAYERS); // back layers first in draw order
    mesh.renderOrder = i;
    const k = i / (LAYERS - 1);
    const col = i === LAYERS - 1 ? HEX.yellow : `rgb(${Math.round(lerp(40, 150, k))},${Math.round(lerp(28, 108, k))},0)`;
    layers.push({ canvas, ctx: canvas.getContext('2d'), tex, col, front: i === LAYERS - 1 });
    group.add(mesh);
  }
  const draw = (str) => layers.forEach((l) => {
    const c = l.ctx; c.clearRect(0, 0, TW, TH);
    c.font = font(330, 900); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (l.front) { c.lineWidth = 6; c.strokeStyle = '#fff3a8'; c.strokeText(str, TW / 2, TH / 2 + 12); }
    c.fillStyle = l.col; c.fillText(str, TW / 2, TH / 2 + 12);
    l.tex.needsUpdate = true;
  });

  // soft shadow behind for legibility over busy footage
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1300, 900), new THREE.MeshBasicMaterial({
    map: canvasTexture(256, 180, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }),
    transparent: true, depthWrite: false, depthTest: false }));
  shadow.position.set(0, H * 0.14, -200); shadow.renderOrder = -1; scene.add(shadow);

  const sub = new THREE.Mesh(new THREE.PlaneGeometry(900, 140), new THREE.MeshBasicMaterial({
    map: canvasTexture(900, 140, (c, w, h) => { c.font = font(84, 900); c.letterSpacing = '10px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 18; c.fillStyle = HEX.white; c.fillText(SUB, w / 2, h / 2 + 4); }),
    transparent: true, depthWrite: false, depthTest: false }));
  sub.position.y = H * 0.17 - 230; sub.renderOrder = 50; scene.add(sub);

  // spark ring on landing
  const N = 160, R = rng(99);
  const sp = makePoints(N, { premultiplied: true, perspective: false, star: 0.6 });
  sp.points.renderOrder = 60; scene.add(sp.points);
  const sv = Array.from({ length: N }, () => ({ a: R() * Math.PI * 2, v: 500 + R() * 900, life: 0.5 + R() * 0.5, s: 8 + R() * 22, w: R() > 0.35 }));

  const LAND = 1.55;
  let last = '';
  return {
    duration: 4, alpha: true, canvas: renderer.domElement,
    render(t) {
      const k = ease.outExpo(range(t, 0.15, LAND));
      const str = `${Math.round(VALUE * k)}${SUFFIX}`;
      if (str !== last) { draw(str); last = str; }
      const intro = ease.outBack(range(t, 0.0, 0.45), 2);
      const out = ease.inCubic(range(t, 3.45, 3.9));
      const pop = Math.exp(-Math.max(0, t - LAND) * 9) * (t >= LAND ? 1 : 0);
      group.scale.setScalar(Math.max(1e-4, intro * (1 + pop * 0.12) * (1 - out)));
      group.rotation.y = lerp(-0.75, -0.22, ease.outCubic(range(t, 0, 2.2))) + Math.sin(t * 1.4) * 0.05;
      group.rotation.x = lerp(0.35, 0.12, ease.outCubic(range(t, 0, 2))) ;
      layers.forEach((l, i) => (group.children[i].material.opacity = 1 - out));
      shadow.material.opacity = range(t, 0, 0.4) * (1 - out);
      const sk = ease.outCubic(range(t, LAND - 0.1, LAND + 0.4));
      sub.material.opacity = sk * (1 - out);
      sub.position.y = H * 0.17 - 230 - (1 - sk) * 40;

      const cy = H * 0.17;
      sv.forEach((s, i) => {
        const dt = t - LAND, u = dt / s.life;
        if (dt < 0 || u > 1) { sp.alpha[i] = 0; return; }
        const d = s.v * ease.outCubic(Math.min(1, dt / s.life)) * 0.55;
        sp.pos.set([Math.cos(s.a) * d * 1.1, cy + Math.sin(s.a) * d * 0.6, 50], i * 3);
        sp.col.set(s.w ? [1, 0.84, 0.04] : [1, 1, 1], i * 3);
        sp.alpha[i] = 1 - u; sp.size[i] = s.s * (1 - u * 0.5);
      });
      sp.commit();
      renderer.render(scene, cam);
    },
  };
}
