// Still PNG: the reference's framing — footage sits in a rounded window on a black 9:16 canvas.
// Put it on the top track over your A-roll. Options: --args "inset=20&top=150&radius=34"
import { W, H, roundRect } from '../core.js';

export default async function (params) {
  const inset = +(params.get('inset') || 20), top = +(params.get('top') || 150), radius = +(params.get('radius') || 34);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-out';
    roundRect(ctx, inset, top, W - inset * 2, H - top * 2, radius); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  };
  return { duration: 1 / 30, alpha: true, still: true, canvas, render: draw };
}
