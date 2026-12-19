"""Master the dry voice: powerful and dramatic, optionally deeper.

usage: master_voice.py project.json
Chain: rumble cut, chest boost at 110 Hz, mud cut at 280 Hz, presence at 3.5 kHz,
4:1 compression, short room reverb, -14 LUFS. voice.deep (default true) lowers the
pitch by voice.pitch (default 0.93, about -1.2 semitones) with formants preserved,
so it sounds like a deeper read rather than a slowed tape.
Writes <work>/vo_master.wav (48 kHz stereo).
"""
import sys
from common import load, P, ff

c = load(sys.argv[1]); v = c["voice"]; D = c["duration"]
chain = ("highpass=f=60,equalizer=f=110:t=q:w=1:g=4,equalizer=f=280:t=q:w=1.2:g=-2.5,"
         "equalizer=f=3500:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=4:attack=5:release=160:makeup=3,"
         "aecho=0.85:0.6:45|80|120:0.16|0.11|0.07,aresample=48000,loudnorm=I=-14:TP=-1:LRA=9,"
         f"afade=t=out:st={D-0.4}:d=0.4")
if v.get("deep", True):
    chain = f"rubberband=pitch={v.get('pitch', 0.93)}:formant=preserved," + chain
ff("-i", P(c, "vo_dry.wav"), "-af", chain, "-ac", "2", P(c, "vo_master.wav"))
ff("-i", P(c, "vo_master.wav"), "-b:a", "256k", P(c, "vo_master.mp3"))
print("wrote", P(c, "vo_master.wav"), "and .mp3")
