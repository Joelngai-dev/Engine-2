// Still: stand-in for your talking-head shot (used in the animatic and storyboard).
// Shows the target set-up: blue back panel, vertical LED tubes frame-left, boom mic foreground-left,
// subject slightly right of centre, head in the upper third.
import { W, H, HEX, roundRect, font } from '../core.js';

export default async function () {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const render = () => {
    ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, W, H);
    // blue back panel with falloff
    const g = ctx.createRadialGradient(760, 520, 40, 760, 620, 900);
    g.addColorStop(0, '#1d4fd6'); g.addColorStop(0.45, '#0f2a78'); g.addColorStop(1, '#05070d');
    ctx.fillStyle = g; ctx.fillRect(330, 0, W - 330, 1500);
    // dark acoustic slats + LED tubes frame-left
    for (let x = 0; x < 330; x += 46) { ctx.fillStyle = x % 92 ? '#0a0d16' : '#080a12'; ctx.fillRect(x, 0, 44, H); }
    ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 40; ctx.fillStyle = '#f4f6ff';
    roundRect(ctx, 96, 140, 30, 360, 15); ctx.fill(); roundRect(ctx, 96, 700, 30, 360, 15); ctx.fill(); ctx.restore();
    // subject silhouette (rim-lit)
    ctx.save();
    ctx.shadowColor = 'rgba(90,140,255,0.9)'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#121620';
    ctx.beginPath(); ctx.ellipse(640, 640, 175, 215, 0, 0, Math.PI * 2); ctx.fill();         // head
    roundRect(ctx, 575, 800, 130, 170, 40); ctx.fill();                                       // neck
    ctx.beginPath(); ctx.moveTo(250, H); ctx.bezierCurveTo(260, 1080, 420, 960, 640, 950);
    ctx.bezierCurveTo(860, 960, 1020, 1080, 1030, H); ctx.closePath(); ctx.fill();            // shoulders
    ctx.restore();
    // warm key on face side
    const k = ctx.createRadialGradient(700, 620, 10, 700, 640, 230);
    k.addColorStop(0, 'rgba(255,190,140,0.25)'); k.addColorStop(1, 'rgba(255,190,140,0)');
    ctx.fillStyle = k; ctx.beginPath(); ctx.ellipse(640, 640, 175, 215, 0, 0, Math.PI * 2); ctx.fill();
    // boom mic foreground-left
    ctx.save(); ctx.translate(250, 1210); ctx.rotate(-0.5);
    ctx.fillStyle = '#1a1d24'; roundRect(ctx, -90, -260, 180, 520, 70); ctx.fill();
    ctx.fillStyle = '#272b35'; roundRect(ctx, -90, -260, 180, 170, 70); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#14161c'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(0, 880); ctx.lineTo(180, 1040); ctx.stroke();
    // label
    ctx.font = font(40, 900); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('A-ROLL · YOU', W / 2, 300);
    ctx.font = font(28, 800); ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('mid close-up · eyes just left of lens', W / 2, 350);
  };
  return { duration: 1 / 30, alpha: true, still: true, canvas, render };
}
