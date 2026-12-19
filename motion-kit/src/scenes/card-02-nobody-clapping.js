// Transparent illustration card: "…especially when nobody's clapping."
// A post card sits at 14 views · 0 likes · 0 comments, gets stamped POSTED ANYWAY,
// then gets pushed back as the next one (#88) slides in, already uploading.
// Options: --args "n=87&views=14"
import { THREE, W, H, HEX, range, ease, lerp, makeRenderer, pxCamera, roundRect, font, makeSplitTop } from '../core.js';

function heart(ctx, x, y, s) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3); ctx.closePath();
}

export default async function (params) {
  const N = +(params.get('n') || 87), VIEWS = +(params.get('views') || 14);
  const renderer = makeRenderer({ alpha: true });
  const scene = new THREE.Scene();
  const cam = pxCamera(30);
  const CW = 860, CH = 520, PAD = 60;

  const makeCard = (drawFn) => {
    const canvas = document.createElement('canvas'); canvas.width = CW + PAD * 2; canvas.height = CH + PAD * 2;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width, canvas.height), mat);
    scene.add(mesh);
    return { mesh, mat, redraw: (t) => { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.save(); ctx.translate(PAD, PAD); drawFn(ctx, t); ctx.restore(); tex.needsUpdate = true; } };
  };

  const shell = (ctx, num, sub) => {
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    roundRect(ctx, 0, 0, CW, CH, 44); ctx.fillStyle = 'rgba(9,13,26,0.95)'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,150,220,0.3)'; ctx.stroke();
    // thumbnail
    roundRect(ctx, 40, 40, 250, 330, 26); const g = ctx.createLinearGradient(40, 40, 290, 370);
    g.addColorStop(0, '#16224a'); g.addColorStop(1, '#0a0f20'); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(140, 165); ctx.lineTo(140, 245); ctx.lineTo(205, 205); ctx.closePath(); ctx.fill();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = font(60, 900); ctx.fillStyle = HEX.white; ctx.fillText(`VIDEO #${num}`, 330, 90);
    ctx.font = font(32, 800); ctx.fillStyle = HEX.grey; ctx.fillText(sub, 330, 145);
  };

  const card87 = makeCard((ctx, t) => {
    shell(ctx, N, 'posted · 2 days ago');
    const v = Math.round(VIEWS * ease.outCubic(range(t, 0.2, 0.9)));
    const rows = [['views', String(v)], ['likes', '0'], ['comments', '0']];
    rows.forEach(([k, val], i) => {
      const y = 220 + i * 62;
      ctx.fillStyle = k === 'views' ? HEX.grey : '#5a6480';
      if (k === 'views') { ctx.beginPath(); ctx.ellipse(352, y, 20, 12, 0, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = HEX.grey; ctx.stroke(); ctx.beginPath(); ctx.arc(352, y, 5, 0, 7); ctx.fill(); }
      if (k === 'likes') { heart(ctx, 352, y - 16, 32); ctx.fill(); }
      if (k === 'comments') { roundRect(ctx, 334, y - 15, 36, 26, 8); ctx.fill(); ctx.beginPath(); ctx.moveTo(342, y + 10); ctx.lineTo(340, y + 20); ctx.lineTo(352, y + 10); ctx.fill(); }
      ctx.font = font(44, 900); ctx.fillStyle = val === '0' ? '#8a93a8' : HEX.white; ctx.fillText(val, 400, y + 2);
      ctx.font = font(30, 800); ctx.fillStyle = '#5a6480'; ctx.fillText(k, 400 + ctx.measureText(val).width + 70, y + 2);
    });
    // stamp
    const s = range(t, 0.95, 1.2);
    if (s > 0) {
      ctx.save(); ctx.translate(CW / 2 + 40, 440); ctx.rotate(-0.07); const sc = lerp(1.8, 1, ease.outCubic(s)); ctx.scale(sc, sc);
      ctx.globalAlpha = ease.outCubic(s);
      roundRect(ctx, -330, -46, 660, 92, 18); ctx.fillStyle = HEX.yellow; ctx.fill();
      ctx.font = font(56, 900); ctx.fillStyle = HEX.ink; ctx.textAlign = 'center'; ctx.letterSpacing = '3px'; ctx.fillText('POSTED ANYWAY ✓', 0, 4);
      ctx.restore();
    }
  });

  const card88 = makeCard((ctx, t) => {
    shell(ctx, N + 1, 'uploading…');
    const p = ease.inOutCubic(range(t, 1.9, 2.8));
    ctx.font = font(30, 800); ctx.fillStyle = HEX.grey; ctx.fillText(`${Math.round(p * 100)}%`, 330, 230);
    roundRect(ctx, 330, 270, CW - 380, 26, 13); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    ctx.save(); ctx.shadowColor = HEX.yellow; ctx.shadowBlur = 20;
    roundRect(ctx, 330, 270, Math.max(26, (CW - 380) * p), 26, 13); ctx.fillStyle = HEX.yellow; ctx.fill(); ctx.restore();
    ctx.font = font(36, 900); ctx.fillStyle = HEX.white; ctx.fillText('again.', 330, 340);
  });

  const SPLIT = params.get('split') === '1';
  const split = SPLIT ? makeSplitTop(renderer) : null;
  const DUR = 3.4, Y = SPLIT ? H * 0.25 - 40 : H * 0.2;
  return {
    duration: DUR, alpha: true, canvas: renderer.domElement,
    render(t) {
      card87.redraw(t); card88.redraw(t);
      const kin = range(t, 0, 0.4), kout = range(t, DUR - 0.4, DUR);
      const push = ease.inOutCubic(range(t, 1.45, 1.95));
      // #87 tilts in, then gets pushed up and back
      card87.mesh.rotation.x = lerp(-1.1, 0, ease.outBack(kin, 1.3)) - push * 0.25;
      card87.mesh.position.set(0, Y + push * 150, lerp(-500, 0, ease.outCubic(kin)) - push * 420);
      card87.mat.opacity = ease.outCubic(range(t, 0, 0.25)) * lerp(1, 0.45, push) * (1 - kout);
      card87.mesh.renderOrder = 1;
      // #88 slides up in front
      const k88 = ease.outBack(range(t, 1.5, 1.95), 1.2);
      card88.mesh.visible = t > 1.5;
      card88.mesh.position.set(0, lerp(Y - 700, Y - 40, k88), 40);
      card88.mesh.rotation.x = lerp(0.6, 0, k88);
      card88.mat.opacity = ease.outCubic(range(t, 1.5, 1.7)) * (1 - kout);
      card88.mesh.renderOrder = 2;
      const exitTilt = ease.inCubic(kout);
      card88.mesh.rotation.x += exitTilt * 1.1; card87.mesh.rotation.x += exitTilt * 1.1;
      if (split) { split.begin(); renderer.render(scene, cam); split.end(); } else renderer.render(scene, cam);
    },
  };
}
