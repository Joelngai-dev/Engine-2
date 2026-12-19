# motion-kit

Original animated **B-roll** and **overlays** for 9:16 talking-head shorts, built in three.js and
rendered frame by frame to video. The look matches a dark studio clip: a near-black navy
background, studio-blue light, caption yellow `#FFD60A`, bloom, teal and warm colour grading,
film grain and a vignette.

All assets are 1080×1920 at 30 fps.

## Assets

### B-roll (`out/broll/*.mp4`, full-frame, H.264)

| File | Length | Line it illustrates | What happens |
|---|---|---|---|
| `broll-01-one-percent` | 5 s | "beat 99% of people" | A 10×10 grid of spheres. 99 go dark and fall away, one glows yellow, and the camera pushes in. "TOP 1%" appears. |
| `broll-02-rejection` | 5 s | "the shame of rejection" | Rejection messages ("We went with someone else.") fly at the camera, and each gets a red **REJECTED** stamp. |
| `broll-03-repetition` | 5 s | "the boredom of repetition" | An endless ring tunnel with a **DAY 1 → 365** counter. The tunnel alone loops seamlessly (`--args counter=0`). |
| `broll-04-feedback` | 5 s | "the pain of feedback" | Red shards hit a faceted core, denting and rippling it. It then settles bigger, in gold. |
| `broll-05-fail-20` | 6 s | "fail 20 times in a row" | 20 tiles flip to red ✕ faster and faster. Attempt **21** drops in and flips to a gold ✓. |
| `broll-06-keep-going` | 6 s | "keep going long after…" | A glowing orb climbs an endless staircase. Seamless loop. |

### Overlays (`out/overlays/`, transparent)

| File | Length | Use |
|---|---|---|
| `ovl-01-rule-of-three` | 4.6 s | Three list cards flip in one by one (REJECTION / REPETITION / FEEDBACK). |
| `ovl-02-stat-99` | 4 s | An extruded **99%** counts up, turns in 3D and lands with sparks, with "OF PEOPLE" underneath. |
| `ovl-03-sparkle-dissolve` | 1.4 s | A yellow sparkle sweep, like the reference's caption-exit effect. Place it where a caption disappears. |
| `ovl-04-light-sweep` | 1 s | A diagonal light streak with a flare. Place it over a jump cut or punch-in. |
| `ovl-05-frame.png` | still | A black 9:16 canvas with a rounded window, the reference's framing. Put it on the top track. |

Each animated overlay comes in four versions:
- `.mov`: ProRes 4444 with alpha. For Premiere, Final Cut, DaVinci, After Effects and CapCut desktop.
- `.webm`: VP9 with alpha, a small file for web and DaVinci.
- `_screen.mp4`: on black. Use **Screen** or **Add** blend mode where alpha video isn't supported (e.g. CapCut mobile). Works best for the sparkle and light sweep.
- `_preview.mp4`: on blue, for viewing only.

`out/motion-kit_reel.mp4` plays every asset back to back.

## Edit map (using the reference script)

```
0:00  "You can beat 99% of people"          ovl-02-stat-99 over A-roll  (or cut to broll-01)
0:03  "…the shame of rejection,"            broll-02 (1.5–2 s) + ovl-01 starts
0:05  "…the boredom of repetition,"         broll-03 (1.5 s)
0:07  "…and the pain of feedback."          broll-04 (1.5 s); ovl-03 as the caption leaves
0:09  cut / punch-in                        ovl-04-light-sweep over the cut
0:10  "…fail 20 times in a row,"            broll-05
0:14  "…look stupid in front of people…"    stay on A-roll (the face sells it)
0:16  "…keep going long after…"             broll-06 to the end
all   ovl-05-frame.png on the top track; captions above everything
```

Keep B-roll cuts short (1–2 s) and land them on the stressed word. Everything sits outside the
caption band (centre, slightly low), so captions stay readable on top.

## Render it yourself

```bash
npm install
npm i -D playwright && npx playwright install chromium   # if Playwright isn't installed already
node render.cjs                          # everything → out/
node render.cjs broll-05                 # just one scene (substring match)
node render.cjs --stills 0.5,2,4 broll   # quick PNG stills → out/stills/
node render.cjs ovl-01 --args "items=SHAME|BOREDOM|PAIN"
node render.cjs ovl-02 --args "value=73&suffix=%&sub=OF BUYERS"
node render.cjs broll-03 --args "counter=0"
```

ffmpeg must be on your PATH. A full render takes about 4 minutes on 4 CPU cores with software
WebGL, and is faster with a GPU.

To watch a scene live in the browser, serve this folder (`npm run preview`) and open
`/index.html?scene=<name>&preview`.

## How it works

- `src/core.js` holds the shared renderer, the post chain (bloom → tone map → grade with grain,
  vignette, chromatic aberration and split-tone), text planes, particles, easing and the palette (`PAL`, `HEX`).
- Each file in `src/scenes/` exports a factory that returns `{ duration, alpha, render(t) }`.
  `render(t)` depends only on time `t`, so frames come out identical in any order.
- `render.cjs` serves the folder, drives headless Chromium one frame at a time and encodes with ffmpeg.

To change the brand colour, edit `PAL.yellow` and `HEX.yellow` in `src/core.js`. To add a scene,
copy any file in `src/scenes/`; it is picked up automatically.
