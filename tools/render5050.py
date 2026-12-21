"""Render the full 50-50 video.  python3 render5050.py out.mp4 [workers]"""
import sys, os, subprocess, json, math
import numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

S = '/tmp/claude-0/s/011677210472/scratchpad'
STICK = f'{S}/top/stick.mp4'
TH = '/home/user/Engine-2/previews/talking_head_full.mp4'
TH30 = f'{S}/sb/th30.mp4'
WORDS = f'{S}/top/words.json'
FPS = 30
DUR = 36.0
N = int(DUR * FPS)
W, H = 1080, 1920


def frames(path, t0, n, w, h):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{t0:.4f}', '-i', path, '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         stdout=subprocess.PIPE)
    sz = w * h * 3
    for _ in range(n):
        b = p.stdout.read(sz)
        if len(b) < sz:
            break
        yield b
    p.stdout.close(); p.wait()


def seg(args):
    i0, i1, out = args
    from PIL import Image
    import comp5050 as comp
    chunks = comp.load_words(WORDS)
    enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    n = i1 - i0
    eg = frames(STICK, i0 / FPS, n, 1080, 1920); tg = frames(TH30, i0 / FPS, n, 720, 1254)
    last_e = last_t = None
    for k in range(n):
        t = (i0 + k) / FPS
        e = next(eg, None); th = next(tg, None)
        e = e if e is not None else last_e; th = th if th is not None else last_t
        last_e, last_t = e, th
        img = comp.compose(t, Image.frombytes('RGB', (1080, 1920), e), Image.frombytes('RGB', (720, 1254), th), chunks)
        enc.stdin.write(img.tobytes())
    enc.stdin.close(); enc.wait()
    return out


# ---------------- audio ----------------
SR = 48000


def load(path, mono=False):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def sfx_events():
    import assets5050 as A
    import comp5050 as comp
    ev = []
    cuts = sorted(set([a for a, b, k in A.CARDS] + [a for a, b in comp.FULL] + [comp.CTA_AT]))
    for c in cuts:
        if c > 0.05:
            ev.append(('1491', c - 0.12, 0.30))           # whoosh into every new visual
    for a, b, sm, big in comp.HEADLINES:
        ev.append(('1457', a + 0.08, 0.10))                # neon flicker on headline
    ev += [('2925', 0.90, 0.45), ('2925', 2.24, 0.45), ('2925', 3.10, 0.45),       # red X marks
           ('2356', 8.40, 0.40), ('2356', 9.20, 0.40), ('2356', 9.90, 0.40),       # brain nodes
           ('2364', 12.10, 0.30), ('2364', 12.80, 0.30), ('1017', 14.63, 0.55),    # paste / bubble / done
           ('1017', 16.67, 0.55), ('1017', 17.29, 0.55), ('1017', 18.25, 0.55),    # breakdown ticks
           ('2356', 21.86, 0.40), ('2925', 22.14, 0.35), ('2925', 23.40, 0.30),    # clone / stickers
           ('1033', 24.45, 0.35), ('2925', 24.60, 0.35), ('2925', 25.70, 0.30),    # NO MIC / hands sticker
           ('2568', 27.38, 0.5), ('2568', 27.94, 0.5), ('1017', 29.32, 0.55),      # pipeline
           ('2364', 29.66, 0.30), ('2356', 31.45, 0.40), ('2925', 32.30, 0.40),    # payoff
           ('1457', 34.36, 0.25), ('1033', 34.38, 0.45)]                           # BRAIN sign
    return ev


def mix(out_audio, music=f'{S}/music/mus_130.mp3', music_in=4.0):
    n = int(DUR * SR)
    voice = load(TH)[:n]
    voice = np.pad(voice, ((0, n - len(voice)), (0, 0)))
    fx = np.zeros((n, 2), np.float32)
    cache = {}
    for sid, t, vol in sfx_events():
        if sid not in cache:
            cache[sid] = load(f'{S}/sfx/s_{sid}.mp3')
        s = cache[sid] * vol; o = int(t * SR)
        if 0 <= o < n:
            m = min(len(s), n - o); fx[o:o + m] += s[:m]
    mu = load(music)[int(music_in * SR):int(music_in * SR) + n]
    mu = np.pad(mu, ((0, n - len(mu)), (0, 0)))
    # duck under the voice: envelope of the voice, smoothed
    env = np.abs(voice).mean(1)
    k = int(0.15 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
    duck = 1.0 - 0.55 * np.clip(env / (np.percentile(env, 90) + 1e-6), 0, 1)
    gain = 10 ** (-17 / 20)
    fade = np.ones(n); fo = int(0.8 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.3 * SR); fade[:fi] = np.linspace(0, 1, fi)
    mu = mu * (gain * duck * fade)[:, None]
    y = voice + fx + mu
    tmp = out_audio + '.wav'
    import wave
    yi = (np.clip(y, -1, 1) * 32767).astype(np.int16)
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(yi.tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', out_audio], check=True)
    os.remove(tmp)


if __name__ == '__main__':
    out = sys.argv[1]; workers = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    if not os.path.exists(TH30):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', TH, '-vf', 'fps=30', '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', TH30], check=True)
    step = math.ceil(N / workers)
    jobs = [(i, min(N, i + step), f'{out}.part{j}.mp4') for j, i in enumerate(range(0, N, step))]
    with Pool(workers) as p:
        parts = p.map(seg, jobs)
    with open(out + '.list', 'w') as f:
        f.writelines(f"file '{x}'\n" for x in parts)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', out + '.list', '-c', 'copy', out + '.v.mp4'], check=True)
    mix(out + '.a.m4a')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', out + '.v.mp4', '-i', out + '.a.m4a', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest',
                    '-movflags', '+faststart', out], check=True)
    for x in parts + [out + '.list', out + '.v.mp4', out + '.a.m4a']:
        os.remove(x)
    print('done', out)
