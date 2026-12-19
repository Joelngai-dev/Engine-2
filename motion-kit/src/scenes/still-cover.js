// Still PNG: cover / thumbnail text layer. Transparent top so your face shows through;
// dark gradient + headline in the lower-middle (clear of TikTok/Reels UI at the bottom and right).
// --args "l1=THE TOP 1%&l2=ISN'T SMARTER&l3=THAN YOU."
import { W, H, HEX, font } from '../core.js';

export default async function (params) {
  const l1 = params.get('l1') || 'THE TOP 1%';
  const l2 = params.get('l2') || "ISN'T SMARTER";
  const l3 = params.get('l3') || 'THAN YOU.';
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const render = () => {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, H * 0.4, 0, H);
    g.addColorStop(0, 'rgba(3,5,11,0)'); g.addColorStop(0.35, 'rgba(3,5,11,0.82)'); g.addColorStop(1, 'rgba(3,5,11,0.95)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.4, W, H * 0.6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const line = (txt, y, size, col) => {
      ctx.font = font(size, 900);
      let s = size; while (ctx.measureText(txt).width > 960 && s > 40) { s -= 4; ctx.font = font(s, 900); }
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
      ctx.fillStyle = col; ctx.fillText(txt, W / 2, y);
    };
    line(l1, H * 0.6, 190, HEX.yellow);
    line(l2, H * 0.6 + 175, 120, HEX.white);
    line(l3, H * 0.6 + 300, 120, HEX.white);
  };
  return { duration: 1 / 30, alpha: true, still: true, canvas, render };
}
