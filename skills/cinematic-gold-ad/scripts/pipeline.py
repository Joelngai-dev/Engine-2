"""Run the whole pipeline, or part of it.

usage: pipeline.py project.json [--from STEP] [--to STEP] [--only STEP]
steps: tts pick master words titles base camera grade mix render check
Typical: run tts once (slow on CPU: about a minute of compute per take), then
iterate on everything after it as often as you like.
"""
import argparse, os, subprocess, sys
STEPS = [("tts", "tts_takes.py"), ("pick", "pick_takes.py"), ("master", "master_voice.py"),
         ("words", "word_times.py"), ("titles", "titles.py"), ("base", "build_base.py"),
         ("camera", "camera.py"), ("grade", "grade.py"), ("mix", "mix.py"),
         ("render", "render.py"), ("check", "check.py")]
names = [s for s, _ in STEPS]
ap = argparse.ArgumentParser(); ap.add_argument("project")
ap.add_argument("--from", dest="frm", default="tts", choices=names)
ap.add_argument("--to", default="check", choices=names); ap.add_argument("--only", choices=names)
a = ap.parse_args()
lo, hi = (names.index(a.only),) * 2 if a.only else (names.index(a.frm), names.index(a.to))
here = os.path.dirname(os.path.abspath(__file__))
for name, script in STEPS[lo:hi + 1]:
    print(f"\n=== {name}", flush=True)
    subprocess.run([sys.executable, os.path.join(here, script), a.project], check=True)
