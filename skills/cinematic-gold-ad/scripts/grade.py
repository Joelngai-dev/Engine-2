"""Film finish: warm highlight bloom, S-curve, sharpening, light leaks, grain.

usage: grade.py project.json
Bloom: pixels brighter than 175 are blurred (sigma 28), tinted warm and screened
back at 38%, so the watch, sunrise and skyline glow gold. Light leaks: a warm
red/green gamma lift (amount) centred on each cut in light_leaks. Grain is fine
temporal noise so the AI footage reads as film, not render.
"""
import sys
from common import load, P, ff

c = load(sys.argv[1])
leaks = c.get("light_leaks", [])
leak = "+".join(f"{l['amt']}*exp(-pow((t-{l['t']})/0.12,2))" for l in leaks) or "0"
fc = ("[0:v]format=gbrp,split=2[m][h];"
      "[h]lutrgb=r='if(gt(val,175),(val-175)*3.2,0)':g='if(gt(val,175),(val-175)*3.2,0)':"
      "b='if(gt(val,175),(val-175)*3.2,0)',gblur=sigma=28,colorchannelmixer=rr=1.0:gg=0.78:bb=0.45[bl];"
      f"[m][bl]blend=all_mode=screen:all_opacity={c.get('bloom', 0.38)},format=yuv420p,"
      "curves=all='0/0 0.25/0.22 0.5/0.5 0.78/0.81 1/1',unsharp=5:5:0.55:5:5:0,"
      f"eq=gamma_r='1+({leak})':gamma_g='1+0.7*({leak})':eval=frame,"
      "noise=c0s=5:c0f=t+u:c1s=2:c2s=2:c1f=t:c2f=t[v]")
ff("-i", P(c, "camera.mp4"), "-filter_complex", fc, "-map", "[v]", "-c:v", "libx264", "-crf", "14",
   "-preset", "medium", "-r", "60", P(c, "graded.mp4"))
print("wrote", P(c, "graded.mp4"))
