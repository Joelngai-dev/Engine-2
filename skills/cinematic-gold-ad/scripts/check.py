"""Check the final video before showing anyone.

usage: check.py project.json
Prints duration / size / fps, loudness (target about -13 LUFS, peak at or below -2 dB),
what Whisper hears in the final mix against the script, and writes contact.png:
one frame per line, taken just after its last word lands, so you can see every
caption fully revealed. LOOK at contact.png: check for clipped or overlapping
text, captions over faces, and broken interpolation (warped hands, smeared edges).
"""
import json, os, re, subprocess, sys
from common import load, P, ff, beats, ends

c = load(sys.argv[1]); D = c["duration"]
out = os.path.join(c["_dir"], c["output"]) if c.get("output") else P(c, "final.mp4")
print(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
      "format=duration,size:stream=width,height,r_frame_rate", "-of", "compact", out], text=True))
r = subprocess.run(["ffmpeg", "-hide_banner", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
print("\n".join(l.strip() for l in r.splitlines() if re.match(r"\s+(I|Peak):", l)))

W = json.load(open(P(c, "wordtimes.json"))); n = 0; times = []
for line, e in zip(c["lines"], ends(c)):
    k = sum(len(r["text"].split()) for r in line["rows"]); n += k
    times.append(min(W[n - 1][1] + 0.55, e - 0.12))
for i, t in enumerate(times):
    ff("-ss", f"{t:.2f}", "-i", out, "-frames:v", "1", "-vf", "scale=270:-1", P(c, "cs", f"{i:02d}.png"))
ff("-i", P(c, "cs", "%02d.png"), "-vf", f"tile={len(times)}x1", "-frames:v", "1", P(c, "contact.png"))
print("contact sheet:", P(c, "contact.png"), "frames at", [round(t, 2) for t in times])

ff("-i", out, "-ac", "1", "-ar", "16000", P(c, "final16.wav"))
import numpy as np, soundfile as sf, torch
from transformers import pipeline
from common import MODELS
asr = pipeline("automatic-speech-recognition", model=os.path.join(MODELS, "whisper"), device="cpu")
x, sr = sf.read(P(c, "final16.wav"))
heard = asr({"raw": x.astype(np.float32), "sampling_rate": sr}, chunk_length_s=30)["text"].strip()
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("'", "").replace("\u2019", "")).split()
want = norm(" ".join(l["text"] for l in c["lines"]))
print("heard:", heard)
print("VOICE CHECK:", "every word clear" if norm(heard) == want else "MISMATCH - listen and compare with the script")
