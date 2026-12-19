// Mascot sprite sheet (transparent still, 1080×540): idle, bulb lit, walk A, walk B, talk, wave, facing left.
import { termi } from '../pixel.js';

export default async function () {
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 540;
  const ctx = canvas.getContext('2d');
  const lo = document.createElement('canvas'); lo.width = 180; lo.height = 90; const p = lo.getContext('2d');
  const poses = [[0.1, {}], [0.65, { blinkSeed: 3 }], [0.0, { walk: 4 }], [0.13, { walk: 4 }], [0.05, { talk: 1 }], [0.0, { wave: 1 }], [0.1, { face: -1 }]];
  function draw() {
    p.clearRect(0, 0, 180, 90);
    poses.forEach(([t, o], i) => termi(p, 14 + i * 25, 60, t, o));
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, 1080, 540); ctx.drawImage(lo, 0, 0, 1080, 540);
  }
  return { duration: 1 / 30, alpha: true, still: true, canvas, render: draw };
}
