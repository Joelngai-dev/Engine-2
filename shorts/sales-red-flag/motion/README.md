# Sales red flag: motion graphic explainer

`explainer.mp4` is the finished 9:16 video (35 s, voice, captions, music and effects). `cover.png` is its cover.

| Folder | What is in it |
|---|---|
| `cards/` | 6 illustration cards, 1080x1350 |
| `stickers/` | 12 stickers with a white cut-out edge, transparent background |
| `icons/` | 17 glowing 3D icons, transparent background |
| `transitions/` | Short previews of the 12 transitions, cut from the video |
| `broll/` | 15 clean clips with no captions or neon sign, one for each scene after the opening |

All pictures and clips are three.js objects from `props.js` and sets from `places.js`. The $100 price is only an example.

## Change something
- **A sign, colour or movement:** `main.js`, one `add(...)` block for each scene. Movements are tied to spoken words, for example `T(14, 'cut')` is the word "cut" in line 14.
- **Which transition goes where:** `transitions.json`. Names: `slices`, `blur`, `expand`, `pip`, `slice`, `lattice`, `diamonds`, `triple`, `blinds`, `cutout`. Run `audio.py` again so the sounds follow. A kind used a second time plays faster (`repeat_seconds`). `lands` sets when each piece arrives, `swap` when the new subject steps in front and `join` when the pieces close up (all from 0 to 1 within one transition).
- **The voice:** `clear()` in `audio.py`. It takes out rumble, matches each line to the `CLEAR` tone and evens out the words with `ride()`. Don't put a compressor back: it lifts the breaths, and the voice scored 2.5 instead of 3.4 out of 5. The clearest take of each line is picked by itself, so more takes per line means a better voice.
- **Checking the voice:** `python3 ears.py VOICE REAL_RECORDING` scores how clean it sounds next to the real presenter, and finds clicks.
- **Pace:** `audio.py`. `PACE` is how fast the voice talks, `tight()` cuts the silences inside a line, and the gap between lines is set where `t` moves on. Everything on screen follows.
- **Hits on big words:** `main.js`. `HITS` lists the words that shake and punch in, `BEATS` the words that flash other scenes behind the subject.
- **How a transition moves:** `transitions.js`. Each one stacks real layers, back to front: the old place, cut-out pieces of the whole next scene, the old subject, the new subject. Captions stay on top.
- **The place behind a scene:** the `PLACE` list in `main.js`; the 16 places are three.js sets in `places.js`.
- **What moves in a place** (traffic, snow, fog, spotlights): `alive.js`.
- **Coloured caption words:** `KEY` in `main.js`.
- **An object:** `props.js`. **A card, sticker, icon or the cover:** `assets.js`.
- **The music:** `level()` in `audio.py` sets drums, bass, melody and brightness for each part of the story.
- **The words:** `../lines.json`, then make new voice takes and run `audio.py`. It checks each take against the script, retimes every scene and writes `timing.json`.

```
npm install
python3 audio.py TAKES_DIR WORK_DIR        # voice, music, effects, timing (needs numpy, scipy, faster-whisper, ffmpeg)
bash make.sh WORK_DIR explainer.mp4        # the full video
node render.cjs stills 6,14,29 stills      # quick look at single moments
node render.cjs broll broll                # clean clips
node render.cjs assets .                   # cards, stickers, icons, cover
```
