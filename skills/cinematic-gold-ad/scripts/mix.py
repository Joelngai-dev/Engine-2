"""Mix voice, music and sound design into mix.wav.

usage: mix.py project.json
- music: Mixkit track id, started at `offset` seconds so its drop lands on the turn
  (find the drop, then offset = drop_time_in_track - turn_time_in_ad). Fades in
  0.8 s, out 2.25 s before the end, and ducks under the voice (sidechain).
- freeze_audio {start, end}: the time-stop. Music dips to 22% and goes muffled
  (500 Hz low-pass), so the riser that follows hits harder.
- sfx: [{id, t, vol}] Mixkit sound-effect ids, or {make: "riser"|"subdrop", t, vol}.
  riser = the first 1.6 s of riser_source reversed with an exponential fade-in;
  subdrop = a synthesized 62 to 32 Hz sine sweep with a long decay.
- vo_echo_from: seconds; the voice from here on gets a long echo tail.
- loudness: integrated LUFS target (default -13), true peak -2 dB.
"""
import os, sys
import numpy as np, soundfile as sf
from common import load, P, ff, asset

c = load(sys.argv[1]); D = c["duration"]; m = c["music"]

# made-to-order effects
rs = c.get("riser_source", 1486)
ff("-i", asset("sfx", rs), "-t", "1.6", "-af", "areverse,afade=t=in:d=1.2:curve=exp", P(c, "riser.wav"))
sr = 48000; t = np.arange(int(sr * 1.8)) / sr
y = np.sin(2 * np.pi * np.cumsum(32 + 30 * np.exp(-t * 3.0)) / sr) * np.exp(-t * 2.2) * np.minimum(t / 0.01, 1)
sf.write(P(c, "subdrop.wav"), np.stack([y, y], 1) * 0.9, sr)

args = ["-i", P(c, "vo_master.wav"), "-ss", str(m["offset"]), "-t", str(D - 1.8), "-i", asset("music", m["id"])]
fc = "[0:a]aresample=48000,asplit=3[vo][key][votail];"
mix = ["[vo]", "[musd]"]
if c.get("vo_echo_from"):
    e = c["vo_echo_from"]
    fc += (f"[votail]atrim={e}:{D},asetpts=PTS-STARTPTS,aecho=0.8:0.7:180|360:0.35|0.18,highpass=f=300,"
           f"volume=0.55,adelay={int(e*1000)}:all=1[echo];")
    mix.append("[echo]")
else:
    fc += "[votail]anullsink;"
vol = str(m.get("volume", 0.55)); lp = ""
fz = c.get("freeze_audio")
if fz:
    s, e = fz["start"], fz["end"]
    vol = f"{vol}*if(between(t,{s},{e-0.03}),max(0.22,1-(t-{s})/0.35*0.78),1)"
    lp = f",lowpass=f=500:enable='between(t,{s+0.05},{e})'"
fc += (f"[1:a]aresample=48000,afade=t=in:d=0.8,afade=t=out:st={D-2.25}:d=0.35,apad=whole_dur={D},"
       f"volume='{vol}':eval=frame{lp}[mus];"
       "[mus][key]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=280:makeup=1[musd];")
for j, s in enumerate(c.get("sfx", []), 2):
    src = P(c, s["make"] + ".wav") if "make" in s else asset("sfx", s["id"])
    args += ["-i", src]
    fc += f"[{j}:a]aresample=48000,volume={s.get('vol', 0.6)},adelay={int(s['t']*1000)}:all=1[s{j}];"
    mix.append(f"[s{j}]")
fc += (f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{D},"
       f"afade=t=out:st={D-0.45}:d=0.45,loudnorm=I={c.get('loudness', -13)}:TP=-2:LRA=11,aresample=48000[a]")
ff(*args, "-filter_complex", fc, "-map", "[a]", "-ac", "2", "-c:a", "pcm_s24le", P(c, "mix.wav"))
print("wrote", P(c, "mix.wav"))
