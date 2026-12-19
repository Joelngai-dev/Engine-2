// Loads one scene (?scene=name) and exposes a frame-accurate render hook for render.cjs.
// Add &preview to play it in real time in a browser instead.
import { FPS } from './core.js';

const params = new URLSearchParams(location.search);
const name = params.get('scene');
await Promise.all([
  document.fonts.load('900 100px Montserrat'),
  document.fonts.load('800 100px Montserrat'),
  document.fonts.load('500 100px "Pixelify Sans"'),
  document.fonts.load('700 100px "Pixelify Sans"'),
  document.fonts.load('400 100px Silkscreen'),
  document.fonts.load('700 100px Silkscreen'),
  document.fonts.load('400 100px VT323'),
]);
const mod = await import(`./scenes/${name}.js`);
const sc = await mod.default(params);
document.body.appendChild(sc.canvas);

window.__meta = { duration: sc.duration, alpha: !!sc.alpha, still: !!sc.still, fps: FPS };
window.__frame = (i, type) => {
  sc.render(i / FPS);
  return sc.canvas.toDataURL(type || (sc.alpha ? 'image/png' : 'image/jpeg'), 0.95);
};
window.__ready = true;

if (params.has('preview')) {
  const t0 = performance.now();
  const loop = () => {
    sc.render(((performance.now() - t0) / 1000) % sc.duration);
    requestAnimationFrame(loop);
  };
  loop();
}
