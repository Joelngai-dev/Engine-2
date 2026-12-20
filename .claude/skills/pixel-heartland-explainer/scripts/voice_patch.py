#!/usr/bin/env python3
"""Fix a misspoken phrase in a presenter clip with a clone of that clip's own voice.

Step 1, make takes (Qwen3-TTS Base, full ICL clone from a clean 6-10 s stretch
of the same clip, with its exact transcript):

    python voice_patch.py takes --ref ref.wav --ref-text "exact words in ref" \
        --text "and it hit over thirty-two thousand GitHub stars in seventeen days." \
        --out patchA --seeds 1 2 3 4

  Write numbers as words. Transcribe every take (timing.py's whisper setup) and
  keep one that says the line exactly.

Step 2, splice the chosen take over the slip:

    python voice_patch.py splice --clip clip1.mp4 --take patchA_3.wav \
        --start 8.55 8.68 --end 11.6 12.04 --out clip1_fixed.wav

  --start A B: window to search for the quiet point where the patch begins
  (between the last good word and the first bad one). --end A B: window for
  where it ends (the last quiet point inside it is used). Read an RMS profile
  (10 ms hops) to pick these windows; a window that includes a word clips it.
  The take is time-stretched with rubberband to fill the span exactly, matched
  in RMS, and crossfaded over 15 ms. Then mux the wav back with
  ffmpeg -i clip.mp4 -i fixed.wav -map 0:v -map 1:a -c:v copy.

Needs qwen-tts + torch (takes), librosa, soundfile, numpy and ffmpeg.
"""
import argparse, os, subprocess, tempfile
import numpy as np, soundfile as sf

SR = 44100


def load(path):
    if not path.endswith(".wav"):
        tmp = os.path.join(tempfile.mkdtemp(), "a.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vn", "-ac", "1", "-ar", str(SR), tmp], check=True)
        path = tmp
    y, s = sf.read(path)
    y = y if y.ndim == 1 else y.mean(1)
    if s != SR:
        import librosa
        y = librosa.resample(y.astype(np.float64), orig_sr=s, target_sr=SR)
    return y


def quiet(y, a, b, last=False):
    h = int(0.01 * SR)
    i0, i1 = int(a * SR), int(b * SR)
    r = np.array([np.sqrt(np.mean(y[i:i + 2 * h] ** 2)) for i in range(i0, i1, h)])
    idx = max(i for i, v in enumerate(r) if v <= r.min() * 1.5 + 1e-5) if last else int(np.argmin(r))
    return (i0 + idx * h + h) / SR


def stretch(x, tempo):
    d = tempfile.mkdtemp()
    sf.write(f"{d}/i.wav", x, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{d}/i.wav", "-af",
                    f"rubberband=tempo={tempo:.4f}:pitchq=quality:transients=smooth", "-ar", str(SR), f"{d}/o.wav"], check=True)
    return load(f"{d}/o.wav")


def rms(x):
    return np.sqrt(np.mean(x ** 2)) + 1e-9


def takes(a):
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(4)
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.float32)
    p = m.create_voice_clone_prompt(ref_audio=a.ref, ref_text=a.ref_text, x_vector_only_mode=False)
    for s in a.seeds:
        torch.manual_seed(s)
        w, sr = m.generate_voice_clone(text=a.text, language="English", voice_clone_prompt=p, max_new_tokens=a.max_tokens)
        sf.write(f"{a.out}_{s}.wav", w[0], sr)
        print(f"{a.out}_{s}.wav", round(len(w[0]) / sr, 2), "s", flush=True)


def splice(a):
    y = load(a.clip)
    s0 = quiet(y, *a.start)
    s1 = quiet(y, *a.end, last=True)
    p = load(a.take)
    tempo = (len(p) / SR) / (s1 - s0)
    p = stretch(p, tempo)
    p *= rms(y[int(s0 * SR):int(s1 * SR)]) / rms(p)
    n = int(s1 * SR) - int(s0 * SR)
    p = p[:n] if len(p) >= n else np.pad(p, (0, n - len(p)))
    fl = int(0.015 * SR)
    p[:fl] *= np.linspace(0, 1, fl); p[-fl:] *= np.linspace(1, 0, fl)
    o = y.copy()
    seg = o[int(s0 * SR):int(s0 * SR) + n]
    seg[:fl] *= np.linspace(1, 0, fl); seg[fl:-fl] = 0; seg[-fl:] *= np.linspace(0, 1, fl)
    o[int(s0 * SR):int(s0 * SR) + n] = seg + p
    sf.write(a.out, np.clip(o, -1, 1), SR)
    print(f"replaced {s0:.2f}-{s1:.2f}s, take stretched x{tempo:.2f} -> {a.out}")
    if not 0.8 <= tempo <= 1.25:
        print("warning: stretch outside 0.8-1.25 sounds unnatural; pick another take or widen the span")


ap = argparse.ArgumentParser()
sub = ap.add_subparsers(dest="cmd", required=True)
t = sub.add_parser("takes"); t.add_argument("--ref", required=True); t.add_argument("--ref-text", required=True)
t.add_argument("--text", required=True); t.add_argument("--out", required=True)
t.add_argument("--seeds", type=int, nargs="+", default=[1, 2, 3, 4]); t.add_argument("--max-tokens", type=int, default=160)
s = sub.add_parser("splice"); s.add_argument("--clip", required=True); s.add_argument("--take", required=True)
s.add_argument("--start", type=float, nargs=2, required=True); s.add_argument("--end", type=float, nargs=2, required=True)
s.add_argument("--out", required=True)
a = ap.parse_args()
takes(a) if a.cmd == "takes" else splice(a)
