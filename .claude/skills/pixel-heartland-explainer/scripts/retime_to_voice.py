#!/usr/bin/env python3
"""Put a separately made voice (e.g. the user's cloned voice) onto generated
presenter clips that already lip-sync to their own audio, phrase by phrase.

    python retime_to_voice.py --voice myvoice.wav --clips c1.mp4 c2.mp4 c3.mp4 \
        --phrases phrases.json --hint "Names, Brand, ..." --outdir retimed/

phrases.json: one list of phrases per clip, in order, exactly as spoken, e.g.
  [["Somebody just built a Blender for AI agents,", "and it's 530 times smaller,"],
   ["Normally, when you hook an AI agent up to Blender,", ...]]

Both the voice and each clip are transcribed (faster-whisper small.en) and the
phrases located with difflib. For each phrase with voice length S and clip
length T, the difference is split evenly: the video is slowed by sqrt(S/T)
(motion-interpolated to 30 fps) and the voice tempo set to match the new span.
The voice is cut at RMS minima between phrases, so no word is clipped. Writes
<outdir>/clipN.mp4 with the new voice. Lip-sync stays close, not exact: check
each phrase and offer to re-time any that drift.
Needs faster-whisper, librosa, soundfile, numpy and ffmpeg (with rubberband).
"""
import argparse, difflib, json, math, os, re, subprocess, tempfile
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument("--voice", required=True); ap.add_argument("--clips", nargs="+", required=True)
ap.add_argument("--phrases", required=True); ap.add_argument("--hint", default="")
ap.add_argument("--outdir", required=True)
a = ap.parse_args()
os.makedirs(a.outdir, exist_ok=True)
TMP = tempfile.mkdtemp()
PH = json.load(open(a.phrases))
assert len(PH) == len(a.clips), "one phrase list per clip"
model = WhisperModel("small.en", device="cpu", compute_type="int8")


def norm(t):
    return re.sub(r"[^a-z0-9']", "", t.lower().replace(",000", "000"))


def audio(path, sr):
    out = os.path.join(TMP, os.path.basename(path) + f".{sr}.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vn", "-ac", "1", "-ar", str(sr), out], check=True)
    y, _ = sf.read(out)
    return y


def words(path):
    y = audio(path, 16000).astype(np.float32)
    segs = model.transcribe(y, word_timestamps=True, language="en", initial_prompt=a.hint)[0]
    return [(norm(w.word), w.start, w.end) for s in segs for w in s.words if norm(w.word)]


def spans(ws, phrases):
    st, idx = [], []
    for pi, ph in enumerate(phrases):
        for t in ph.split():
            if norm(t):
                st.append(norm(t)); idx.append(pi)
    sm = difflib.SequenceMatcher(None, st, [w[0] for w in ws], autojunk=False)
    mp = {}
    for x, y_, n in sm.get_matching_blocks():
        for k in range(n):
            mp[x + k] = y_ + k
    out = []
    for pi, ph in enumerate(phrases):
        ks = [k for k in range(len(st)) if idx[k] == pi and k in mp]
        if not ks:
            raise SystemExit(f"phrase not found, fix its text or the hint: {ph}")
        out.append((ws[mp[ks[0]]][1], ws[mp[ks[-1]]][2]))
    return out


SR = 44100
y = audio(a.voice, SR)
src = spans(words(a.voice), sum(PH, []))
hop = int(0.01 * SR)
r = np.array([np.sqrt(np.mean(y[i:i + 2 * hop] ** 2)) for i in range(0, len(y) - 2 * hop, hop)])


def quiet(t0, t1):
    i0 = int(t0 / 0.01); i1 = max(i0 + 1, int(t1 / 0.01))
    return (i0 + int(np.argmin(r[i0:i1]))) * 0.01 + 0.01


CUT = [max(0, src[0][0] - 0.15)] + [quiet(src[j][1] - 0.12, src[j + 1][0] + 0.2) for j in range(len(src) - 1)] \
    + [min(len(y) / SR, src[-1][1] + 0.25)]


def stretch(seg, tempo, tag):
    i, o = f"{TMP}/{tag}_i.wav", f"{TMP}/{tag}_o.wav"
    sf.write(i, seg, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af",
                    f"rubberband=tempo={tempo:.4f}:pitchq=quality:transients=smooth", "-ar", str(SR), o], check=True)
    z, _ = sf.read(o)
    return z if z.ndim == 1 else z.mean(1)


k = 0
for c, (clip, phr) in enumerate(zip(a.clips, PH), 1):
    tg = spans(words(clip), phr)
    sp = src[k:k + len(phr)]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip]))
    segs, cur = [], 0.0
    for j, (t, s) in enumerate(zip(tg, sp)):
        t0, t1 = max(t[0], cur), t[1]
        if t0 > cur + 1e-3:
            segs.append((cur, t0, 1.0, None))
        segs.append((t0, t1, math.sqrt((s[1] - s[0]) / (t1 - t0)), j)); cur = t1
    if dur > cur:
        segs.append((cur, dur, 1.0, None))
    parts, place, outt = [], [], 0.0
    for i, (x0, x1, f, j) in enumerate(segs):
        parts.append(f"[0:v]trim={x0:.3f}:{x1:.3f},setpts=(PTS-STARTPTS)*{f:.4f}[v{i}]")
        if j is not None:
            place.append((outt, (x1 - x0) * f, j))
        outt += (x1 - x0) * f
    fc = ";".join(parts) + ";" + "".join(f"[v{i}]" for i in range(len(segs))) + \
        f"concat=n={len(segs)}:v=1:a=0,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1[v]"
    vtmp = f"{TMP}/v{c}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", clip, "-filter_complex", fc, "-map", "[v]", "-an",
                    "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", vtmp], check=True)
    out = np.zeros(int((outt + 0.3) * SR))
    for o, D, j in place:
        s0, s1 = sp[j]; c0, c1 = CUT[k + j], CUT[k + j + 1]
        tempo = (s1 - s0) / D
        z = stretch(y[int(c0 * SR):int(c1 * SR)], tempo, f"{c}_{j}")
        fl = int(0.008 * SR); z[:fl] *= np.linspace(0, 1, fl); z[-fl:] *= np.linspace(1, 0, fl)
        st = int(max(0, o - (s0 - c0) / tempo) * SR); e = min(len(out), st + len(z)); out[st:e] += z[:e - st]
        print(f"clip {c} phrase {j + 1}: voice x{tempo:.2f}")
    sf.write(f"{TMP}/a{c}.wav", np.clip(out, -1, 1), SR)
    k += len(phr)
    dst = os.path.join(a.outdir, f"clip{c}.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vtmp, "-i", f"{TMP}/a{c}.wav", "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", dst], check=True)
    print("wrote", dst, round(outt, 2), "s")
