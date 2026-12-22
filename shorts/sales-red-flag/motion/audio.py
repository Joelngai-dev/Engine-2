"""Voice + timing + music + effects.  python3 audio.py TAKES_DIR WORK_DIR
TAKES_DIR holds 01_1.wav, 02_1.wav, 02_2.wav ... (line_take). Writes timing.json here and mix.wav in WORK_DIR."""
import json, re, sys, glob, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, firwin2, fftconvolve
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from faster_whisper import WhisperModel
SR = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); takes, work = sys.argv[1:3]; os.makedirs(work, exist_ok=True)
L = json.load(open(HERE + "/../lines.json"))["lines"]
def load(f, sr=SR, af=None):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, *(["-af", af] if af else []), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
norm = lambda s: re.sub(r"[^a-z0-9%' ]", "", s.lower().replace("ten percent", "10%").replace("twenty percent", "20%").replace(" %", "%")).split()
M = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=3)
CF = work + "/heard.json"; CACHE = json.load(open(CF)) if os.path.exists(CF) else {}
def hear(f, af=None):
    key = f"{f}|{os.path.getsize(f)}|{hash_(f)}"
    if key not in CACHE: CACHE[key] = _hear(f, af); json.dump(CACHE, open(CF, "w"))
    return CACHE[key]
def hash_(f): import hashlib; return hashlib.md5(open(f, "rb").read()).hexdigest()
def _hear(f, af=None):
    segs, _ = M.transcribe(load(f, 16000, af), language="en", beam_size=3, word_timestamps=True)
    return [(w.word.strip(), w.start, w.end, w.probability) for s in segs for w in s.words]
def trim(a, th=.012):
    i = np.where(np.abs(a) > th * max(1e-6, np.abs(a).max()) * 3)[0]; a = a[max(0, i[0] - int(.02 * SR)):i[-1] + int(.07 * SR)].copy()
    n = int(.012 * SR); a[:n] *= np.linspace(0, 1, n); m = int(.05 * SR); a[-m:] *= np.linspace(1, 0, m); return a
def tight(a, keep=.09):  # cut every silence inside a line down to `keep` seconds
    w = int(.01 * SR); e = np.array([np.sqrt(np.mean(a[i:i + w] ** 2)) for i in range(0, len(a) - w, w)]); q = e < .06 * np.percentile(e, 95); o, i, last = [], 0, 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]: j += 1
        if (j - i) * .01 > keep + .03 and i and j < len(q): m = int(keep * SR / 2); o.append(a[last:i * w + m]); last = j * w - m
        i = max(j, i + 1)
    o.append(a[last:]); f = int(.006 * SR); r = o[0]
    for b in o[1:]: b = b.copy(); x = np.linspace(0, 1, f); b[:f] = b[:f] * x + r[-f:] * (1 - x); r = np.concatenate([r[:-f], b])
    return r
# STORY: how fast the voice talks
PACE = 4.65  # words a second, pauses taken out
# crystal clear voice: every line gets the same bright, clean tone. dB in each band against the loudest one
BANDS = [80, 150, 300, 600, 1200, 2500, 4500, 7000, 10000, 13000]; CLEAR = np.array([-7, 0, -2.5, -4.5, -7, -8.5, -13, -15.5, -23.])
def tone(a):
    n = 2048; w = np.hanning(n); F = np.array([np.abs(np.fft.rfft(a[i:i + n] * w)) ** 2 for i in range(0, len(a) - n, 512)]); f = np.fft.rfftfreq(n, 1 / SR); e = F.sum(1); F = F[e > .02 * np.percentile(e, 95)].mean(0)
    s = 10 * np.log10([F[(f >= x) & (f < y)].sum() + 1e-12 for x, y in zip(BANDS, BANDS[1:])]); return s - s.max()
def dull(a): s = tone(a); return max(0, float(np.mean((CLEAR - s)[4:8])) - 4)  # how many dB of brightness a take lacks beyond what EQ can fix cleanly
def ff(a, af, name):
    p = f"{work}/{name}.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_f32le", p], input=a.astype(np.float32).tobytes(), check=True); return load(p, af=af)
def ride(a, amt=.85, sig=.07):  # evens out the words like a hand on a fader; pauses and breaths are never turned up, which is what a compressor did
    w = int(.01 * SR); m = len(a) // w; e = np.sqrt(np.array([np.mean(a[i * w:i * w + w] ** 2) for i in range(m)]) + 1e-12); ref = np.percentile(e, 90); on = (e > .18 * ref).astype(float); s = sig / .01
    n = gaussian_filter1d(on * 20 * np.log10(e / ref + 1e-9), s); d = gaussian_filter1d(on, s); lv = np.where(d > .02, n / np.maximum(d, .02), 0); g = np.clip((-4 - lv) * amt, -6, 6); sp = gaussian_filter1d(on, 2); g = g * sp + np.minimum(g, 0) * (1 - sp)
    return (a * 10 ** (np.interp(np.arange(len(a)), np.arange(m) * w + w / 2, g) / 20)).astype(np.float32)
def clear(a):
    a = ff(np.pad(a, (2400, 2400)), "highpass=f=75", "cl1")  # rumble out; the voice has no hiss, and a hiss filter only dulled it
    g = np.clip(CLEAR - tone(a), -7, 9); g -= g[1:4].mean(); g = np.clip(g, -8, 9); c = np.sqrt(np.array(BANDS[:-1]) * np.array(BANDS[1:]))
    x = np.concatenate([[0, 60], c, [15000, SR / 2]]); y = 10 ** (np.concatenate([[-20, g[0]], g, [0, -6]]) / 20); h = firwin2(2047, x, y, fs=SR); a = fftconvolve(a, h)[1023:1023 + len(a)].astype(np.float32)
    a /= np.percentile(np.abs(a), 99.5) * 2
    a = ff(ride(a), "alimiter=limit=.9:level=0:attack=2:release=40", "cl2")
    return a[2400:-2400]
def pitch(a):  # middle pitch in Hz
    a = a[::3]; o = []
    for i in range(0, len(a) - 800, 320):
        x = a[i:i + 800]
        if np.sqrt(np.mean(x ** 2)) < .3 * np.sqrt(np.mean(a ** 2)): continue
        c = np.correlate(x, x, "full")[799:]; k = np.argmax(c[45:230]) + 45
        if c[k] > .5 * c[0]: o.append(16000 / k)
    return float(np.median(o)) if o else 135.
# STORY: the middle pitch of the real voice in Hz (pitch() above measures it from a recording)
HOME = 135  # the presenter's usual pitch; takes far from it sound like someone else
voice = np.zeros(SR * 80, np.float32); words, slots, t, out = {}, {}, .12, []
for k, l in enumerate(L):
    best = None; n = len(l["say"].split())
    for f in sorted(glob.glob(f"{takes}/{l['id']:02d}_*.wav")):
        w = hear(f)
        if norm(" ".join(x[0] for x in w)) != norm(l["say"]): print("  skipped, words differ:", f, " ".join(x[0] for x in w)); continue
        a = tight(trim(load(f))); r = n / (len(a) / SR); h = pitch(a); q = PACE / r; p = [x[3] for x in w]; s = abs(np.log(q)) + 3 * max(0, np.log(q / 1.12)) + .05 * dull(a) + 1.2 * (1 - np.mean(p)) + .4 * (1 - min(p)) + (0 if l['who'] != 'you' else 2 * abs(np.log(h / HOME)))
        if best is None or s < best[0]: best = (s, f, r, h)
    assert best, f"no usable take for line {l['id']}"
    _, f, r, h = best; q = float(np.clip(PACE / r, .92, 1.15)); q *= 1.009; af = f"atempo={q:.3f}" + (f",rubberband=formant=preserved:pitch={(150 / h) ** .7:.3f}" if h > 150 and l["who"] == "you" else "")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", work + "/tight.wav"], input=tight(trim(load(f))).tobytes(), check=True); a = trim(clear(load(work + "/tight.wav", af=af))); a *= .11 / np.sqrt(np.mean(a[np.abs(a) > .02 * np.abs(a).max()] ** 2)); p = f"{work}/l{l['id']:02d}.f32"; a.tofile(p)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", p, p[:-3] + "wav"], check=True)
    H = []
    for w, s, e, _p in hear(p[:-3] + "wav"):
        if re.match(r"^\W*\d+%", w): H += [("x", s, (s + e) / 2), ("x", (s + e) / 2, e)]
        else: H.append((w, s, e))
    say = l["say"].split(); assert len(H) == len(say), (l["id"], H)
    words[l["id"]] = [{"w": w, "s": round(t + h[1], 3), "e": round(t + h[2], 3)} for w, h in zip(say, H)]
    i = int(t * SR); voice[i:i + len(a)] += a; e = t + len(a) / SR; slots[l["id"]] = [round(t, 3), round(e, 3)]
    print(l["id"], os.path.basename(f), f"{r:.1f} w/s x{q:.2f} {h:.0f}Hz", slots[l["id"]]); nx = L[k + 1] if k + 1 < len(L) else None
    t = e + (0 if not nx else .2 if nx["beat"] != l["beat"] else .04 if l["say"][-1] == "," else .11)
END = round(np.ceil((t + .5) * 30) / 30, 3); N = int(END * SR); voice = voice[:N]
json.dump({"end": END, "lines": [{**{k: l[k] for k in ("id", "beat", "say", "caps")}, "slot": slots[l["id"]]} for l in L], "words": words}, open(HERE + "/timing.json", "w"), indent=1)

# ---------- effects and music, all made here
rng = np.random.default_rng(4); fx, mu = np.zeros((N + SR * 3)), np.zeros((N + SR * 3)); tt = lambda d: np.arange(int(d * SR)) / SR
bp = lambda x, a, b: sosfilt(butter(2, [a, b], "band", fs=SR, output="sos"), x); hp = lambda x, a: sosfilt(butter(2, a, "high", fs=SR, output="sos"), x); lp = lambda x, a: sosfilt(butter(2, a, "low", fs=SR, output="sos"), x)
def at(b, t, x, g=1.):
    i = int(max(0, t) * SR); x = x[:max(0, len(b) - i)]; b[i:i + len(x)] += x * g
lr = np.zeros(N + SR * 3)  # what makes effects come from the left (+) or the right (-)
def pan(t, x, g, p):  # p from -1 left to 1 right, or a pair to travel between
    at(fx, t, x, g); at(lr, t, x * -(np.linspace(*p, len(x)) if isinstance(p, tuple) else p), g * .85)
def whoosh(d=.42): x = tt(d); n = rng.standard_normal(len(x)); m = np.sin(np.pi * x / d) ** 2; return (bp(n, 300, 1400) * (1 - x / d) + bp(n, 1400, 6000) * x / d) * m * .5
def pop(f=620): x = tt(.1); return np.sin(2 * np.pi * (f * x + 900 * x ** 2 * 3)) * np.exp(-x * 42)
def thud(): x = tt(.4); return np.sin(2 * np.pi * (48 * x + 9 * (1 - np.exp(-x * 26)))) * np.exp(-x * 11) + .25 * lp(rng.standard_normal(len(x)), 900) * np.exp(-x * 45)
def shine(): x = tt(.9); return sum(np.sin(2 * np.pi * f * x) * np.exp(-x * (5 + i)) * (x > i * .035) for i, f in enumerate((1318, 1760, 2093, 2637))) * .22
def buzz(): x = tt(.2); return np.sign(np.sin(2 * np.pi * 120 * x)) * ((x < .05) | ((x > .1) & (x < .17))) * .10
def snip(): x = tt(.16); return hp(rng.standard_normal(len(x)), 3500) * (np.exp(-x * 60) + .8 * np.exp(-np.abs(x - .07) * 90)) * .5
def glass(): x = tt(.8); y = hp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 12) * .5; return y + sum(np.sin(2 * np.pi * f * x) * np.exp(-np.maximum(0, x - d) * 14) * (x > d) for f, d in zip(rng.uniform(2200, 6500, 14), rng.uniform(0, .3, 14))) * .12
def cash(): x = tt(.5); return sum(np.sin(2 * np.pi * f * x) * np.exp(-x * 9) for f in (1568, 2349, 3136)) * .2
T = lambda i, w, n=0: [x["s"] for x in words[i] if re.sub(r"[^a-z']", "", x["w"].lower()) == w][n]; S = lambda i: slots[i][0]
def tick(f=2600): x = tt(.05); return np.sin(2 * np.pi * f * x) * np.exp(-x * 130) * .5
def clack(): x = tt(.12); return (np.sin(2 * np.pi * 190 * x) * np.exp(-x * 45) + .5 * hp(rng.standard_normal(len(x)), 2500) * np.exp(-x * 110)) * .7
TR = json.load(open(HERE + "/transitions.json")); D = TR["seconds"]
# STORY: from here to the music, every sound sits on a word of this script. T(line, "word") is when it is said
first = {"too-high": 2, "discount": 3, "never-real": 4, "discount-chat": 5, "hands-off": 7, "compared-to-what": 8, "calm-question": 9, "three-rules": 10, "iceberg": 11, "not-sure": 13, "cut-the-price": 14, "closed-the-deal": 15, "what-scared-them": 16, "two-flags": 17, "which-one": 18}
seen = set()
for name, kind in TR["into"].items():
    D = TR["repeat_seconds"] if kind in seen else TR["seconds"]; seen.add(kind)
    i = first[name]; t0 = S(i) - 2 / 30; cut = t0 - TR["lead"] * D / TR["seconds"]  # same clock as main.js
    if kind == "blur": pan(cut + .5 * D - .2, whoosh(.4), .8, (1, -1))
    else: pan(cut + TR["swap"] * D - .12, whoosh(.4), .5, (-.7, .7) if len(seen) % 2 else (.7, -.7))  # the new subject steps in front
    if kind != "blur":
        for n, q in enumerate(TR["lands"][kind]): pan(cut + q * D, pop(430 + 90 * n) if kind in ("pip", "cutout") else tick(1900 + 140 * n), .42, (n / 2.5 - 1) if kind == "blinds" else .75 * (-1) ** n)
        at(fx, cut + .95 * D, clack(), .45)
at(fx, T(1, "red"), thud(), .8); at(fx, T(1, "red"), shine(), .6); at(fx, END - .5, whoosh(.45), .7)
for t0 in (T(1, "red"), T(1, "nobody"), T(2, "too"), T(3, "discount"), T(4, "never"), T(5, "ten"), T(6, "twenty"), T(7, "leave"), T(8, "compared"), T(9, "calm"), T(10, "one"), T(12, "don't"), T(13, "often"), T(14, "easy"), T(16, "find"), T(17, "red"), T(17, "green"), T(18, "cutting"), T(19, "cutting")): at(fx, t0 - .04, buzz(), .8)
for t0 in (T(1, "nobody"), T(3, "discount"), T(5, "ten"), T(6, "twenty"), T(7, "price"), T(15, "closed")): at(fx, t0, thud(), .9)
for t0 in (T(2, "too"), T(5, "too"), T(5, "okay"), T(6, "still"), T(6, "okay"), T(10, "one"), T(10, "no"), T(10, "no", 1), S(11) + .15, T(12, "real"), T(13, "i'm"), T(8, "what"), T(18, "keep"), T(19, "keeping")): at(fx, t0, pop(), .45)
for t0 in (T(9, "calm"), T(17, "green"), T(8, "what")): at(fx, t0, shine(), .5)
for t0 in (T(14, "cut"), T(18, "cutting") + .1, T(19, "cutting") + .1): at(fx, t0, snip(), .7)
at(fx, T(4, "never"), glass(), .9); at(fx, T(4, "never"), thud(), .8); at(fx, T(15, "closed"), cash(), .7)
for t0 in (T(1, "nobody"), T(2, "too"), T(5, "ten"), T(6, "twenty"), T(12, "don't"), T(13, "i'm"), T(14, "cut"), T(15, "closed"), T(17, "green"), T(19, "cutting")):  # quick windows behind the subject
    for n in range(4): pan(t0 + n * .0675, tick(1500 + 260 * n), .55, n / 1.5 - 1)
    at(fx, t0 - .05, whoosh(.24), .5)
for t0 in (T(2, "too"), T(10, "one"), T(10, "no"), T(10, "no", 1), T(12, "real"), T(14, "cut"), T(16, "scared"), T(17, "red"), T(17, "green"), T(19, "cutting")): at(fx, t0, thud(), .7)
# the sound of a few places, very low: wind over the ice and through the trees, a crowd when the deal closes
def air(d, a, b, w): x = tt(d); return bp(rng.standard_normal(len(x)), a, b) * (.6 + .4 * np.sin(2 * np.pi * w * x)) * np.minimum(1, np.minimum(x / .25, (d - x) / .25))
at(fx, S(11) - .2, air(S(13) - S(11), 250, 800, .9), .22); at(fx, S(16) - .2, air(S(17) - S(16), 200, 650, 1.3), .2)
at(fx, T(15, "closed"), sum(air(S(16) - T(15, "closed") + .1, f, f * 1.7, 3 + i * 2.3) for i, f in enumerate((500, 900, 1500))), .22)
for w in ("tells", "you", "that", "your", "price"): at(fx, T(2, w), pop(480 + 90 * ("tells", "you", "that", "your", "price").index(w)), .4)  # the price climbs
for n, w in enumerate(("told", "them", "your", "first", "price", "was")): at(fx, T(4, w), tick(700 + 120 * n), .5); at(fx, T(4, w), thud(), .22 + .05 * n)
# STORY: the shape of the music
def level(t):  # drums, bass, melody, brightness: the music follows the story
    if t < S(9) - .1: return 1, 1, 1, 1
    if t < S(10) - .06: return 0, 0, .7, .5      # the calm question: everything drops away
    if t < S(11) - .06: return 1, 1, 1, 1.2      # three rules: back in, brighter
    if t < S(13) - .06: return .35, .8, .5, .45  # iceberg: under water
    if t < S(17) - .06: return 1, 1, 1, 1
    if t < S(18) - .06: return .5, 1, 1, 1
    return 1, 1, 1.2, 1.3
def riser(d=.9): x = tt(d); return bp(rng.standard_normal(len(x)), 900, 7000) * (x / d) ** 3 * .35 + np.sin(2 * np.pi * (220 * x + 330 * x ** 2 / d)) * (x / d) ** 3 * .12
# STORY: lines that get a rising sound before them
for i in (2, 10, 18): at(fx, S(i) - .96, riser(), .8)
wide = np.zeros(N + SR * 3)  # added left, taken away right: wide on headphones, unchanged on a phone speaker
drop, b = S(2) - .06, 60 / 124; last = words[19][-1]["s"]; ch = [(45, 48, 52), (41, 45, 48), (48, 52, 55), (43, 47, 50)]; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
saw = lambda f, x: 2 * ((f * x) % 1) - 1
for bar in range(-2, 40):
    T0 = drop + bar * 4 * b
    if T0 > last: break
    c = ch[bar % 4]; x = tt(4 * b); pad = sum(saw(hz(m + 12) * d, x) for m in c for d in (.997, 1.003)) * np.minimum(1, np.minimum(x * 4, (4 * b - x) * 4)); lv = level(max(0, T0) + b); pad = lp(pad, 700 * lv[3]) * .05; side = lp(sum(saw(hz(m + 12) * 1.006, x) - saw(hz(m + 12) * .994, x) for m in c) * np.minimum(1, np.minimum(x * 4, (4 * b - x) * 4)), 1200 * lv[3]) * .03
    if T0 >= 0: at(wide, T0, side)
    if T0 >= 0: at(mu, T0, pad)
    elif T0 > -4 * b: at(mu, 0, pad[int(-T0 * SR):])
    if bar < 0: continue
    for q in range(16):
        u = T0 + q * b / 4
        if u >= last: break
        dr, ba, me, br = level(u)
        if q % 4 == 0: y = tt(.25); at(mu, u, np.sin(2 * np.pi * (46 * y + 6 * (1 - np.exp(-y * 38)))) * np.exp(-y * 14), .8 * dr)
        if q in (4, 12): y = tt(.16); at(mu, u, bp(rng.standard_normal(len(y)), 900, 5000) * np.exp(-y * 26), .5 * dr)
        if q % 2 == 0: y = tt(.05); at(mu, u, hp(rng.standard_normal(len(y)), 7500) * np.exp(-y * 80), (.22 if q % 4 else .12) * dr)
        if q in (0, 3, 6, 8, 11, 14): y = tt(b / 4 * 1.4); at(mu, u, lp(saw(hz(c[0] - 12), y), 420) * np.exp(-y * 5), .6 * ba)
        if q % 2 == 1 or q == 0: y = tt(.3); m = c[(q // 2) % 3] + 24; at(mu, u, (np.sin(2 * np.pi * hz(m) * y) + .3 * np.sin(4 * np.pi * hz(m) * y)) * np.exp(-y * 13), .14 * me)
i = int(last * SR); mu[i:] = 0; wide[i:] = 0; y = tt(1.6); at(mu, last, sum(np.sin(2 * np.pi * hz(m) * y) for m in (33, 45, 57, 60, 64)) * np.exp(-y * 3.2), .35); at(mu, last, thud(), .8)
ph = ((np.arange(len(mu)) / SR - drop) % b); pump = np.where(np.arange(len(mu)) / SR < drop, 1, 1 - .45 * np.exp(-ph * 9)); mu *= pump; wide *= pump  # music breathes with the kick
def hush(t, d=.2):  # a blink of silence right before a big word, so it hits harder
    i, j, r = int((t - d) * SR), int((t - .01) * SR), int(.012 * SR); h = np.ones(len(mu)); h[i:j] = .04; h[i - r:i] = np.linspace(1, .04, r); h[j:j + r] = np.linspace(.04, 1, r); mu[:] *= h; wide[:] *= h
# STORY: words with a blink of silence before them
for t0 in (T(1, "nobody"), T(4, "never"), T(12, "real"), T(14, "cut"), T(19, "or")): hush(t0)
fx, mu = fx[:N], mu[:N]; f = int(.12 * SR); mu[-f:] *= np.linspace(1, 0, f); fx[-f:] *= np.linspace(1, 0, f); rms = lambda x: np.sqrt(np.mean(x ** 2))
v = voice; env = np.convolve(np.abs(v), np.ones(4800) / 4800, "same"); on = np.clip(env / .035, 0, 1); on = maximum_filter1d(on, 4801, origin=-2400); on = np.convolve(on, np.ones(960) / 960, "same");  # music and effects step back a moment before each word
duck = 1 - .58 * on
g = rms(v) / rms(mu) * 10 ** (-16.5 / 20); fd = 1 - .78 * on; mu = mu - .6 * on * bp(mu, 900, 4500); fx = fx - .45 * on * bp(fx, 900, 5000); lr = lr[:N] - .45 * on * bp(lr[:N], 900, 5000);  # music and effects leave the band where words live
mix = v + mu * g * duck + fx * fd * .12; wide = wide[:N] * g * duck + lr * fd * .5; mix = np.tanh(mix * 1.0)
k = .8 / np.abs(mix).max(); (mix * k).astype(np.float32).tofile(work + "/mix.f32"); v.astype(np.float32).tofile(work + "/voice.f32")
(np.stack([mix + wide, mix - wide], 1) * k).astype(np.float32).tofile(work + "/stereo.f32"); src = ["-f", "f32le", "-ar", "48000", "-ac", "2", "-i", work + "/stereo.f32"]
c = "highpass=f=60,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120"
j = subprocess.run(["ffmpeg", "-hide_banner", *src, "-af", c + ",loudnorm=I=-13.5:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; m = json.loads(j[j.rindex("{"):])
subprocess.run(["ffmpeg", "-v", "error", "-y", *src, "-af", f"{c},volume={-13.5 - float(m['input_i']):.2f}dB,alimiter=limit=0.8:level=0:attack=3:release=60", "-ar", "48000", work + "/mix.wav"], check=True)
print("length", END, "s; words", sum(map(len, words.values())))
