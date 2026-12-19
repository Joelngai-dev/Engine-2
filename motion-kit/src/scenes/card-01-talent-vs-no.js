// Transparent illustration card: YOU vs TOP 1%. Talent bars land level; then the
// "times told NO" bars split — 3 vs 147. Tilts in and out in 3D.
// Options: --args "a=TALENT&b=TIMES TOLD NO&you=3&top=147"
import { THREE, W, H, HEX, range, ease, lerp, makeRenderer, pxCamera, roundRect, font, makeSplitTop } from '../core.js';

export default async function (params) {
  const A = params.get('a') || 'TALENT';
  const B = params.get('b') || 'TIMES TOLD “NO”';
  const YOU = +(params.get('you') || 3), TOP = +(params.get('top') || 147);
  const renderer = makeRenderer({ alpha: true });
  const scene = new THREE.Scene();
  const cam = pxCamera(30);

  const CW = 920, CH = 720, PAD = 60;
  const canvas = document.createElement('canvas'); canvas.width = CW + PAD * 2; canvas.height = CH + PAD * 2;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width, canvas.height), mat);
  const SPLIT = params.get('split') === '1';
  const split = SPLIT ? makeSplitTop(renderer) : null;
  card.position.y = SPLIT ? H * 0.25 : H * 0.2; scene.add(card);

  const label = (txt, x, y, size, col, align = 'left', w = 800) => {
    ctx.font = font(size, 900); ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y, w);
  };
  const bar = (x, y, w, h, frac, col, glow) => {
    roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    if (frac <= 0.001) return;
    ctx.save();
    if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 28; }
    roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2); ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  };

  const draw = (t) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save(); ctx.translate(PAD, PAD);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    roundRect(ctx, 0, 0, CW, CH, 44); ctx.fillStyle = 'rgba(9,13,26,0.94)'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,214,10,0.5)'; ctx.stroke();

    // header
    label('YOU', 64, 82, 58, HEX.white);
    label('vs', CW / 2, 82, 40, HEX.grey, 'center');
    label('TOP 1%', CW - 64, 82, 58, HEX.yellow, 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(64, 132, CW - 128, 3);

    const X = 250, BW = CW - X - 170, BH = 40;
    // section A — talent: both land at the same level
    const ka = ease.outCubic(range(t, 0.25, 0.75));
    label(A, 64, 196, 34, HEX.grey);
    label('YOU', 64, 262, 38, HEX.white); bar(X, 242, BW, BH, 0.68 * ka, '#6f86c4');
    label('TOP 1%', 64, 330, 38, HEX.yellow); bar(X, 310, BW, BH, 0.7 * ka, '#c9a40a');
    const same = ease.outBack(range(t, 0.75, 1.0), 2.2);
    if (same > 0) {
      ctx.save(); ctx.translate(CW - 92, 296); ctx.scale(same, same);
      label('SAME', 0, 0, 40, HEX.white, 'center'); ctx.restore();
    }

    // section B — rejections: the gap is the whole story
    const kb = ease.outExpo(range(t, 1.05, 1.9));
    label(B, 64, 448, 34, HEX.grey);
    label('YOU', 64, 514, 38, HEX.white); bar(X, 494, BW, BH, (YOU / TOP) * Math.min(1, kb * 6), HEX.red);
    label(String(Math.round(YOU * Math.min(1, kb * 6))), CW - 64, 514, 46, HEX.white, 'right');
    label('TOP 1%', 64, 582, 38, HEX.yellow); bar(X, 562, BW, BH, kb, HEX.yellow, true);
    const n = Math.round(TOP * kb);
    label(String(n), CW - 64, 582, 46, HEX.yellow, 'right');
    ctx.restore();
    tex.needsUpdate = true;
  };

  const DUR = 3.0;
  return {
    duration: DUR, alpha: true, canvas: renderer.domElement,
    render(t) {
      draw(t);
      const kin = range(t, 0, 0.4), kout = range(t, DUR - 0.4, DUR);
      card.rotation.x = lerp(-1.1, 0, ease.outBack(kin, 1.3)) + ease.inCubic(kout) * 1.1;
      card.rotation.y = lerp(0.35, -0.04, ease.outCubic(kin)) + Math.sin(t * 1.1) * 0.025;
      card.position.z = lerp(-500, 0, ease.outCubic(kin)) - ease.inCubic(kout) * 300;
      mat.opacity = ease.outCubic(range(t, 0, 0.25)) * (1 - kout);
      const pop = Math.exp(-Math.max(0, t - 1.9) * 10) * (t >= 1.9 ? 1 : 0);
      card.scale.setScalar(1 + pop * 0.04);
      if (split) { split.begin(); renderer.render(scene, cam); split.end(); } else renderer.render(scene, cam);
    },
  };
}
