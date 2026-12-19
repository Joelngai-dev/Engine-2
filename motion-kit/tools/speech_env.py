#!/usr/bin/env python3
"""Turn a voice recording into the lip-sync data the avatar scene reads.

    python3 tools/speech_env.py my-voice-memo.m4a out/avatar/speech.json

Writes {fps, duration, env, words, audio}: env is the mouth-open amount (0..1) per video frame,
from the voice's loudness with a fast attack and slower release; words come from Whisper with
word timings (used for emphasis nods and captions). Needs ffmpeg and faster-whisper.
"""
import json, subprocess, sys, wave
import numpy as np

FPS = 30

def main(src, out):
    wav = out.rsplit('.', 1)[0] + '.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '16000', wav], check=True)
    w = wave.open(wav)
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    sr = 16000; hop = sr // FPS
    n = len(a) // hop
    # band-limit to the speech range so breaths and room noise don't open the mouth
    spec_env = []
    for i in range(n):
        seg = a[i * hop:(i + 1) * hop]
        f = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
        freqs = np.fft.rfftfreq(len(seg), 1 / sr)
        spec_env.append(float(np.sqrt(np.mean(f[(freqs > 200) & (freqs < 3500)] ** 2))))
    e = np.array(spec_env)
    lo, hi = np.percentile(e, 20), np.percentile(e, 97)
    e = np.clip((e - lo) / max(hi - lo, 1e-6), 0, 1) ** 0.8
    # attack/release smoothing — mouths open fast and close a little slower
    sm = np.zeros_like(e); v = 0.0
    for i, x in enumerate(e):
        v = v + (x - v) * (0.65 if x > v else 0.35); sm[i] = v
    words = []
    try:
        from faster_whisper import WhisperModel
        m = WhisperModel('small.en', device='cpu', compute_type='int8')
        segs, _ = m.transcribe(a, word_timestamps=True)
        for s in segs:
            for wd in s.words:
                words.append({'w': wd.word.strip(), 's': round(wd.start, 3), 'e': round(wd.end, 3)})
    except Exception as ex:  # words are optional
        print('whisper skipped:', ex)
    json.dump({'fps': FPS, 'duration': round(n / FPS, 3), 'env': [round(float(x), 3) for x in sm],
               'words': words, 'audio': wav}, open(out, 'w'))
    print(f'{out}: {n} frames, {len(words)} words')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
