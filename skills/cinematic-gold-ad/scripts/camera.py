"""Camera moves on top of the cut: zoom-throughs, freeze orbit, punch-ins, impact RGB split.

usage: camera.py project.json
camera.zoom_through: [{t, up, down}] - accelerate INTO the frame for 0.30 s before
   the cut at t (zoom +up), then land and settle for 0.38 s after it (from +down),
   with motion blur across the cut. Reads as flying through one image into the next.
camera.punch_in: [{t, amt}] - a quick 0.30 s push on a hero line.
camera.freeze_orbit: {start, end, zoom, rot} - during the freeze, ease in a little
   zoom and rotate slowly (radians) so the time-stop still feels alive.
camera.center: {cx, cy} - ffmpeg expressions (0-1) for where the zoom points,
   per time range: aim it at the watch face, the pupil, the face.
camera.impacts: [t] - red/blue channel split for ~0.2 s on the big hits.
"""
import sys
from common import load, P, ff

c = load(sys.argv[1]); cam = c.get("camera", {})
terms = []
for z in cam.get("zoom_through", []):
    t = z["t"]
    terms.append(f"if(between(t,{t}-0.30,{t}),{z['up']}*pow((t-({t}-0.30))/0.30,3),0)")
    terms.append(f"if(between(t,{t},{t}+0.38),{z['down']}*pow(1-(t-{t})/0.38,3),0)")
for p in cam.get("punch_in", []):
    terms.append(f"if(between(t,{p['t']},{p['t']}+0.30),{p['amt']}*pow(1-(t-{p['t']})/0.30,2),0)")
fo = cam.get("freeze_orbit")
rot = "0"
if fo:
    s, e = fo["start"], fo["end"]
    terms.append(f"if(between(t,{s},{e}),{fo.get('zoom', 0.085)}*min((t-{s})/0.25,1),0)")
    rot = f"if(between(t,{s},{e}),{fo.get('rot', -0.045)}*sin(PI/2*min((t-{s})/{e-s},1)),0)"
Z = "1+" + "+".join(terms) if terms else "1"
cx = cam.get("center", {}).get("cx", "0.5"); cy = cam.get("center", {}).get("cy", "0.45")

blur_hard = [f"between(t,{z['t']-0.14:.2f},{z['t']+0.12:.2f})" for z in cam.get("zoom_through", [])]
blur_soft = []
for z in cam.get("zoom_through", []):
    t = z["t"]; blur_soft += [f"between(t,{t-0.20:.2f},{t-0.14:.2f})", f"between(t,{t+0.12:.2f},{t+0.20:.2f})"]
blur_soft += [f"between(t,{p['t']},{p['t']+0.06:.2f})" for p in cam.get("punch_in", [])]
imp = cam.get("impacts", [])
vf = [f"scale=w='2*trunc(540*({Z}))':h=-2:eval=frame:flags=bicubic",
      f"rotate=a='{rot}':c=black",
      f"crop=1080:1920:'(iw-1080)*({cx})':'(ih-1920)*({cy})'"]
if blur_hard:
    vf.append(f"gblur=sigma=14:enable='{'+'.join(blur_hard)}'")
if blur_soft:
    vf.append(f"gblur=sigma=5:enable='{'+'.join(blur_soft)}'")
if imp:
    vf.append("rgbashift=rh=-10:bh=10:enable='" + "+".join(f"between(t,{t},{t+0.13:.2f})" for t in imp) + "'")
    vf.append("rgbashift=rh=-5:bh=5:enable='" + "+".join(f"between(t,{t+0.13:.2f},{t+0.21:.2f})" for t in imp) + "'")
vf.append("setsar=1")
open(P(c, "camera_vf.txt"), "w").write(",".join(vf))
ff("-i", P(c, "base.mp4"), "-vf", ",".join(vf), "-c:v", "libx264", "-crf", "14", "-preset", "medium",
   "-r", "60", P(c, "camera.mp4"))
print("wrote", P(c, "camera.mp4"))
