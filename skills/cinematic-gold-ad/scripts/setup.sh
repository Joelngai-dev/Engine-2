#!/bin/bash
# One-time setup. Safe to rerun: it skips whatever is already there.
#   CGA_HOME (default ~/.cinematic-gold-ad) holds venv/, models/, fonts/, assets/
set -e
H=${CGA_HOME:-$HOME/.cinematic-gold-ad}; mkdir -p "$H"/{models,fonts,assets}
for f in ffmpeg ffprobe curl; do command -v $f >/dev/null || { echo "missing: $f"; exit 1; }; done
for flt in rubberband minterpolate ass sidechaincompress loudnorm; do
  ffmpeg -hide_banner -filters 2>/dev/null | grep -q " $flt " || echo "WARNING: ffmpeg lacks the $flt filter"
done
[ -x "$H/venv/bin/python" ] || python3 -m venv "$H/venv"
"$H/venv/bin/pip" install -q qwen-tts scipy pillow soundfile
[ -d "$H/models/base" ] || "$H/venv/bin/hf" download Qwen/Qwen3-TTS-12Hz-1.7B-Base --local-dir "$H/models/base"
[ -d "$H/models/tok" ] || "$H/venv/bin/hf" download Qwen/Qwen3-TTS-Tokenizer-12Hz --local-dir "$H/models/tok"
[ -d "$H/models/whisper" ] || "$H/venv/bin/hf" download openai/whisper-small.en --local-dir "$H/models/whisper" --exclude "*.msgpack" "*.h5" "*.bin"
# Inter Display italics (the only typeface this style uses)
if [ ! -f "$H/fonts/InterDisplay-BlackItalic.otf" ] && [ ! -f /usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf ]; then
  T=$(mktemp -d); curl -sfL -o "$T/inter.zip" https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip
  (cd "$T" && unzip -q inter.zip) && find "$T" -name 'InterDisplay-*Italic.otf' -exec cp {} "$H/fonts/" \;
  rm -rf "$T"
fi
ls "$H"/fonts/InterDisplay-BlackItalic.otf /usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf 2>/dev/null | head -1
echo "ready. Run scripts with: $H/venv/bin/python <script> project.json"
