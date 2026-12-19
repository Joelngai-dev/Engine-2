"""Word-level timings for the captions.

usage: word_times.py project.json
Whisper word timestamps are only right at 16 kHz (at 24 kHz they come out about
1.5x too long), so the voice is resampled first. Each word start is then snapped
to the real energy onset inside Whisper's span, and the first word of every line
is pinned to beat + 0.17 s (the voice starts at beat + 0.15). Word TEXT comes from
the caption rows, so the screen shows your caps and punctuation, not Whisper's.
Writes <work>/wordtimes.json as [[WORD, start_seconds], ...].
"""
import json, os, re, sys
import numpy as np, soundfile as sf, torch
from transformers import pipeline
from common import load, P, MODELS, beats, ff, script_words

c = load(sys.argv[1])
ff("-i", P(c, "vo_dry.wav"), "-ar", "16000", "-ac", "1", P(c, "vo16.wav"))
x, sr = sf.read(P(c, "vo16.wav"))
torch.set_num_threads(int(os.environ.get("CGA_THREADS", "4")))
asr = pipeline("automatic-speech-recognition", model=os.path.join(MODELS, "whisper"), device="cpu")
ch = asr({"raw": x.astype(np.float32), "sampling_rate": sr}, return_timestamps="word", chunk_length_s=30)["chunks"]
words = script_words(c)
if len(ch) != len(words):
    print("Whisper heard:", [k["text"].strip() for k in ch])
    print("Captions say: ", words)
    sys.exit(f"Word count mismatch ({len(ch)} heard vs {len(words)} in rows). Make each row's words "
             "match what is spoken (numbers spelled the way Whisper writes them count as one word).")
hop = 160
env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
out = []
for w, k in zip(words, ch):
    s, e = k["timestamp"]; a = int(s / 0.01); b = int((e or s + 0.3) / 0.01)
    seg = env[a:b + 1]
    on = a + int(np.argmax(seg > 0.25 * seg.max())) if len(seg) else a
    out.append([w, round(on * 0.01, 2)])
first = 0
for line, bt in zip(c["lines"], beats(c)):
    out[first][1] = round(bt + 0.17, 2)
    first += sum(len(r["text"].split()) for r in line["rows"])
json.dump(out, open(P(c, "wordtimes.json"), "w"))
for w, t in out:
    print(f"{t:6.2f}  {w}")
