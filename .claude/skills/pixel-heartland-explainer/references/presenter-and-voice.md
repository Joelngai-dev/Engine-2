# Presenter and voice

## 1. Presenter photo (for apps that only take a photo)

The talking-head app and Jimeng 出镜 both start from one photo. It must be:

- waist-up, head to belt, with **both hands in frame** (a pen in one hand reads well);
- the same person, clothes and lighting as any existing footage;
- on the background the final video will use: the blurred pixel street works
  best (`out/stills/px-bg-plate@2.png`, rendered with
  `node render.cjs --stills 2 --args "walker=0" --name px-bg-plate px-bg`).

If the user only has a head-and-shoulders photo, extend it with an image model
(e.g. vidIQ image edit with the photo as reference, about 12 credits a
picture). **Uploading a person's face to any outside tool needs their explicit
yes first, every time**, and a quote for any paid step.

Cut-out for background swaps: `rembg` with the `birefnet-portrait` model, one
image per process (two in one process can run out of memory). Composite the
cut-out with its feet off the bottom edge and the plate's ground line at about
y = 1060–1100 of 1920, scaled 1.5x nearest-neighbour so the pixels stay crisp.

Image-edit prompt (ChatGPT or any photo-reference model):

```
Extend this photo to a waist-up shot of the same person, head to belt, both
hands visible at chest height, right hand holding the same black pen, left hand
open in an explaining gesture. Keep the face, hair, clothes and lighting exactly
the same. Plain background. 9:16, photorealistic.
```

## 2. Jimeng 出镜 (Seedance) clips

Best practice (community guides, not official docs):

- Put spoken lines in English inside "double quotes"; that drives the voice and
  lip-sync. At most ~16 words per timed segment.
- One clip is 4–15 s, so a 40 s script is 3 clips of ~14 s. Split at sentence ends.
- One locked camera, slow simple motion; no turning or walking.
- Order: @图片1 → framing → timed action + dialogue → 风格 → 约束.
- If 出镜 takes an audio reference, add `@音频1 作为配音，口型与音频精准同步`
  and the user's own voice drives the lips instead.
- Keep the platform's "AI生成" label; it is its AI-content label.

Template (one per clip; dialogue is the script, word for word):

```
@图片1 中的男子作为主角，人物外貌、发型、<服装>、手中的黑色钢笔和背景与参考图完全一致。固定机位，正面中景，从头顶到腰部入镜，人物居中，双手始终在画面内。
0-7秒：他直视镜头，自信有力地用英文说："<line 1>" 右手拿笔轻点强调，左手张开向前。
7-14秒：他微微点头，继续说："<line 2>" 双手在胸前展开。
风格：写实，柔和均匀的光线，电影预告片旁白般的语气。
约束：口型与英文台词精准同步，单人说话，动作自然缓慢，不要转身，不要走动，镜头不推拉，背景保持不变，不要字幕。
```

Useful gesture lines to vary across segments: 双手摊开，微微摇头 (problem);
左手轻放胸口 (sincere claim); 双手向前推出 (strong claim); 左手手指逐个点数
(a list); 用笔指向下方，露出自信的微笑 (CTA: link below).

When the clips come back: transcribe each with the name hint and compare with
the script. Seedance often slips on numbers and names ("30,000 gible stars",
"it's in Rust"). Proper nouns it can't say (e.g. "Sculta" → "Sculpta") are
usually left; tell the user.

## 3. Voice options

**A. Keep the clip's own voice (best lip-sync).** Patch each slip with
`scripts/voice_patch.py`: `takes` clones the clip voice from a clean 6–10 s
stretch of the same clip (full ICL with its exact transcript), then `splice`
drops the best take over the slip at quiet points. Verify by transcribing again.

**B. Use the user's cloned voice.** `scripts/retime_to_voice.py` aligns it
phrase by phrase, splitting each length difference between voice tempo and a
motion-interpolated video slow-down.

## 4. Cloning the user's voice (Qwen3-TTS)

- Model: `Qwen/Qwen3-TTS-12Hz-1.7B-Base`, CPU float32, `torch.set_num_threads(4)`.
- Reference: 15–25 s of the user speaking **in the target language**. Force the
  transcription language (`language="en"`): auto-detect mislabelled an English
  Singaporean recording as Malay. Trust the user about what language they spoke.
- Full ICL (`x_vector_only_mode=False`) with the exact reference text gives the
  user's accent. An x-vector-only clone from a different-language sample keeps
  the timbre but not the accent (it came out sounding South Asian).
- For an accent the sample lacks: make a VoiceDesign reference in that accent
  (e.g. "Singaporean English male, deep baritone, confident, not shouting"),
  then combine its ICL codes with the user's x-vector via `VoiceClonePromptItem`.
- Generate line by line with `max_new_tokens` ~ 12 per word; a mismatched
  reference language can run away for 40+ minutes.
- Pace: `atempo=1.1`. Check every line with whisper; regenerate misses.

Crisp, present voice chain (the model output lacks 2–8 kHz; don't boost bass):

```
aresample=48000:resampler=soxr,atempo=1.1,highpass=f=80,
equalizer=f=320:t=q:w=1:g=-4,equalizer=f=1500:t=q:w=1:g=2,
equalizer=f=3000:t=q:w=1:g=8,highshelf=f=4500:g=10,highshelf=f=8000:g=3,
aexciter=amount=2:drive=6:freq=6000:ceil=16000,deesser=i=0.4,
acompressor=threshold=-20dB:ratio=3:attack=4:release=100:makeup=3,
alimiter=limit=0.95,loudnorm=I=-14:TP=-1:LRA=7
```

Apps with a 30 s audio cap: split at sentence ends into ≤30 s parts (mp3 and wav).
