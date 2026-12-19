"""Render a 3 s gold particle burst (black background, for screen blending).

usage: particles.py out.mp4
1600 gold-to-white-hot sparks explode from just above centre, drag to a stop,
twinkle and fall slightly, with a bloom flash in the first 0.5 s. Rendered at
540x960 and scaled to 1080x1920 60 fps.
"""
import subprocess, sys
import numpy as np
from scipy.ndimage import gaussian_filter

W, H, FPS, DUR = 540, 960, 60, 3.0
rng = np.random.default_rng(7); N = 1600
cx, cy = W * 0.5, H * 0.47
ang = rng.uniform(0, 2 * np.pi, N); spd = rng.gamma(2.4, 150, N) + 60
vx, vy = np.cos(ang) * spd, np.sin(ang) * spd * 0.85 - 30
life = rng.uniform(1.6, 3.0, N); size = rng.choice([1, 2, 2, 3, 3, 4], N)
r0 = rng.uniform(0, 22, N); x0 = cx + np.cos(ang) * r0; y0 = cy + np.sin(ang) * r0
tint = rng.uniform(0, 1, N)
gold = np.array([1.0, 0.74, 0.30]); white = np.array([1.0, 0.95, 0.85])
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                        "-r", str(FPS), "-i", "-", "-vf", "scale=1080:1920:flags=bicubic,format=yuv420p",
                        "-c:v", "libx264", "-crf", "14", "-preset", "medium", sys.argv[1]], stdin=subprocess.PIPE)
yy, xx = np.mgrid[0:H, 0:W]; rr = np.hypot(xx - cx, yy - cy)
for f in range(int(DUR * FPS)):
    t = f / FPS; drag = np.exp(-0.9 * t); d = (1 - drag) / 0.9
    x = x0 + vx * d; y = y0 + vy * d + 18 * t * t
    a = np.clip(1 - t / life, 0, 1) ** 1.4 * (0.6 + 0.4 * np.sin(t * 25 + ang * 7) ** 2)
    acc = np.zeros((H, W, 3))
    for s in (1, 2, 3):
        m = (size == s) & (a > 0) & (x >= 0) & (x < W) & (y >= 0) & (y < H)
        col = (gold * (1 - tint[m, None]) + white * tint[m, None]) * a[m, None] * s
        np.add.at(acc, (y[m].astype(int), x[m].astype(int)), col)
    img = gaussian_filter(acc, (0.8, 0.8, 0)) * 3.5 + gaussian_filter(acc, (6, 6, 0)) * 9.0
    if t < 0.5:
        img += (np.exp(-(rr / (60 + 700 * t)) ** 2) * max(0, 1 - t / 0.5) ** 2 * 1.6)[..., None] * gold
    enc.stdin.write((np.clip(img, 0, 1) * 255).astype(np.uint8).tobytes())
enc.stdin.close(); enc.wait()
