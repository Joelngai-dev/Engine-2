"""Frame sweep contact sheet: python3 sweep.py video.mp4 out.png [t0] [t1] [step]"""
import sys, subprocess
from PIL import Image, ImageDraw, ImageFont
v, out = sys.argv[1], sys.argv[2]
t0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
t1 = float(sys.argv[4]) if len(sys.argv) > 4 else 36.0
st = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
ts = []
t = t0
while t < t1 - 1e-6:
    ts.append(round(t, 2)); t += st
tw, th = 216, 384; cols = 10
rows = (len(ts) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (tw + 6) + 6, rows * (th + 30) + 6), (230, 230, 230)); d = ImageDraw.Draw(sheet)
f = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 20)
for i, t in enumerate(ts):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', v, '-frames:v', '1', '-vf', f'scale={tw}:{th}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    if len(raw) < tw * th * 3:
        continue
    x = 6 + (i % cols) * (tw + 6); y = 6 + (i // cols) * (th + 30)
    sheet.paste(Image.frombytes('RGB', (tw, th), raw), (x, y + 26)); d.text((x, y + 2), f'{t:.1f}s', font=f, fill=(20, 20, 20))
sheet.save(out)
