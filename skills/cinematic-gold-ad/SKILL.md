---
name: cinematic-gold-ad
description: Make a premium 9:16 "Cinematic Gold" ad (1080x1920, 60 fps) from the user's own video clips, with their Qwen3-TTS cloned voice read deep and dramatic, bold italic gold kinetic captions, zoom-through camera moves, a film finish and full cinematic sound design. This is the style of the "Customers Don't Care" marketing ad. Use this skill whenever the user asks for a Cinematic Gold video, wants "the same style as the Customers Don't Care ad", or wants a premium, dramatic or luxury vertical ad, reel, TikTok or Short cut from clips they already have and voiced by their cloned voice, even if they don't name the style. Also use it to re-cut, re-voice or re-caption an ad made this way.
---

# Cinematic Gold ad

A 20–30 s premium vertical ad cut from the user's own footage (often AI-generated
clips they made elsewhere). The look and feel:

- **Picture.** Deep charcoal and night-city blacks, warm gold light, electric-blue accents. Every
  cut is a camera move: push through one image into the next, a frozen moment that
  slowly orbits, a punch-in on the hero line. Highlights bloom gold, with fine film grain.
- **Captions.** Italic only, always. A small tracked lead-in line, then a huge Black Italic
  payload in a gold gradient that lands word by word on the voice, with a slanted
  electric-blue bar beneath.
- **Voice.** The user's own cloned voice, deep, slow and dramatic, with natural Singapore English.
- **Sound.** A cinematic bed whose drop hits on the turn of the script. Time stops before it:
  the music goes muffled and a riser pulls into the drop. Then come impacts, a sub-bass hit on the
  last line, an echo tail and a fade to black.

The approved reference is `assets/example_project.json`. It holds every setting of
the delivered "Customers Don't Care" ad, and the scripts rebuild that ad
from it exactly (captions byte-identical). Copy it, then change what is different.

## What the user has told us (their standing choices)

- **Their clips, not new footage.** When they hand over clips, edit those. Don't generate
  replacement video unless they ask.
- **Their Qwen3-TTS clone.** Make it powerful and dramatic, and use the deep version (`voice.deep: true`,
  pitch 0.93). The reference recording is `reference.wav` in the Google Drive folder
  **voice-test**. Its transcript is in `render_preview.py` in the same folder and in the
  example config. Download both with the Google Drive connector.
- **Italic type only.**
- 1080x1920, 60 fps.

## Setup (once per machine)

```bash
bash scripts/setup.sh        # venv, Qwen3-TTS 1.7B Base + tokenizer, Whisper small.en, Inter Display italics
PY=${CGA_HOME:-~/.cinematic-gold-ad}/venv/bin/python
```

You need ffmpeg built with rubberband, minterpolate, libass and sidechaincompress, and
network access to huggingface.co, github.com and assets.mixkit.co. Everything runs on CPU.

## Workflow

### 1. Read the clips before planning anything

For each clip, get its length and resolution, then a contact sheet every 0.5 s. Note
where each distinct shot starts and ends, and any watermark. AI clips often carry a
label in a corner: set `crop` to remove it while staying exactly 9:16.

```bash
ffmpeg -v error -i clip.mp4 -vf "fps=2,scale=180:-1,tile=8x3" -frames:v 1 sheet.png
```

### 2. Plan the script on a beat grid

One line roughly every 3 s. A 25 s ad has 8 lines, each short enough to say in about 2.5 s at a
slow, weighty pace. Give the script a **turn** about halfway (problem → what to do about it).
The music drop, the colour bloom and the biggest flash all land there.

For each line, decide how it shows (`rows`):

| Row kind | Use for |
|---|---|
| `s` small lead-in | Setup words: "THEY CARE ABOUT", "HELP THEM" |
| `b` big payload | The point of the line |
| `h` hero | One or two words that must hit: OVERCOME, THE HERO, POWERFUL. It slams in with a twist, so use at most one per line and only in the second half. |

Colour: white rows by default; **one** gold (`g`) row per line. Use electric blue (`bl`) for
the single question line. To light just one word gold in a white row, add `"gold": ["YOU."]`.
Write row text in caps with the punctuation you want shown. The row words must be the spoken
words, one for one, or the timing step stops and tells you.

### 3. Plan the shots against the beats

Map shots to lines so the picture tells the same story as the voice. Patterns that worked:

- **Opening:** the hero object (gold watch) slowed to fill the first two lines, with a gentle push-in.
  Gold particle bursts on the first hits.
- **Zoom-through cuts** between shots that rhyme visually (watch face → eye → pupil → man).
  Aim `camera.center` at the thing being flown into. A wrong centre zooms into
  cheek or sky, so check frames at t−0.1 and t+0.1 of each cut.
- **Time-stop on the question:** hold a frame (`freeze`), drain the colour, orbit slowly.
- **Turn:** the portrait opens dull and blooms into vibrant colour on the drop.
- **Hero line:** a wide, aspirational back view (rooftop at sunrise) with a punch-in.
- **Ending:** pull back from the final portrait, fade to black.

Shot `len` values must add up to `duration`. Slowing a shot to about 0.7× is fine at 60 fps,
because interpolation hides it; much slower and motion smears.

### 4. Voice

```bash
$PY scripts/pipeline.py project.json --only tts      # 3 takes per line (seeds/temps vary)
$PY scripts/pipeline.py project.json --from pick --to words
```

`pick` keeps the longest take that Whisper hears word-perfect and that fits its slot, then
prints every take. If a line has no good take, rerun tts with `--lines N --takes 5`. If
every take overruns, shorten the line or move the next beat. Listen to
`work-*/vo_master.mp3` yourself before going on. A wrong stress or a flat read is easier
to fix now than after the edit.

TTS on CPU is slow. Measured on 4 threads: the model loads in about 80 s, then each 2 s take
takes about 22 s, so 8 lines × 3 takes is roughly 10 minutes. Start it, then plan the shots
while it runs.

The picture stages (base to render) take another 12–13 minutes at 1080x1920 60 fps.
Most of that is motion interpolation in `base`. Run long stages in the background.

### 5. Picture, captions, sound

```bash
$PY scripts/pipeline.py project.json --from titles   # titles base camera grade mix render check
```

After a run you can rerun any stage alone with `--only <step>`. Shots are cached, so set
`CGA_FORCE=1` to recut them after changing `shots`. The stages are:

- **titles:** the caption file and the lower-third gradient.
- **base:** cut, retime, interpolate, grade, particles, flashes.
- **camera:** zoom-throughs, orbit, punch-in, RGB-split impacts.
- **grade:** bloom, S-curve, sharpen, light leaks, grain.
- **mix:** voice, ducked music, time-stop, sound effects, sub drop, echo, loudness.
- **render:** final encode. **check:** measurements and a contact sheet.

### 6. Check before showing anyone

`check` prints duration, resolution, fps and loudness (expect about −13 LUFS, peak about −2 dB).
It runs Whisper on the final mix against the script and writes `contact.png`, one frame per
line taken after its last word lands. **Look at the contact sheet.** You are looking for:

- clipped, overlapping or half-revealed text
- captions sitting on a face
- interpolation artefacts (warped hands, smeared edges)
- a zoom-through aimed at the wrong spot

Then send the video to the user and say what was made and anything you could not verify.

### 7. Improvement rounds

When asked for improvement rounds, work in this order and render after each round:

1. typography
2. camera and transitions
3. colour finish
4. sound design

The reference ad's settings are the result of three rounds of each. Start from them, rather
than from the plain defaults.

## Gotchas (each cost time once)

- **Whisper word timestamps at 24 kHz come out about 1.5× too long.** `word_times.py` resamples
  to 16 kHz and snaps to energy onsets. Snapping to onsets alone merges neighbouring words,
  which is why both are used.
- **minterpolate leaves shots 0.07–0.12 s short.** `build_base.py` pads and trims each one to
  its exact length. Concat fails on a sample-aspect mismatch without `setsar=1`.
- **Limiter.** `alimiter` must have `level=0`, or it pushes peaks back up to −0.1 dB.
- **Shadow under the captions** has to keep its 18 px blur through the intro animation, or it
  pops in hard and looks cheap.
- **Gold gradient** needs 12 bands; with 3–5 bands the stripes show on big words.
- **Accent bar** needs extra space under its row, or it crowds the next line.
- **Heartbeat and low sound effects** mask the voice quickly. Keep them around 0.3 volume
  and check the voice with Whisper after mixing.

## Files

- `scripts/pipeline.py`: runs the steps in order (`--from`, `--to`, `--only`).
- `scripts/tts_takes.py`, `pick_takes.py`, `master_voice.py`, `word_times.py`: voice.
- `scripts/titles.py`: italic captions (ASS) and the lower-third gradient.
- `scripts/build_base.py`, `particles.py`, `camera.py`, `grade.py`: picture.
- `scripts/mix.py`, `render.py`, `check.py`: sound, output, verification.
- `scripts/common.py`: config loading, paths, fonts, Mixkit asset cache.
- `references/config.md`: every config field, and how to find a music drop. Read it when
  writing a new project.json.
- `assets/example_project.json`: the approved reference ad.
