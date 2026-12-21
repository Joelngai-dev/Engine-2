#!/usr/bin/env python3
"""tighten.py - cut pauses (and unwanted words) out of a talking-head clip, then speed it up.

Every silence longer than --keep seconds is shrunk to --keep. Ranges given with --drop
(e.g. an ad-lib) are removed. Cuts alternate a slight punch-in so jumps read as edits.

usage:
  python3 tighten.py in.mp4 out.mp4 [--drop 4.6-5.8 --drop 2.0-3.4] [--keep 0.15] [--speed 1.2]
"""
import argparse, re, subprocess


def silences(path, db=-35, dmin=0.2):
    log = subprocess.run(["ffmpeg", "-v", "info", "-i", path, "-af", f"silencedetect=n={db}dB:d={dmin}",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return list(zip(st, en + [None] * (len(st) - len(en))))


def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True).stdout)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--drop", action="append", default=[])
    ap.add_argument("--keep", type=float, default=0.15)
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--zoom", type=float, default=1.08)
    ap.add_argument("--stretch", choices=["rubberband", "atempo"], default="atempo",
                    help="rubberband = cleaner speech when sped up; atempo = old method")
    a = ap.parse_args()

    dur = duration(a.src)
    cuts = []
    for s, e in silences(a.src):
        e = dur if e is None else e
        if s <= 0.05:
            cuts.append((0, max(0, e - 0.05)))
        elif e >= dur - 0.05:
            cuts.append((s + 0.2, dur))   # keep soft word endings
        elif e - s > a.keep:
            pad = a.keep / 2
            cuts.append((s + pad, e - pad))
    for d in a.drop:
        s, e = map(float, d.split("-"))
        cuts.append((s, e))
    cuts.sort()
    merged = []
    for s, e in cuts:
        if merged and s <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))
        else:
            merged.append((s, e))
    keep, t = [], 0.0
    for s, e in merged:
        if s - t > 0.2:          # drop tiny fragments (breaths, clicks)
            keep.append((t, s))
        t = e
    if dur - t > 0.2:
        keep.append((t, dur))
    W, H = map(int, subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                    "stream=width,height", "-of", "csv=p=0", a.src],
                                   capture_output=True, text=True).stdout.strip().split(","))

    f, cat, zi = [], "", 0
    for i, (s, e) in enumerate(keep):
        if i and s - keep[i - 1][1] > 0.6:   # punch in/out only on big jumps
            zi ^= 1
        z = a.zoom if zi else 1.0
        d = e - s
        f.append(f"[0:v]trim={s:.3f}:{e:.3f},setpts=PTS-STARTPTS,scale={round(W*z/2)*2}:{round(H*z/2)*2},crop={W}:{H},setsar=1[v{i}]")
        f.append(f"[0:a]atrim={s:.3f}:{e:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,"
                 f"afade=t=out:st={max(0, d - 0.025):.3f}:d=0.025[a{i}]")
        cat += f"[v{i}][a{i}]"
    f.append(f"{cat}concat=n={len(keep)}:v=1:a=1[vc][ac]")
    f.append(f"[vc]setpts=PTS/{a.speed}[v]")
    if a.stretch == "rubberband" and a.speed != 1.0:
        f.append(f"[ac]rubberband=tempo={a.speed}:pitchq=quality:transients=mixed:formant=preserved[a]")
    else:
        f.append(f"[ac]atempo={a.speed}[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.src, "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-ar", "48000", a.out], check=True)
    print(f"kept {len(keep)} pieces: " + ", ".join(f"{s:.2f}-{e:.2f}" for s, e in keep))
    print(f"{dur:.2f}s -> {duration(a.out):.2f}s")


if __name__ == "__main__":
    main()
