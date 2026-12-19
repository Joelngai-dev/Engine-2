// Pixel background plate (1080×960, no text): sky, clouds, skyline, ground; the mascot walks across.
// Params: walker (1/0), dur.
import { stage, world, mascot } from '../pixel.js';

export default async function (params) {
  const WALK = params.get('walker') !== '0', DUR = +(params.get('dur') || 6);
  const st = stage(960);
  return {
    duration: DUR, canvas: st.cv,
    render(t) { st.frame((p) => { world(p, t, { scroll: t * 14 }); if (WALK) mascot(p, -20 + (t / DUR) * 310, 226, t, { walk: 4 }); }); },
  };
}
