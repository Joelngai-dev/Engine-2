#!/usr/bin/env python3
"""Original procedural chiptune bed for the pixel explainer (no samples, no licences).

    python chiptune.py DUR OUT.wav [drive|chill]

DUR is the voice length in seconds. It loops Am-F-C-G at 120 BPM (pulse
arpeggio, triangle bass, kick/snare/hat, echo) and lands a C-major chord on the
first beat at or after DUR - 0.3 s, then rings 1.7 s; pad the video with tpad to
the printed length so the chord is heard. "drive" = 16th-note arpeggio,
kick on every beat; "chill" = 8th-note arpeggio, half-time kick, swung hats.
Needs numpy and soundfile.
"""
import sys
import numpy as np
import soundfile as sf

SR = 44100
BPM = 120
B = 60 / BPM
DUR = float(sys.argv[1])
OUT = sys.argv[2]
STYLE = sys.argv[3] if len(sys.argv) > 3 else "drive"
N = int((DUR + 4) * SR)
mix = np.zeros(N)
rng = np.random.default_rng(3)


def f(m):
    return 440 * 2 ** ((m - 69) / 12)


def env(n, a=0.003, d=0.08, s=0.5, r=0.05):
    t = np.arange(n) / SR
    hold = n / SR
    e = np.minimum(1, t / a)
    e *= np.where(t < a, 1, s + (1 - s) * np.exp(-(t - a) / d))
    e *= np.where(t > hold - r, np.clip((hold - t) / r, 0, 1), 1)
    return e


def pulse(freq, n, duty=0.25):
    t = np.arange(n) / SR
    x = np.where((t * freq) % 1 < duty, 1.0, -1.0)
    return np.convolve(x, np.ones(4) / 4, "same")


def tri(freq, n):
    t = np.arange(n) / SR
    return 4 * np.abs((t * freq) % 1 - 0.5) - 1


T_END = np.ceil((DUR - 0.3) / B) * B  # first beat at or after the last word


def add(x, t, g=1.0, tail=False):
    if t >= T_END and not tail:
        return
    i = int(t * SR)
    j = min(N, i + len(x))
    mix[i:j] += g * x[: j - i]


def kick():
    n = int(0.25 * SR); t = np.arange(n) / SR
    fr = 50 + 120 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 12)


def hat():
    n = int(0.04 * SR)
    x = np.diff(rng.uniform(-1, 1, n), prepend=0)
    return x * np.exp(-np.arange(n) / SR * 90)


def snare():
    n = int(0.18 * SR); t = np.arange(n) / SR
    return (rng.uniform(-1, 1, n) * 0.8 + np.sin(2 * np.pi * 190 * t) * 0.5) * np.exp(-t * 22)


CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G
BASS = [45, 41, 48, 43]
for b in range(int(T_END / (4 * B)) + 1):
    t0 = b * 4 * B
    ch = CH[b % 4]
    intro = b < 1
    pat = [0, 1, 2, 1, 2, 0, 1, 2] if STYLE == "drive" else [0, 2, 1, 2]
    step = B / 4 if STYLE == "drive" else B / 2
    for s in range(int(4 * B / step)):
        m_ = ch[pat[s % len(pat)]] + 12 + (12 if (s % 8 == 7 and STYLE == "drive") else 0)
        n = int(step * 0.9 * SR)
        add(pulse(f(m_), n, 0.25 if STYLE == "drive" else 0.5) * env(n, d=0.06, s=0.3, r=0.02),
            t0 + s * step, 0.0 if intro else 0.07)
    for s in range(8):
        m_ = BASS[b % 4] + (12 if s % 2 else 0)
        n = int(B / 2 * 0.85 * SR)
        add(tri(f(m_), n) * env(n, d=0.1, s=0.6, r=0.02), t0 + s * B / 2, 0.20)
    for s in range(4):
        add(kick(), t0 + s * B, 0.55 if (s % 2 == 0 or STYLE == "drive") else 0.0)
        if s % 2 == 1 and not intro:
            add(snare(), t0 + s * B, 0.28)
        for h in range(2):
            add(hat(), t0 + s * B + h * B / 2 + (B / 4 if STYLE == "chill" else 0), 0.10)

n = int(1.6 * SR)  # resolve on C major
for m_ in [48, 60, 64, 67, 72]:
    add(pulse(f(m_), n, 0.5) * env(n, d=0.5, s=0.15, r=0.4), T_END, 0.05, True)
add(tri(f(36), n) * env(n, d=0.6, s=0.2, r=0.4), T_END, 0.22, True)
add(kick(), T_END, 0.6, True)

d = int(B * 0.75 * SR)
y = mix.copy()
y[d:] += 0.25 * mix[:-d]
y = y[: int((T_END + 1.7) * SR)]
fo = int(0.5 * SR)
y[-fo:] *= np.linspace(1, 0, fo)
y = y / np.max(np.abs(y)) * 0.8
sf.write(OUT, y, SR)
print(OUT, round(len(y) / SR, 2), "s")
