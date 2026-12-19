"""Final render: graded video + lower-third gradient + italic captions + mix.

usage: render.py project.json
Fades to black over the last 0.35 s. Limiter runs with level=0 (auto-level would
push peaks back up to -0.1 dB). H.264 CRF 16 slow, AAC 320k, 1080x1920 60 fps.
Output: config "output" (relative to the config file) or <work>/final.mp4.
"""
import os, sys
from common import load, P, ff, fontsdir

c = load(sys.argv[1]); D = c["duration"]
out = os.path.join(c["_dir"], c["output"]) if c.get("output") else P(c, "final.mp4")
os.makedirs(os.path.dirname(out), exist_ok=True)
ass = P(c, "titles.ass").replace("\\", "/").replace(":", "\\:")
fd = fontsdir().replace(":", "\\:")
ff("-i", P(c, "graded.mp4"), "-loop", "1", "-i", P(c, "grad.png"), "-i", P(c, "mix.wav"), "-filter_complex",
   f"[0][1]overlay=shortest=1,ass='{ass}':fontsdir='{fd}',fade=t=out:st={D-0.35}:d=0.35[v];"
   "[2:a]alimiter=limit=0.84:level=0[a]",
   "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-r", "60",
   "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-t", str(D), out)
print("wrote", out)
