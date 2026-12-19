// Transparent overlay: three list cards flip in one by one (3D), hold, then flip out.
// Change the labels without touching code:  --args "items=SHAME|BOREDOM|PAIN"
import { THREE, W, H, HEX, range, ease, lerp, makeRenderer, pxCamera, canvasTexture, roundRect, font } from '../core.js';

export default async function (params) {
  const items = (params.get('items') || 'REJECTION|REPETITION|FEEDBACK').split('|').slice(0, 5);
  const renderer = makeRenderer({ alpha: true });
  const scene = new THREE.Scene();
  const cam = pxCamera(30);

  const CW = 840, CH = 170, GAP = 34;
  const cards = items.map((label, i) => {
    const tex = canvasTexture(CW + 80, CH + 80, (ctx) => {
      ctx.translate(40, 40);
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      roundRect(ctx, 0, 0, CW, CH, 34); ctx.fillStyle = 'rgba(9,13,26,0.92)'; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,214,10,0.55)'; ctx.stroke();
      // number badge
      roundRect(ctx, 26, 26, CH - 52, CH - 52, 24); ctx.fillStyle = HEX.yellow; ctx.fill();
      ctx.fillStyle = HEX.ink; ctx.font = font(64, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), CH / 2, CH / 2 + 4);
      ctx.fillStyle = HEX.white; ctx.textAlign = 'left'; ctx.letterSpacing = '2px';
      let size = 76; ctx.font = font(size, 900);
      while (ctx.measureText(label).width > CW - CH - 50 && size > 30) { size -= 2; ctx.font = font(size, 900); }
      ctx.fillText(label, CH + 6, CH / 2 + 4);
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CW + 80, CH + 80), mat);
    // pivot at the card's top edge so it hinges down like a flap
    const pivot = new THREE.Group(); mesh.position.y = -(CH + 80) / 2; pivot.add(mesh);
    pivot.position.set(0, H * 0.36 - i * (CH + GAP), 0);
    scene.add(pivot);
    // highlight sweep layer
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(120, CH), new THREE.MeshBasicMaterial({
      map: canvasTexture(128, 16, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }),
      transparent: true, depthTest: false, depthWrite: false }));
    glint.rotation.z = -0.35; glint.position.y = -(CH + 80) / 2; pivot.add(glint);
    return { pivot, mat, glint, tIn: 0.15 + i * 0.6 };
  });
  const DUR = Math.max(4.5, cards[cards.length - 1].tIn + 3.2);

  return {
    duration: DUR, alpha: true, canvas: renderer.domElement,
    render(t) {
      cards.forEach((c, i) => {
        const kin = range(t, c.tIn, c.tIn + 0.55);
        const kout = range(t, DUR - 0.75 + i * 0.08, DUR - 0.35 + i * 0.08);
        const rx = lerp(-Math.PI / 2, 0, ease.outBack(kin, 1.6)) + ease.inCubic(kout) * (Math.PI / 2);
        c.pivot.rotation.x = rx;
        c.pivot.position.z = (1 - ease.outCubic(kin)) * 200;
        c.pivot.position.x = Math.sin(t * 1.2 + i) * 4;
        c.mat.opacity = ease.outCubic(range(t, c.tIn, c.tIn + 0.25)) * (1 - kout);
        const g = range(t, c.tIn + 0.35, c.tIn + 0.95);
        c.glint.visible = g > 0 && g < 1;
        c.glint.position.x = lerp(-CW / 2 - 80, CW / 2 + 80, ease.inOutCubic(g));
      });
      renderer.render(scene, cam);
    },
  };
}
