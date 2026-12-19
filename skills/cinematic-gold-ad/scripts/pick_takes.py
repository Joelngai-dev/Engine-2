"""Check every take with Whisper, pick one per line, and lay the dry voice on the beat grid.

usage: pick_takes.py project.json
A take qualifies when Whisper hears exactly the script words and it fits its slot
(line start to next line start, minus 0.25 s). Among those, the LONGEST wins: the
slower, weightier read sounds more dramatic. Each line starts at beat + 0.15 s.
Writes <work>/vo_dry.wav and <work>/takes_report.json; prints the report.
"""
import glob, json, math, os, re, sys
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly
from transformers import pipeline
from common import load, P, MODELS, beats, ends

c = load(sys.argv[1])
torch.set_num_threads(int(os.environ.get("CGA_THREADS", "4")))
asr = pipeline("automatic-speech-recognition", model=os.path.join(MODELS, "whisper"), device="cpu")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("'", "").replace("\u2019", "")).split()


def to16k(x, sr):
    g = math.gcd(16000, sr)
    return resample_poly(x, 16000 // g, sr // g).astype(np.float32)


def trim(x, sr, th=0.01):
    idx = np.where(np.abs(x) > th)[0]
    if not len(idx):
        return x
    return x[max(idx[0] - int(0.04 * sr), 0):min(idx[-1] + int(0.12 * sr), len(x))]


report, chosen, sr0 = [], [], None
for i, (line, b, e) in enumerate(zip(c["lines"], beats(c), ends(c)), 1):
    cands = []
    for f in sorted(glob.glob(P(c, "takes", f"L{i}_t*.wav"))):
        x, sr = sf.read(f)
        if x.ndim > 1:
            x = x.mean(1)
        sr0 = sr; x = trim(x, sr); d = len(x) / sr
        heard = asr({"raw": to16k(x, sr), "sampling_rate": 16000})["text"].strip()
        cands.append(dict(f=f, d=round(d, 2), heard=heard, ok=norm(heard) == norm(line["text"]),
                          fits=d <= e - b - 0.25, x=x))
    if not cands:
        sys.exit(f"No takes for line {i}. Run tts_takes.py first.")
    good = [k for k in cands if k["ok"] and k["fits"]] or [k for k in cands if k["ok"]]
    if not good:
        print(f"!! line {i}: no take was heard correctly, using the longest anyway. Make more takes.")
        good = cands
    best = max(good, key=lambda k: k["d"])
    chosen.append(best)
    report.append({"line": line["text"], "chosen": os.path.basename(best["f"]),
                   "takes": [{k: t[k] for k in ("f", "d", "heard", "ok", "fits")} for t in cands]})
    flag = "" if best["fits"] else "  (OVERRUNS its slot: shorten the line or move the next beat)"
    print(f"L{i}: {os.path.basename(best['f'])} {best['d']}s{flag}")
    for t in cands:
        print(f"     {os.path.basename(t['f'])} {t['d']:5.2f}s ok={t['ok']} fits={t['fits']} | {t['heard']}")

out = np.zeros(int(c["duration"] * sr0))
for b, k in zip(beats(c), chosen):
    s = int((b + 0.15) * sr0); x = k["x"][:max(len(out) - s, 0)]; out[s:s + len(x)] += x
sf.write(P(c, "vo_dry.wav"), out, sr0)
json.dump(report, open(P(c, "takes_report.json"), "w"), indent=1)
print("wrote", P(c, "vo_dry.wav"))
