---
name: pixel-heartland-explainer
description: Make a 9:16 tech or tool explainer in the Pixel Heartland style - 16-bit Singapore heartland pixel cards on top (HDB, MRT, hawker stall, Muse mascot), a waist-up presenter below, cream pixel caption chips on the seam, one full-frame card beat and an original chiptune bed. Use when asked for the pixel / pixel-art / heartland / Sculta-style explainer, to remake a pixel split-screen TikTok, or to render pixel cards, caption chips, a Jimeng 出镜 presenter, voice patches or chiptune for one.
---

# Pixel Heartland Explainer

A 35–45 s vertical explainer: one animated pixel card per script line in the
top half (1080×960), the presenter head-to-waist in the bottom half, 2–4 word
caption chips on the seam, a single full-frame card beat mid-video, and a
ducked chiptune bed. Cards and music are made in code (0 credits). The kit is
`motion-kit/` in this repo; the card list, world and mascot are described in
`motion-kit/director/ref2-pixel-explainer.md`.

## Hard rules

- **Never change content on a visual request.** Card text, numbers, names and
  script wording stay exactly as approved unless the user asks to change them.
  If a visual change would force a text change, ask first.
- **Faces and voices need consent.** Don't upload the user's photo, face or
  voice to any outside or paid tool without an explicit yes for that upload.
  Quote credits before any paid generation and wait for approval.
- Never commit personal media. `motion-kit/out/` is gitignored; keep it so.
- Captions never cover the face. Keep the platform's AI-generated label.
- Original art only: our own mascot (Muse, or `char=robot`), our own
  Singapore world, no third-party logos, characters or game art.

## Workflow

1. **Break down the reference** (if any): script lines, which visual goes with
   each line, timings, the full-frame beat. Write it as a table like the one in
   `director/ref2-pixel-explainer.md`.
2. **Script.** ~2.8 words/s, 12–14 lines, one claim per line. Mark the line
   for the full-frame beat (the "how it works" reset). Get the user's OK; from
   here the words are frozen.
3. **Cards.** Every card takes its text and figures as args, so reuse the 13
   scenes for a new tool, or add `src/scenes/px-NN-*.js` using `src/pixel.js`
   (world, props, mascot, `titleChip`, fonts):
   ```
   cd motion-kit
   node render.cjs px-02-install-size --args "big=2.1 GB&bigSub=Unity&small=4 MB&badge=500× smaller" --name px-02-unity
   node render.cjs --stills 0.5,2 px-02-unity        # quick look before the full render
   ```
   `theme=sg` (default) is the heartland; `char=muse` (default) the mascot.
4. **Caption chips**, one per 2–4 spoken words, key word in red (write `+` as `%2B`):
   ```
   node render.cjs px-cap --args "text=530 times smaller&hl=530" --name px-cap-04
   ```
   For a caption that falls on the full-frame beat, render it lower
   (`y=1460`) as its own file, and push the next one down with `dy` in the
   project file if it is still on screen there.
5. **Presenter.** See `references/presenter-and-voice.md`: waist-up photo with
   both hands, then Jimeng 出镜 (Seedance) clips of ≤15 s with the script lines
   in quotes, or a talking-photo app. Join the clips in order.
6. **Voice.** Either keep the clip's own voice and patch slips
   (`scripts/voice_patch.py`), or lay the user's cloned voice on with
   `scripts/retime_to_voice.py`. Transcribe the result and check every word
   against the script, names and numbers included.
7. **Composite + music.** Copy `scripts/project.example.json` next to your
   work, set the presenter, captions and which caption each card starts on, then:
   ```
   python scripts/timing.py project.json          # caption start times from the voice
   python scripts/composite.py project.json --music drive   # or chill / none
   ```
   Cards start on their line's first word and are sped up to 1.5x (2x for the
   full-frame card) to fit, then hold. Music is ducked to about −30 dB under
   the voice at −14 LUFS, resolves on C major after the last word, 1.6 s tail.
8. **Check before delivering.** Transcribe the final file; make a frame sheet
   (one still per card) and look at it: cards change on the right words,
   captions sit on the seam, nothing covers the face, the full-frame beat shows.
   Then offer: louder or softer music, drive vs chill, re-time any phrase whose
   lip-sync drifts.

## Python environment

The scripts need numpy, soundfile, librosa, faster-whisper and ffmpeg (with
rubberband); voice cloning also needs `qwen-tts` and torch (CPU is fine).
Pass the project name list as the whisper hint (`"hint"` in the project file)
or names come out wrong.

## Files

- `scripts/chiptune.py` – original 120 BPM Am–F–C–G chiptune, `drive` or `chill`.
- `scripts/timing.py` – caption start times from the presenter audio.
- `scripts/composite.py` – the final build (+ music mix).
- `scripts/voice_patch.py` – clone the clip voice and splice fixes over slips.
- `scripts/retime_to_voice.py` – fit a separate voice to lip-synced clips.
- `scripts/project.example.json` – the Sculta video's project file.
- `references/presenter-and-voice.md` – photo, Jimeng prompts, voice cloning, EQ.
