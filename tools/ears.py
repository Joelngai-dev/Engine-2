#!/usr/bin/env python3
"""ears.py - let Claude "listen" to a voice clip.

Reports what was said (vs the script), pacing, pauses, and how expressive the
voice is (pitch movement + loudness movement), with a plain verdict.

usage:
  python3 ears.py clip.mp4 [more clips...] [--script "expected line"] [--model medium.en]
"""
import argparse, difflib, re, subprocess, sys
import numpy as np

SR = 16000
ALIASES = {"cloud": "claude", "claw": "claude", "clawd": "claude", "clawed": "claude",
           "clawie": "claude", "claud": "claude", "vidiq": "vidiq", "vid": "vid"}


def load_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def norm(w):
    w = re.sub(r"[^a-z0-9']", "", w.lower())
    return ALIASES.get(w, w)


def hear(path, model, script=None):
    import parselmouth
    a = load_audio(path)
    dur = len(a) / SR
    segs, _ = model.transcribe(a, word_timestamps=True, condition_on_previous_text=False)
    words = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    text = " ".join(w for w, _, _ in words)

    # pauses between words
    pauses = [(words[i][2], words[i + 1][1]) for i in range(len(words) - 1)
              if words[i + 1][1] - words[i][2] >= 0.35]
    speech = (words[-1][2] - words[0][1]) if words else 0
    wps = len(words) / speech if speech else 0

    # pitch (semitones re 100 Hz) on voiced frames
    snd = parselmouth.Sound(a.astype(np.float64), SR)
    pitch = snd.to_pitch(time_step=0.01, pitch_floor=70, pitch_ceiling=400)
    f0 = pitch.selected_array["frequency"]
    f0 = f0[f0 > 0]
    st = 12 * np.log2(f0 / 100) if len(f0) else np.array([0.0])
    st_sd = float(np.std(st))
    st_range = float(np.percentile(st, 95) - np.percentile(st, 5)) if len(f0) else 0.0

    # loudness movement on speech frames (50 ms)
    hop = int(0.05 * SR)
    rms = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) + 1e-9 for i in range(0, len(a) - hop, hop)])
    db = 20 * np.log10(rms)
    loud = db[db > db.max() - 30]
    db_sd = float(np.std(loud))

    # verdict
    score = 0
    score += 2 if st_sd >= 3.0 else 1 if st_sd >= 2.0 else 0
    score += 2 if st_range >= 10 else 1 if st_range >= 7 else 0
    score += 1 if db_sd >= 6 else 0
    score += 1 if wps >= 2.6 else 0
    verdict = ["MONOTONE", "MONOTONE", "FLAT-ISH", "OK", "LIVELY", "LIVELY", "VERY LIVELY"][score]

    print(f"\n=== {path}")
    print(f"length {dur:.1f}s | speech {speech:.1f}s | {len(words)} words | {wps:.2f} words/s")
    print(f"heard: {text}")
    if pauses:
        print("pauses >=0.35s: " + ", ".join(f"{s:.2f}-{e:.2f} ({e - s:.2f}s)" for s, e in pauses))
    print(f"pitch: median {np.median(f0) if len(f0) else 0:.0f} Hz | movement sd {st_sd:.1f} st | "
          f"range(5-95%) {st_range:.1f} st")
    print(f"loudness movement sd {db_sd:.1f} dB")
    print(f"VERDICT: {verdict} (score {score}/6; monotone < 2 st sd, lively >= 3 st sd)")

    if script:
        exp = [norm(w) for w in script.split() if norm(w)]
        got = [norm(w) for w, _, _ in words if norm(w)]
        sm = difflib.SequenceMatcher(a=exp, b=got)
        issues = []
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op == "equal":
                continue
            got_span = words[j1:j2]
            t = f" @{got_span[0][1]:.2f}-{got_span[-1][2]:.2f}" if got_span else ""
            issues.append(f"{op}: script '{' '.join(exp[i1:i2])}' -> heard '{' '.join(got[j1:j2])}'{t}")
        print("script check: " + ("all words match" if not issues else "\n  " + "\n  ".join(issues)))
    return dict(path=path, wps=wps, st_sd=st_sd, st_range=st_range, db_sd=db_sd, verdict=verdict)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    ap.add_argument("--script")
    ap.add_argument("--model", default="medium.en")
    args = ap.parse_args()
    from faster_whisper import WhisperModel
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    for f in args.files:
        hear(f, model, args.script)


if __name__ == "__main__":
    sys.exit(main())
