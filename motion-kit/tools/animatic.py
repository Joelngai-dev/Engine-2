#!/usr/bin/env python3
"""Cut the animatic from rendered assets with one ffmpeg call.

    python3 tools/animatic.py [--speed 1.2] [--music out/music/bed.wav] [out/animatic.mp4]

Picture follows the director's sheet (director/index.html): A-roll is the talking avatar
rendered against the trailer voice (out/broll/aroll-avatar_trailer.mp4, voice time = video
time), B-roll comes from out/broll, shots 4 and 12 are 50/50 with the split cards on top.
Overlay hits, the frame and the captions go on top, and the trailer voice is the soundtrack.
With --speed the picture and voice play faster (voice pitch kept). With --music the bed is
laid under the sped-up cut: ducked under the voice, out for "So go again", back bigger on the
staircase, faded at the end.
"""
import subprocess, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = os.path.join(ROOT, 'out')
AV = f'{O}/broll/aroll-avatar_trailer.mp4'
VOICE = f'{O}/voice/trailer_vo_take21.wav'
T = 28.7
FACE_Y = 720  # face centre in the avatar frame (px); punch-ins keep it fixed
SPLIT_Y = 300  # top of the 960-px window in the bottom half on 50/50 shots (the frame hides its last 150 px)

# start, end, kind, detail. A: zoom. B: (file, in-point). S: split card file.
SHOTS = [
    (0.0, 1.3, 'A', 1.00),
    (1.3, 3.6, 'B', ('broll-01-one-percent.mp4', 2.3)),
    (3.6, 4.8, 'B', ('broll-02-rejection.mp4', 1.4)),
    (4.8, 7.4, 'S', 'card-01-talent-vs-no_split.mov'),
    (7.4, 8.9, 'A', 1.00),
    (8.9, 12.9, 'B', ('broll-03-repetition_day100_fast.mp4', 0.0)),
    (12.9, 14.0, 'A', 1.25),
    (14.0, 15.9, 'B', ('broll-04-feedback.mp4', 1.3)),
    (15.9, 17.0, 'A', 1.10),
    (17.0, 20.9, 'B', ('broll-05-fail-20.mp4', 2.1)),
    (20.9, 22.3, 'A', 1.30),
    (22.3, 25.7, 'S', 'card-02-nobody-clapping_split.mov'),
    (25.7, 28.7, 'B', ('broll-06-keep-going.mp4', 0.0)),
]
HITS = [('ovl-03-sparkle-dissolve.mov', 7.2), ('ovl-03-sparkle-dissolve.mov', 12.7),
        ('ovl-04-light-sweep.mov', 15.45), ('ovl-04-light-sweep.mov', 20.45)]
# on-camera-only shots use the 'f' captions, set just under the chin for that shot's zoom
CAPS = [('c01f', 0, 1.3), ('c02', 1.3, 3.6), ('c03', 3.6, 4.8), ('c04a', 4.8, 5.9), ('c04b', 5.9, 7.4),
        ('c05f', 7.4, 8.9), ('c06', 9.8, 11.2), ('c07', 11.2, 12.9), ('c08f', 12.9, 14.0), ('c09', 14.0, 15.9),
        ('c10f', 15.9, 17.0), ('c11', 17.0, 18.6), ('c12', 18.6, 20.05), ('c13f', 20.9, 22.3),
        ('c14a', 22.3, 23.4), ('c14b', 23.4, 25.7), ('c15', 26.0, 28.7)]


MUSIC_OUT, MUSIC_BACK = 20.45, 25.7  # timeline seconds (before speed-up): music drops out, comes back


def main(out, speed=1.0, music=None):
    TO = T / speed
    inputs, f = [], []

    def inp(*args):
        inputs.extend(args)
        return sum(1 for a in inputs if a == '-i') - 1

    segs = []
    for i, (a, b, kind, d) in enumerate(SHOTS):
        dur = b - a
        if kind == 'A':
            n = inp('-ss', f'{a:.3f}', '-t', f'{dur:.3f}', '-i', AV)
            sw, sh = round(1080 * d / 2) * 2, round(1920 * d / 2) * 2
            y = int(FACE_Y * d - FACE_Y)
            f.append(f'[{n}:v]setpts=PTS-STARTPTS,scale={sw}:{sh},crop=1080:1920:{(sw - 1080) // 2}:{y},setsar=1,fps=30,format=yuv420p[v{i}]')
        elif kind == 'B':
            name, ip = d
            n = inp('-ss', f'{ip:.3f}', '-t', f'{dur:.3f}', '-i', f'{O}/broll/{name}')
            f.append(f'[{n}:v]setpts=PTS-STARTPTS,scale=1080:1920,setsar=1,fps=30,format=yuv420p[v{i}]')
        else:  # 50/50: avatar chest-up in the bottom half, split card (opaque top half) over it
            n = inp('-ss', f'{a:.3f}', '-t', f'{dur:.3f}', '-i', AV)
            c = inp('-t', f'{dur:.3f}', '-i', f'{O}/overlays/{d}')
            f.append(f'[{n}:v]setpts=PTS-STARTPTS,crop=1080:960:0:{SPLIT_Y},pad=1080:1920:0:960:black,setsar=1,fps=30[a{i}]')
            f.append(f'[{c}:v]setpts=PTS-STARTPTS,fps=30,format=yuva444p[c{i}]')
            f.append(f'[a{i}][c{i}]overlay=eof_action=pass:format=auto,format=yuv420p[v{i}]')
        segs.append(f'[v{i}]')
    f.append(f'{"".join(segs)}concat=n={len(segs)}:v=1:a=0[base]')

    last = 'base'
    for j, (name, s) in enumerate(HITS):
        n = inp('-i', f'{O}/overlays/{name}')
        f.append(f'[{n}:v]format=yuva444p,setpts=PTS-STARTPTS+{s}/TB[h{j}]')
        f.append(f'[{last}][h{j}]overlay=eof_action=pass:format=auto[o{j}]')
        last = f'o{j}'
    n = inp('-loop', '1', '-t', f'{T}', '-i', f'{O}/overlays/ovl-05-frame.png')
    f.append(f'[{last}][{n}:v]overlay=shortest=1[fr]')
    last = 'fr'
    for j, (c, a, b) in enumerate(CAPS):
        n = inp('-loop', '1', '-t', f'{T}', '-i', f'{O}/overlays/cap-{c}.png')
        f.append(f"[{last}][{n}:v]overlay=enable='between(t,{a},{b - 0.001})':shortest=1[k{j}]")
        last = f'k{j}'
    f.append(f'[{last}]setpts=PTS/{speed},fps=30,format=yuv420p[vout]')
    a = inp('-i', VOICE)
    f.append(f'[{a}:a]atempo={speed},apad,aresample=48000,aformat=channel_layouts=stereo[vo]')
    if music:
        m = inp('-stream_loop', '-1', '-i', music)
        o, b = MUSIC_OUT / speed, MUSIC_BACK / speed
        vol = f"if(between(t,{o:.3f},{b:.3f}),0,if(gte(t,{b:.3f}),2.2,1))"
        f.append(f'[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{TO:.3f},'
                 f'loudnorm=I=-26:TP=-3,aresample=48000,volume=0.9,'
                 f"volume='{vol}':eval=frame,afade=t=in:d=0.4,afade=t=out:st={TO - 1.6:.3f}:d=1.6[mus]")
        f.append('[vo]asplit=2[vo1][key]')
        f.append('[mus][key]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=250[duck]')
        f.append('[vo1][duck]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89[aout]')
    else:
        f.append('[vo]anull[aout]')

    cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(f),
           '-map', '[vout]', '-map', '[aout]', '-t', f'{TO:.3f}', '-r', '30',
           '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
    print('wrote', out)


if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('out', nargs='?', default=f'{O}/animatic.mp4')
    ap.add_argument('--speed', type=float, default=1.0)
    ap.add_argument('--music')
    a = ap.parse_args()
    main(a.out, a.speed, a.music)
