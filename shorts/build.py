#!/usr/bin/env python3
"""Build the short on the reference video's measured timeline.

  python3 build.py guide PROJECT OUT.mp4 --voice DIR   opening frame + voice files DIR/01.wav, 02.wav ...
  python3 build.py final PROJECT OUT.mp4 --clips DIR   your clips DIR/01.mp4, 02.mp4 ... (one per line)

PROJECT is a folder with lines.json and opening_frame.png.
For final, clip 01 is the silent listening shot and DIR/01.wav is the interviewer's question.
Each line is trimmed to its speech, fitted to its slot (speed 0.92x to 1.25x), then captioned.
Needs ffmpeg, pillow, numpy. Fonts: Inter.
"""
import argparse, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 48000
CAP_Y, STICKER_Y = 1168, 1350            # measured off the reference (caption centre ~61%, sticker ~70%)
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-%s.otf"
COVER = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,fps={FPS}"


def ff(*a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True)


def audio(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32)


def speech(a):
    """first and last second of actual speech"""
    hop = SR // 100
    db = 20 * np.log10(np.sqrt(np.mean(a[:len(a) // hop * hop].reshape(-1, hop) ** 2, axis=1)) + 1e-9)
    on = np.where(db > db.max() - 32)[0]
    return max(0, on[0] / 100 - 0.04), min(len(a) / SR, on[-1] / 100 + 0.10)


def runs(chunk):
    """'a *red flag*' -> [(text, font)]; *bold* and /bold italic/"""
    out = []
    for p in re.split(r"(\*[^*]+\*|/[^/]+/)", chunk):
        if p:
            out.append((p.strip("*"), "ExtraBold") if p[0] == "*" else (p.strip("/"), "ExtraBoldItalic") if p[0] == "/" else (p, "Medium"))
    return out


def caption_png(chunk, colour, path):
    parts = [(t, ImageFont.truetype(FONT % s, 58)) for t, s in runs(chunk)]
    d = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    w = sum(d.textlength(t, f) for t, f in parts)
    assert w < W - 120, f"caption too wide: {chunk}"
    sh, tx = Image.new("RGBA", (W, 160)), Image.new("RGBA", (W, 160))
    x = (W - w) / 2
    for t, f in parts:
        ImageDraw.Draw(sh).text((x, 84), t, (0, 0, 0, 255), f, anchor="lm", stroke_width=5)
        ImageDraw.Draw(tx).text((x, 80), t, colour, f, anchor="lm")
        x += d.textlength(t, f)
    sh = sh.filter(ImageFilter.GaussianBlur(7))
    sh.alpha_composite(sh); sh.alpha_composite(tx); sh.save(path)


def sticker_png(lines, path):
    im = Image.new("RGBA", (W, 300)); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT % "Black", 62)
    for i, t in enumerate(lines):
        w = d.textlength(t, f); y = 20 + i * 92
        d.rounded_rectangle([(W - w) / 2 - 34, y, (W + w) / 2 + 34, y + 108], 22, (232, 20, 20, 255))
    for i, t in enumerate(lines):
        d.text((W / 2, 74 + i * 92), t, "white", f, anchor="mm")
    im.save(path)


def guide_png(l, path):
    im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 330], (0, 0, 0, 190))
    b, m = ImageFont.truetype(FONT % "Bold", 40), ImageFont.truetype(FONT % "Medium", 36)
    d.text((60, 70), f"TIMING GUIDE  ·  clip {l['id']:02d}  ·  {l['beat']}", (255, 210, 60), b)
    words, line, y = l["move"].split(), "", 140
    for w in words + [None]:
        if w is None or d.textlength(line + w, m) > W - 130:
            d.text((60, y), line, "white", m); y += 50; line = ""
        line += (w or "") + " "
    im.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["guide", "final"]); ap.add_argument("project"); ap.add_argument("out")
    ap.add_argument("--voice"); ap.add_argument("--clips")
    a = ap.parse_args()
    P = json.load(open(os.path.join(a.project, "lines.json"))); L = P["lines"]; end = P["end"]
    src = os.path.abspath(a.voice if a.mode == "guide" else a.clips)
    tmp = tempfile.mkdtemp(); T = lambda *p: os.path.join(tmp, *p)

    def snd(l):
        p = os.path.join(src, f"{l['id']:02d}.wav")
        return p if a.mode == "guide" or l["who"] == "interviewer" else p[:-3] + "mp4"
    missing = [p for l in L for p in {snd(l), os.path.join(src, f"{l['id']:02d}.mp4") if a.mode == "final" else snd(l)}
               if not os.path.exists(p)]
    if missing:
        sys.exit("missing: " + ", ".join(map(os.path.basename, sorted(missing))))

    # 1. fit each line to its slot
    mix = np.zeros(int(end * SR) + SR, np.float32); late = 0
    print("clip  slot            speech  speed  ends    words/s")
    for i, l in enumerate(L):
        x = audio(snd(l)); s, e = speech(x); s0, s1 = l["slot"]; l["src_in"] = s
        limit = L[i + 1]["slot"][0] if i + 1 < len(L) else end
        sp = l["speed"] = min(1.25, max(0.92, (e - s) / (s1 - s0)))
        x[int(s * SR):int(e * SR)].tofile(T("x.f32"))
        ff("-f", "f32le", "-ar", SR, "-ac", 1, "-i", T("x.f32"), "-af",
           f"atempo={sp:.4f},loudnorm=I=-16:TP=-2:LRA=7,aresample={SR}", T(f"{l['id']}.wav"))
        y = audio(T(f"{l['id']}.wav")); n = int(SR * 0.01)
        y = y.copy(); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
        p = int(s0 * SR); mix[p:p + len(y)] += y; l["stop"] = s0 + len(y) / SR
        assert abs(len(y) / SR - (e - s) / sp) < 0.08, f"line {l['id']}: speech was cut short"
        over = l["stop"] - limit; late += over > 0.03
        print(f"{l['id']:>3}  {s0:5.2f}-{s1:5.2f}  {e-s:6.2f}s  {sp:4.2f}x {l['stop']:6.2f}  {len(l['say'].split())/(l['stop']-s0):5.2f}"
              + (f"   TOO LONG by {over:.2f}s, redo the clip faster" if over > 0.03 else ""))
    mix[:int(end * SR)].tofile(T("mix.f32"))

    # 2. picture for each line, held until the next line starts (hard cuts, no zooms)
    cuts = [0] + [round(l["slot"][0] * FPS) - 2 for l in L[1:]] + [round(end * FPS)]

    def shot(i):
        l, n, o = L[i], cuts[i + 1] - cuts[i], T(f"s{i}.mp4")
        enc = ["-frames:v", n, "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", 17, "-pix_fmt", "yuv420p", o]
        if a.mode == "guide":
            guide_png(l, T(f"g{i}.png"))
            ff("-loop", 1, "-i", os.path.join(a.project, "opening_frame.png"), "-i", T(f"g{i}.png"),
               "-filter_complex", f"[0]{COVER}[b];[b][1]overlay", "-threads", 2, *enc)
        else:
            t0 = 0 if l["who"] == "interviewer" else max(0, l["src_in"] - 2 / FPS)
            sp = 1 if l["who"] == "interviewer" else l["speed"]
            ff("-ss", t0, "-i", os.path.join(src, f"{l['id']:02d}.mp4"), "-vf",
               f"setpts=(PTS-STARTPTS)/{sp},{COVER},tpad=stop_mode=clone:stop_duration=8", "-threads", 2, *enc)
    with ThreadPoolExecutor(2) as ex:
        list(ex.map(shot, range(len(L))))
    open(T("list.txt"), "w").write("".join(f"file 's{i}.mp4'\n" for i in range(len(L))))

    # 3. captions: share each line's time by letters, hold the last one through the pause
    sticker_png(P["sticker"]["text"], T("st.png"))
    Image.new("RGBA", (W, 160)).save(T("blank.png"))
    track, t = [], 0.0
    for i, l in enumerate(L):
        nxt = L[i + 1]["slot"][0] if i + 1 < len(L) else end
        size = [len(re.sub(r"[^a-zA-Z0-9]", "", c)) + 2 for c in l["caps"]]
        at = l["slot"][0] + np.concatenate([[0], np.cumsum(size) / sum(size)]) * (l["stop"] - l["slot"][0])
        for k, c in enumerate(l["caps"]):
            f = T(f"c{i}_{k}.png"); caption_png(c, "#F5D53C" if l["who"] == "interviewer" else "white", f)
            track.append((at[k], nxt if k == len(size) - 1 else at[k + 1], f))
    with open(T("caps.txt"), "w") as fh:
        for s, e, f in track:
            fh.write(f"file '{f}'\nduration {e - s:.4f}\n")
        fh.write(f"file '{track[-1][2]}'\n")
    st = P["sticker"]
    ff("-f", "concat", "-safe", 0, "-i", T("list.txt"), "-f", "concat", "-safe", 0, "-i", T("caps.txt"), "-i", T("st.png"),
       "-f", "f32le", "-ar", SR, "-ac", 1, "-i", T("mix.f32"), "-filter_complex",
       f"[1]fps={FPS},format=rgba[c];[0][c]overlay=0:{CAP_Y - 80}[v];"
       f"[v][2]overlay=0:{STICKER_Y - 120}:enable='between(t,{st['from']},{st['to']})'[o];"
       f"[3]loudnorm=I=-14:TP=-1.5:LRA=7,volume=2.6dB,alimiter=limit=0.84:level=false,aresample={SR}[a]",
       "-map", "[o]", "-map", "[a]", "-t", end, "-c:v", "libx264", "-preset", "veryfast", "-crf", 20, "-pix_fmt", "yuv420p",
       "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a.out)
    print(f"wrote {a.out}" + (f"; {late} line(s) run over their slot" if late else "; every line fits its slot"))


if __name__ == "__main__":
    main()
