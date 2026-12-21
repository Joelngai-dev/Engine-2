#!/usr/bin/env python3
"""wordcheck.py - read through a video word by word and flag words that may sound odd.

Flags a word when:
  LOW   the speech model is unsure what it heard (probability < 0.6 in either model)
  DIFF  two models hear different words
  CUT   an edit point falls inside or right at the edge of the word (pass --cuts)
  FAST/SLOW  the word is unusually short or long for its length

usage:
  python3 wordcheck.py video.mp4 [--cuts 1.23,4.56,...] [--script "..."]
"""
import argparse, re, subprocess
import numpy as np

SR = 16000


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def n(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def run(model, a):
    segs, _ = model.transcribe(a, word_timestamps=True, condition_on_previous_text=False, beam_size=5)
    return [dict(w=x.word.strip(), s=x.start, e=x.end, p=x.probability) for s in segs for x in s.words]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--cuts", default="")
    args = ap.parse_args()
    from faster_whisper import WhisperModel
    a = load(args.video)
    A = run(WhisperModel("medium.en", device="cpu", compute_type="int8"), a)
    B = run(WhisperModel("small.en", device="cpu", compute_type="int8"), a)
    cuts = [float(c) for c in args.cuts.split(",") if c]

    print(f"{'time':>6}  {'word':<14} {'p(med)':>6} {'p(sm)':>6}  flags")
    flagged = 0
    for w in A:
        mid = (w["s"] + w["e"]) / 2
        b = min(B, key=lambda x: abs((x["s"] + x["e"]) / 2 - mid)) if B else None
        flags = []
        pb = b["p"] if b and abs((b["s"] + b["e"]) / 2 - mid) < 0.4 else 0.0
        if w["p"] < 0.6 or pb < 0.6:
            flags.append("LOW")
        if not b or n(b["w"]) != n(w["w"]):
            flags.append(f"DIFF(small heard '{b['w'] if b else ''}')")
        if any(w["s"] - 0.04 <= c <= w["e"] + 0.04 for c in cuts):
            flags.append("CUT")
        letters = len(n(w["w"]))
        d = w["e"] - w["s"]
        if letters >= 3 and d / letters < 0.025:
            flags.append("FAST")
        if letters and d / max(letters, 2) > 0.22:
            flags.append("SLOW")
        flagged += bool(flags)
        print(f"{w['s']:6.2f}  {w['w']:<14} {w['p']:6.2f} {pb:6.2f}  {' '.join(flags)}")
    print(f"\n{flagged} of {len(A)} words flagged")


if __name__ == "__main__":
    main()
