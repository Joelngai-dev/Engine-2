"""Shared helpers: load the project config, resolve paths, find tools."""
import json, os, shutil, subprocess, sys

HOME = os.environ.get("CGA_HOME", os.path.expanduser("~/.cinematic-gold-ad"))
MODELS = os.path.join(HOME, "models")
ASSETS = os.path.join(HOME, "assets")
FONT_DIRS = [os.path.join(HOME, "fonts"), "/usr/share/fonts/opentype/inter",
             os.path.expanduser("~/.local/share/fonts")]
W, H, FPS = 1080, 1920, 60


def load(path):
    c = json.load(open(path))
    c["_dir"] = os.path.dirname(os.path.abspath(path))
    w = c.get("work") or os.path.join(c["_dir"], "work-" + c["name"])
    c["work"] = os.path.abspath(w)
    os.makedirs(c["work"], exist_ok=True)
    c.setdefault("duration", 25)
    for k, v in (c.get("clips") or {}).items():
        if not os.path.isabs(v):
            c["clips"][k] = os.path.join(c["_dir"], v)
    return c


def P(c, *a):
    p = os.path.join(c["work"], *a)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p


def beats(c):
    return [l["t"] for l in c["lines"]]


def ends(c):
    b = beats(c)
    return b[1:] + [c["duration"]]


def font(name):
    for d in FONT_DIRS:
        f = os.path.join(d, name)
        if os.path.exists(f):
            return f
    sys.exit(f"Font {name} not found in {FONT_DIRS}. Run scripts/setup.sh.")


def fontsdir():
    return os.path.dirname(font("InterDisplay-BlackItalic.otf"))


def asset(kind, i):
    """Mixkit music or sound effect by id, cached under $CGA_HOME/assets."""
    p = os.path.join(ASSETS, kind, f"{i}.mp3")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        url = (f"https://assets.mixkit.co/music/{i}/{i}.mp3" if kind == "music" else
               f"https://assets.mixkit.co/active_storage/sfx/{i}/{i}-preview.mp3")
        subprocess.run(["curl", "-sfL", "-o", p, url], check=True)
    return p


def ff(*args):
    """Run ffmpeg quietly; raise with its stderr on failure."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg failed:\n" + r.stderr[-3000:])


def dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", path]).strip())


def script_words(c):
    """Every caption word, in order, as written in the rows (caps + punctuation)."""
    return [w for l in c["lines"] for r in l["rows"] for w in r["text"].split()]
