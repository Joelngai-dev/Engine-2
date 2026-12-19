// Still PNG: one caption in the reference style — heavy all-caps yellow, soft black shadow,
// centred just below frame middle. Used for the animatic; also fine as caption stickers.
// --args "text=THE TOP 1%&color=%23ffd60a&y=0.53"
import { W, H, HEX, font } from '../core.js';

export default async function (params) {
  const text = (params.get('text') || 'CAPTION').toUpperCase();
  const color = params.get('color') || HEX.yellow;
  const cy = H * +(params.get('y') || 0.53);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const render = () => {
    ctx.clearRect(0, 0, W, H);
    const size = 74, maxW = 820, lh = size * 1.08;
    ctx.font = font(size, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = []; let cur = '';
    for (const w of text.split(' ')) {
      const t = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    lines.push(cur);
    lines.forEach((l, i) => {
      const y = cy + (i - (lines.length - 1) / 2) * lh;
      ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(l, W / 2, y);
      ctx.fillStyle = color; ctx.fillText(l, W / 2, y);
    });
  };
  return { duration: 1 / 30, alpha: true, still: true, canvas, render };
}
