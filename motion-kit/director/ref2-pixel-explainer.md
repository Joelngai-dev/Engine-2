# Reference 2: pixel-art split-screen tech explainer

A breakdown of a 42 s TikTok explainer about Sculta, an open-source 3D modelling engine for AI agents, plus the kit built to make our own version. Every asset here is original: our own mascot, our own palette and no third-party logos.

## Format

| | |
|---|---|
| Canvas | 1080×1920, 9:16 |
| Layout | 50/50 split. Pixel-art explainer card on top (1080×960), presenter webcam below (1080×960) |
| Length | 42 s, about 2.8 words per second, 13 visual beats |
| Cut rhythm | A hard cut on every claim, every 1–4 s. Elements pop in 0.1–0.4 s after the cut |
| Captions | Small uppercase pixel caps, 2–4 words at a time, on a cream chip at the seam (y ≈ 975) |
| Audio | Voice only, delivered dry and fast. No music bed was audible |

## Visual style

- **World.** Four-band blue sky with drifting pixel clouds. Two parallax teal skylines. A grass strip and a scrolling brick floor.
- **Grid.** 1 art pixel = 4 screen pixels, so the art is 270×240 per card. Edges are hard, with no anti-aliasing and no gradients.
- **Palette.** Sky blues. Navy panels with a steel edge. An orange isometric cube as the hero object. Red for keywords and badges. Yellow/black hazard stripes on machines. Cream for cards.
- **Title chip.** A white notched box with a grey drop offset, at the top centre on every card. Navy heading font with one red keyword.
- **Numbers.** Large and outlined. Counters tick up, bars race, coin stacks grow.
- **Card visuals (Singapore set).** Text, numbers and timings follow the reference beats; the pictures are our own:

| Card | Visual |
|---|---|
| px-01 | Muse at a hawker stall signed "3D MODELING", a cube served on the counter |
| px-02 | A whole HDB block (953 MB) vs one void-deck letterbox (1.7 MB) |
| px-03 | MRT next-train board racing the two cold starts; the train pulls out |
| px-04 | The repo as a poster on the void-deck notice board |
| px-05 | A hawker-stall queue, each person holding a star; the signboard is the star button |
| px-06 | Muse stuck at the fare gantry, coins draining into the gate |
| px-07 | A point-and-click desktop on a desk, cursor hopping between menus, Muse puzzled |
| px-08 | The plate assembles from falling tiles, holes pop out; Muse types on a laptop |
| px-09 | The engine as a tap-to-pay transit card |
| px-10 | Two receipt printers, one long receipt, one short |
| px-11 | A steaming chilli crab (Rust's crab) |
| px-12 | An MRT network map with the engine as the interchange |
| px-13 | An MRT wayfinding sign pointing down |

**Mascot.** A small robot walks or rides a rail along the ground in most cards. It gives continuity across hard cuts.
- **One full-frame beat.** At "purpose-built for AI" (22–27 s) the split disappears. A navy blueprint grid fills the screen, code types out and a CNC drill cuts the part. It is the visual reset of the video.

## Timeline (reference)

| Time | Line (paraphrased) | Top card |
|---|---|---|
| 0–3 | Someone rebuilt Blender for AI agents | Press labelled "3D MODELING" stamps a cube on a conveyor |
| 3–6 | 500× smaller | Server rack "953 MB" vs chip "~1.7 MB" |
| 6–7 | 80× faster | Race bars 1,306.8 ms vs 15.3 ms |
| 7–10 | It's called Sculta, open source, free | Repo card with "Open source" and "Free" chips |
| 10–14 | 18,000 stars in 9 days | Star button counter, stars raining |
| 14–18 | Claude + Blender is slow and a token hog | Token meter draining coins into a loading box |
| 18–22 | Blender wasn't made for agents | "import bpy" code panel, clogged pipe |
| 22–27 | Sculta is purpose-built for AI | **Full frame.** Blueprint grid, `box(4, 2, 0.4)`, drill cuts 4 corner holes |
| 27–29 | 1.7 MB engine | Chip "~1.7 MB" |
| 29–32 | 12× fewer tokens | Coin stacks Blender vs Sculta |
| 32–34 | Built in Rust | Gears |
| 34–39 | Works with any coding agent | Hub with cables to agent tags |
| 39–42 | Link and setup guide below | Monitor with cube, "Description below" chip |

## Fact check (from the project's GitHub README, 19 Dec 2026)

| Claim in the video | What the README says | Use in our version |
|---|---|---|
| 500× smaller | 953 MB vs ~1.7–1.8 MB, "~530× smaller" | **530× smaller** |
| 80× faster | Cold start + GLB export, 1,306.8 ms vs 15.3 ms, "~77–89×" | **About 85× faster** |
| 18,000 stars in 9 days | 32,657 stars, repo created 2 Dec 2026 | **Over 32,000 stars in 17 days** |
| 12× fewer tokens | 12-model average 294,661 vs 84,551 = 3.49×, best case 15.5× | **3.5× fewer on average** |
| 1.7 MB engine | ~1.7 MB native, ~0.8 MB WASM | 1.7 MB (or 0.8 MB WASM) |
| Built in Rust | Pure Rust, GPL-3.0 | Built in Rust, GPL-3.0 |
| Any coding agent | Claude Code, Codex, Cursor, Antigravity via MCP (4 tools) | Name all four |

Recheck the star count on the day you post, because it moves daily.

## Our script (about 38 s)

| # | Line | Card |
|---|---|---|
| 1 | Somebody just built a Blender for AI agents, | px-01-hook |
| 2 | and it's 530 times smaller | px-02-install-size |
| 3 | and about 85 times faster to start. | px-03-cold-start |
| 4 | It's called Sculta. It's open source and free, | px-04-repo |
| 5 | and it hit over 32,000 GitHub stars in 17 days. | px-05-stars |
| 6 | Normally, when you hook an AI agent up to Blender, it's slow and it eats tokens. | px-06-token-drain |
| 7 | Blender's Python API was made for humans, not agents. | px-07-python-api |
| 8 | Sculta was built for AI from day one. | **px-08-inside (full frame)** |
| 9 | It's a 1.7 megabyte engine, | px-09-native-chip |
| 10 | it uses about 3.5 times fewer tokens on average, | px-10-tokens |
| 11 | and it's built in Rust, so it's fast. | px-11-rust |
| 12 | It works with Claude Code, Codex, Cursor or Antigravity. | px-12-hub |
| 13 | The link and full setup guide are in the description. | px-13-cta |

## Kit

| File | What it is |
|---|---|
| `out/broll/px-01…px-13*.mp4` | 13 top-half cards, 1080×960, 30 fps, 2.5–4.5 s each |
| `out/broll/px-08-inside.mp4` | Full-frame 1080×1920 blueprint beat, 5 s |
| `out/broll/px-bg.mp4` | Text-free background plate with the mascot walking, 6 s |
| `out/overlays/px-cap-*.png` | Transparent caption chips at the seam, one per caption beat |
| `out/overlays/px-cap-17-full.png` | The "built for AI" caption placed lower (y 1460) for the full-frame beat |
| `out/px/px-kit-preview.mp4` | 44 s preview: every card in script order, captions on, a placeholder where the webcam goes |
| `out/px/px-cards-contact.jpg` | Contact sheet of the 12 split-screen cards |
| `out/overlays/px-sprites.png` | Mascot sprite sheet: idle, idle bob, walk A/B, talk, wave, facing left |
| `src/pixel.js` | The pixel library: world, props, mascot, title chip, fonts |

**Card visuals (Singapore set).** Text, numbers and timings follow the reference beats; the pictures are our own:

| Card | Visual |
|---|---|
| px-01 | Muse at a hawker stall signed "3D MODELING", a cube served on the counter |
| px-02 | A whole HDB block (953 MB) vs one void-deck letterbox (1.7 MB) |
| px-03 | MRT next-train board racing the two cold starts; the train pulls out |
| px-04 | The repo as a poster on the void-deck notice board |
| px-05 | A hawker-stall queue, each person holding a star; the signboard is the star button |
| px-06 | Muse stuck at the fare gantry, coins draining into the gate |
| px-07 | A point-and-click desktop on a desk, cursor hopping between menus, Muse puzzled |
| px-08 | The plate assembles from falling tiles, holes pop out; Muse types on a laptop |
| px-09 | The engine as a tap-to-pay transit card |
| px-10 | Two receipt printers, one long receipt, one short |
| px-11 | A steaming chilli crab (Rust's crab) |
| px-12 | An MRT network map with the engine as the interchange |
| px-13 | An MRT wayfinding sign pointing down |

**Mascot.** The default is `char=muse`, a pixel version of the Muse plush: fuzzy beige body, cream face window, dot eyes, blush and a small smile. Add `char=robot` to `--args` for the CRT robot.

**World themes.** The default is `theme=sg`, a Singapore heartland: HDB blocks with painted stripes and void decks, an MRT viaduct with a passing train, palms and rain trees, the CBD skyline in the haze and terracotta pavers. Add `theme=classic` to `--args` for the first kit's generic city.

Every card takes its text and numbers as `--args`, so the same kit covers the next tool or repo. For example:

```
node render.cjs px-cap --args "text=link %2B setup guide&hl=link" --name px-cap-25   # write + as %2B
node render.cjs px-05-stars --args "to=50000&days=30" --name px-05-stars-50k
node render.cjs px-02-install-size --args "big=2.1 GB&bigSub=Unity&small=4 MB&badge=500× smaller" --name px-02-unity
```

## Edit notes

- Top card plays over the presenter in the bottom half. Cut cards on the first stressed word of each line.
- Put the caption chip at the seam (y ≈ 975) so it never covers the face or the card art.
- On the full-frame beat (line 8) the presenter disappears for about 4 s, then the split comes back on "1.7 megabyte".
- Fonts: Pixelify Sans for headings, Silkscreen for captions and figures (its digits stay readable at small sizes), and VT323 for code. All are SIL Open Font License.
