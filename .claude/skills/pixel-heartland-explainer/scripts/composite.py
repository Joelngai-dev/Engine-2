#!/usr/bin/env python3
"""Build the final 9:16 video: pixel cards on top, presenter below, caption chips
on the seam, one full-frame card beat, then (optionally) the chiptune bed.

    python composite.py project.json [--music drive|chill|none]

Needs timing.json from timing.py beside project.json, the rendered cards in
<kit>/out/broll/<name>.mp4 and caption chips in <kit>/out/overlays/px-cap-NN.png
(or the png named in the caption entry).

Layout rules baked in:
  - presenter: crop iw x ih*0.87 from ih*0.02 (head to waist, hands in), scaled
    to 960 high, over a blurred, darkened copy that fills the sides
  - each card starts at its caption's first word; speed is raised up to 1.5x
    (2x for a full-frame card) to fit, then it holds its last frame
  - a card with "full": true also covers the whole 1080x1920 frame for its span
  - a caption entry can set "png" (a different chip file) and "dy" (shift down)
Music: chiptune.py at the voice length, mixed at the project volume, ducked
under the voice with sidechaincompress, video padded by the tail, -14 LUFS.
"""
import json, os, subprocess, sys

cfg_path = sys.argv[1]
music = sys.argv[sys.argv.index("--music") + 1] if "--music" in sys.argv else None
cfg = json.load(open(cfg_path))
root = os.path.dirname(os.path.abspath(cfg_path))
kit = os.path.join(root, cfg.get("kit", "."))
T = json.load(open(os.path.join(root, "timing.json")))
P = os.path.join(kit, cfg["presenter"])
OUT = os.path.join(kit, cfg["out"])
BR = os.path.join(kit, "out/broll/")
OV = os.path.join(kit, "out/overlays/")
DUR = round(T["dur"], 3)
caps = cfg["captions"]
cs = [T["cap"][str(k)] for k in range(1, len(caps) + 1)]
cs[0] = 0.0
ce = cs[1:] + [DUR]
cards = cfg["cards"]
L = [cs[c["at_caption"] - 1] for c in cards]
L[0] = 0.0
ends = L[1:] + [DUR]

args, fc = [], []


def inp(path):
    args.extend(["-i", path])
    return args.count("-i") - 1


ip = inp(P)
fc.append(f"[{ip}:v]fps=30,scale=1080:-2,split[pa][pb];"
          "[pa]scale=1080:960:force_original_aspect_ratio=increase,crop=1080:960,gblur=sigma=40,eq=brightness=-0.08:saturation=0.8[pbg];"
          "[pb]crop=iw:ih*0.87:0:ih*0.02,scale=-2:960[pfg];"
          f"[pbg][pfg]overlay=(W-w)/2:0,trim=0:{DUR},setpts=PTS-STARTPTS[pres]")
fulls = []
for i, c in enumerate(cards):
    D = ends[i] - L[i]
    full = c.get("full", False)
    sp = min(2.0 if full else 1.5, c["len"] / D) if D < c["len"] else 1.0
    n = inp(BR + c["name"] + ".mp4")
    chain = (f"[{n}:v]fps=30,setpts=PTS/{sp:.4f},tpad=stop_mode=clone:stop_duration=30,"
             f"trim=0:{D:.3f},setpts=PTS-STARTPTS,format=yuv420p")
    if full:
        fc.append(chain + f",split[fa{i}][fb{i}];[fa{i}]crop=1080:960:0:0[s{i}];[fb{i}]setpts=PTS+{L[i]:.3f}/TB[full{i}]")
        fulls.append(i)
    else:
        fc.append(chain + f"[s{i}]")
    print(f"{c['name']:22s} at {L[i]:6.2f}s for {D:5.2f}s  speed {sp:.2f}")
fc.append("".join(f"[s{i}]" for i in range(len(cards))) + f"concat=n={len(cards)}:v=1:a=0[top]")
fc.append(f"color=c=black:s=1080x1920:r=30:d={DUR}[cv];[cv][top]overlay=0:0[t1];[t1][pres]overlay=0:960[t2]")
last = "t2"
for i in fulls:
    fc.append(f"[{last}][full{i}]overlay=0:0:enable='between(t,{L[i]:.3f},{ends[i]:.3f})':eof_action=pass[u{i}]")
    last = f"u{i}"
for k, c in enumerate(caps, 1):
    n = inp(OV + c.get("png", f"px-cap-{k:02d}.png"))
    fc.append(f"[{last}][{n}:v]overlay=0:{c.get('dy', 0)}:enable='between(t,{cs[k-1]:.3f},{ce[k-1]-0.001:.3f})'[k{k}]")
    last = f"k{k}"
fc.append(f"[{last}]format=yuv420p[v]")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y"] + args + ["-filter_complex", ";".join(fc), "-map", "[v]", "-map", f"{ip}:a",
                "-t", str(DUR), "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-r", "30",
                "-c:a", "aac", "-b:a", "256k", OUT], check=True)
print("built", OUT)

m = cfg.get("music", {})
style = music or m.get("style")
if style and style != "none":
    here = os.path.dirname(os.path.abspath(__file__))
    wav = OUT.replace(".mp4", f"_{style}.wav")
    subprocess.run([sys.executable, os.path.join(here, "chiptune.py"), str(DUR), wav, style], check=True)
    tail = m.get("tail", 1.6)
    vol = m.get("volume", 0.75)
    out2 = OUT.replace(".mp4", f"_bgm_{style}.mp4")
    af = (f"[0:a]apad=pad_dur={tail},asplit[v1][v2];[1:a]volume={vol}[mu];"
          "[mu][v1]sidechaincompress=threshold=0.06:ratio=3:attack=20:release=400[duck];"
          "[v2][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1:LRA=11[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT, "-i", wav, "-filter_complex",
                    f"[0:v]tpad=stop_mode=clone:stop_duration={tail}[v];" + af,
                    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "256k", out2], check=True)
    print("with music", out2)
