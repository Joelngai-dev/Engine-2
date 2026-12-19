"""Cut, grade and assemble the shots into base.mp4 (60 fps, exact length).

usage: build_base.py project.json
Per shot: crop (removes the AI watermark / forces 9:16), retime to fill its slot,
motion-interpolate to 60 fps, upscale to 1080x1920, then the shot's own move
(zoom [z0, z1, cx, cy] over the shot) and any extra filter, then the house grade
(contrast 1.07, saturation 1.08, cool shadows / warm highlights, vignette).
A shot with "freeze": s holds its last frame s seconds (the time-stop beat).
Shots are padded and trimmed to their exact length (minterpolate drops a few
frames), concatenated, gold particle bursts are screen-blended on top, and white
flashes are added on the impact beats.
"""
import os, sys
from common import load, P, ff, dur

c = load(sys.argv[1])
CROP = c.get("crop") or "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)'"
MI = "minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1"
GRADE = c.get("grade", "eq=contrast=1.07:saturation=1.08,colorbalance=rs=-0.03:bs=0.05:rh=0.05:bh=-0.04,vignette=angle=PI/5")


def zoom(z0, z1, cx, cy, d):
    return (f"scale=w='trunc(1080*({z0}+({z1}-{z0})*min(t/{d},1))/2)*2':h=-2:eval=frame:flags=bicubic,"
            f"crop=1080:1920:'(iw-1080)*{cx}':'(ih-1920)*{cy}'")


shots = c["shots"]; segs = []
for n, s in enumerate(shots, 1):
    out = P(c, "shots", f"s{n}.mp4"); segs.append(out)
    if os.path.exists(out) and not os.environ.get("CGA_FORCE"):
        print(f"s{n}: kept existing"); continue
    freeze = s.get("freeze", 0)
    speed = (s["len"] - freeze) / s["dur"]
    extra = [f"tpad=stop_mode=clone:stop_duration={freeze}" if freeze else "",
             zoom(*s["zoom"], s["len"]) if s.get("zoom") else "", s.get("vf", "")]
    vf = ",".join(x for x in [f"setpts={speed:.4f}*(PTS-STARTPTS)", CROP, MI, "scale=1080:1920:flags=lanczos",
                              *extra, GRADE, "format=yuv420p"] if x)
    ff("-ss", str(s["ss"]), "-t", str(s["dur"]), "-i", c["clips"][s["src"]], "-an", "-vf", vf,
       "-r", "60", "-c:v", "libx264", "-crf", "14", "-preset", "medium", out)
    print(f"s{n}: {dur(out):.2f}s (target {s['len']})")

# particle bursts
bursts = c.get("particles", [])
if bursts:
    pm = P(c, "particles.mp4")
    if not os.path.exists(pm):
        import subprocess
        subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "particles.py"), pm], check=True)
D = c["duration"]
args, fc = [], ""
for i, (out, s) in enumerate(zip(segs, shots)):
    args += ["-i", out]
    fc += f"[{i}:v]setsar=1,tpad=stop_mode=clone:stop_duration=0.3,trim=duration={s['len']},setpts=PTS-STARTPTS[v{i}];"
fc += "".join(f"[v{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=1:a=0,format=gbrp[base];"
last = "base"
for j, b in enumerate(bursts):
    k = len(segs) + j; g = b.get("gain", 1.0)
    args += ["-i", pm]
    fc += (f"[{k}:v]setsar=1,trim=duration={b.get('len', 3)},setpts=PTS-STARTPTS,"
           f"colorchannelmixer=rr={g}:gg={g}:bb={g},tpad=start_duration={b['t']}:start_mode=add:color=black,"
           f"tpad=stop_duration={D}:stop_mode=add:color=black,trim=duration={D},format=gbrp[p{j}];"
           f"[{last}][p{j}]blend=all_mode=screen[m{j}];")
    last = f"m{j}"
flash = "+".join(f"{a}*exp(-(t-{t})*{k})*gte(t,{t})" for t, a, k in c.get("flash", [])) or "0"
fc += f"[{last}]format=yuv420p,eq=brightness='{flash}':eval=frame[out]"
ff(*args, "-filter_complex", fc, "-map", "[out]", "-r", "60", "-t", str(D),
   "-c:v", "libx264", "-crf", "14", "-preset", "medium", P(c, "base.mp4"))
print(f"base.mp4 {dur(P(c, 'base.mp4')):.3f}s")
