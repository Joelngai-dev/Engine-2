"""Listens to a voice and says what is wrong with it. Everything runs on this machine.
  pip install speechmos librosa onnxruntime kaldi-native-fbank scipy numpy   (and ffmpeg)
  python3 ears.py VOICE [REAL_RECORDING]
VOICE is the voice alone, without music. REAL_RECORDING is a clean recording of the presenter: it is the score to reach, and shows if the voice still sounds like them.
Scores run from 1 to 5 (Microsoft DNSMOS, trained on people's ratings)."""
import os, sys, subprocess, urllib.request, numpy as np
from scipy.signal import butter, sosfilt
from speechmos import dnsmos
load = lambda f, sr: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
def score(f):
    a = load(f, 16000); r = dnsmos.run(a / max(1, np.abs(a).max()), 16000); return f"overall {r['ovrl_mos']:.2f}  speech {r['sig_mos']:.2f}  clean background {r['bak_mos']:.2f}  listener opinion {r['p808_mos']:.2f}"
def clicks(f, sr=48000):  # sudden jumps far above what is normal around them
    h = sosfilt(butter(4, 9000, "high", fs=sr, output="sos"), load(f, sr)); w = 48; p = np.array([np.abs(h[i:i + w]).max() for i in range(0, len(h) - w, w)]); o = []
    for i in range(25, len(p) - 25):
        m = max(.0015, np.percentile(np.r_[p[i - 20:i - 2], p[i + 3:i + 21]], 90))
        if p[i] > 6 * m and (not o or i - o[-1] > 30): o.append(i)
    return [round(i * w / sr, 2) for i in o]
MODEL = os.path.expanduser("~/.cache/ears-speaker.onnx"); URL = "https://huggingface.co/Wespeaker/wespeaker-voxceleb-resnet34-LM/resolve/main/voxceleb_resnet34_LM.onnx"
def person(f):
    import onnxruntime as ort, kaldi_native_fbank as k
    if not os.path.exists(MODEL): os.makedirs(os.path.dirname(MODEL), exist_ok=True); urllib.request.urlretrieve(URL, MODEL + ".part"); os.replace(MODEL + ".part", MODEL)
    c = k.FbankOptions(); c.frame_opts.dither = 0; c.frame_opts.window_type = "hamming"; c.mel_opts.num_bins = 80; b = k.OnlineFbank(c); b.accept_waveform(16000, (load(f, 16000) * 32768).tolist()); b.input_finished()
    x = np.stack([b.get_frame(i) for i in range(b.num_frames_ready)]); m = ort.InferenceSession(MODEL); e = m.run(None, {m.get_inputs()[0].name: (x - x.mean(0)).astype(np.float32)[None]})[0][0]; return e / np.linalg.norm(e)
if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    v, ref = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None; print("voice:         ", score(v))
    if ref: print("real recording:", score(ref)); print(f"same person:    {float(person(v) @ person(ref)):.2f}  (other people usually land under .3)")
    print("clicks at (s): ", clicks(v) or "none")
