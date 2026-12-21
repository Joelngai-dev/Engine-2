"""Preview composed frames: python3 prev.py out.png t1 t2 ..."""
import sys, json
from PIL import Image
import render5050 as R, comp5050 as C
ts = [float(x) for x in sys.argv[2:]]
chunks = C.load_words(R.WORDS)
outs = []
for t in ts:
    eng = Image.frombytes('RGB', (1080, 1920), next(R.frames(R.STICK, t, 1, 1080, 1920))).convert('RGBA')
    th = Image.frombytes('RGB', (720, 1254), next(R.frames(R.TH30, t, 1, 720, 1254))).convert('RGBA')
    outs.append(C.compose(t, eng, th, chunks).resize((540, 960)))
o = Image.new('RGB', (540 * len(outs), 960))
for i, im in enumerate(outs): o.paste(im, (540 * i, 0))
o.save(sys.argv[1])
