"""Generate several cloned-voice takes per script line with Qwen3-TTS (ICL clone).

usage: tts_takes.py project.json [--takes 3] [--lines 1,4]
Takes land in <work>/takes/L{line}_t{take}.wav. Existing takes are kept, so you
can rerun with --takes 5 to add more, or delete one line's takes to redo it.
"""
import argparse, os, sys, time
import soundfile as sf, torch
from common import load, P, MODELS

# (seed, temperature) per take: lower temperature = steadier, higher = more drama
TAKES = [(11, 0.8), (22, 0.9), (33, 1.0), (44, 0.85), (55, 0.95)]

ap = argparse.ArgumentParser()
ap.add_argument("project"); ap.add_argument("--takes", type=int, default=3)
ap.add_argument("--lines", default="")
a = ap.parse_args()
c = load(a.project); v = c["voice"]
want = {int(x) for x in a.lines.split(",") if x} or set(range(1, len(c["lines"]) + 1))

torch.set_num_threads(int(os.environ.get("CGA_THREADS", "4")))
from qwen_tts.inference.qwen3_tts_model import Qwen3TTSModel
t = time.time()
m = Qwen3TTSModel.from_pretrained(os.path.join(MODELS, "base"), dtype=torch.float32, device_map="cpu")
print(f"model loaded in {time.time()-t:.0f}s", flush=True)
prompt = m.create_voice_clone_prompt(ref_audio=v["ref_wav"], ref_text=v["ref_text"])

for i, line in enumerate(c["lines"], 1):
    if i not in want:
        continue
    for k, (seed, temp) in enumerate(TAKES[:a.takes], 1):
        out = P(c, "takes", f"L{i}_t{k}.wav")
        if os.path.exists(out):
            continue
        torch.manual_seed(seed); t = time.time()
        wavs, sr = m.generate_voice_clone(text=line["text"], language=v.get("language", "English"),
                                          voice_clone_prompt=prompt, do_sample=True,
                                          temperature=temp, top_p=0.95)
        sf.write(out, wavs[0], sr)
        print(f"L{i}_t{k}: {len(wavs[0])/sr:.2f}s audio in {time.time()-t:.0f}s", flush=True)
