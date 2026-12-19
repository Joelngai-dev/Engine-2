// Pixel caption still (transparent, 1080×1920): Silkscreen caps on a cream chip at the seam of the split.
// Params: text, y (centre, px; default 975 = the seam), hl (word to colour red).
import { C, F } from '../pixel.js';

export default async function (params) {
  const TEXT = (params.get('text') || 'somebody just rebuilt').toUpperCase(), Y = +(params.get('y') || 975), HL = (params.get('hl') || '').toUpperCase();
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  function draw() {
    ctx.clearRect(0, 0, 1080, 1920);
    ctx.font = F.cap(46); ctx.textBaseline = 'middle';
    const words = TEXT.split(/\s+/), sp = ctx.measureText(' ').width;
    const ws = words.map((w) => ctx.measureText(w).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
    const w = tw + 56, h = 76, x = 540 - w / 2, y = Y - h / 2, n = 8;
    ctx.fillStyle = C.ink; ctx.fillRect(x + n + 6, y + 6, w - 2 * n, h); ctx.fillRect(x + 6, y + n + 6, w, h - 2 * n);
    ctx.fillStyle = C.cream; ctx.fillRect(x + n, y, w - 2 * n, h); ctx.fillRect(x, y + n, w, h - 2 * n);
    let tx = 540 - tw / 2; words.forEach((wd, i) => { const k = (v) => v.replace(/[^A-Z0-9.×]/g, ''); ctx.fillStyle = HL && k(wd) === k(HL) ? C.red : C.navy; ctx.fillText(wd, tx, Y + 3); tx += ws[i] + sp; });
  }
  return { duration: 1 / 30, alpha: true, still: true, canvas, render: draw };
}
