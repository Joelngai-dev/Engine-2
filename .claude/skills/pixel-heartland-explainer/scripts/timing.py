#!/usr/bin/env python3
"""Find when each caption chunk starts in the presenter's voice.

    python timing.py project.json            # writes timing.json next to project.json

Reads the presenter video's audio, transcribes it with faster-whisper
(small.en, word timestamps, the project's name hint as initial_prompt), aligns
the script tokens to the heard words with difflib, and writes:
  {"cap": {"1": t, ...}, "dur": seconds, "end": last word end}
A caption whose words were all missed prints "0/n": fix the hint or the text.
Needs faster-whisper, librosa, soundfile, numpy and ffmpeg.
"""
import difflib, json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel

cfg_path = sys.argv[1]
cfg = json.load(open(cfg_path))
root = os.path.dirname(os.path.abspath(cfg_path))
kit = os.path.join(root, cfg.get("kit", "."))
src = os.path.join(kit, cfg["presenter"])


def norm(t):
    return re.sub(r"[^a-z0-9']", "", t.lower().replace(",000", "000"))


wav = os.path.join(tempfile.mkdtemp(), "v.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", wav], check=True)
y, sr = sf.read(wav)
m = WhisperModel("small.en", device="cpu", compute_type="int8")
segs = m.transcribe(y.astype(np.float32), word_timestamps=True, language="en", initial_prompt=cfg.get("hint", ""))[0]
ws = [(norm(w.word), w.start, w.end) for s in segs for w in s.words if norm(w.word)]
print("heard:", " ".join(w[0] for w in ws))

caps = [c["text"] for c in cfg["captions"]]
st, ci = [], []
for i, c in enumerate(caps, 1):
    for t in c.split():
        if norm(t):
            st.append(norm(t)); ci.append(i)
sm = difflib.SequenceMatcher(None, st, [w[0] for w in ws], autojunk=False)
mp = {}
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        mp[a + k] = b + k
start = {}
for i in range(1, len(caps) + 1):
    ks = [k for k in range(len(st)) if ci[k] == i and k in mp]
    start[i] = ws[mp[ks[0]]][1] if ks else None
    print(f"{i:2d} {caps[i-1][:36]:36s} {start[i] if start[i] is None else round(start[i], 2)}  {len(ks)}/{ci.count(i)}")
# fill gaps by interpolation so the build never breaks
known = [k for k in start if start[k] is not None]
for k in start:
    if start[k] is None:
        prev = max([j for j in known if j < k], default=None)
        nxt = min([j for j in known if j > k], default=None)
        a = start[prev] if prev else 0.0
        b = start[nxt] if nxt else ws[-1][2]
        start[k] = a + (b - a) * 0.5
        print(f"   caption {k} not heard; placed at {start[k]:.2f}s")
out = os.path.join(root, "timing.json")
json.dump({"cap": start, "end": ws[-1][2], "dur": len(y) / sr}, open(out, "w"))
print("wrote", out)
