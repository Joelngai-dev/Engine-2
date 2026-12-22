#!/bin/bash
# bash make.sh WORK_DIR OUT.mp4   (needs WORK_DIR/mix.wav from audio.py; NODE_MODULES_DIR may point at an install elsewhere)
set -e; cd "$(dirname "$0")"; W=$1; N=$(node -e 'console.log(Math.round(require("./timing.json").end*30))'); P=${JOBS:-4}; rm -f "$W"/p*.mp4 "$W"/list.txt; pids=()
for i in $(seq 0 $((P-1))); do node render.cjs part "$W/p$i.mp4" $((N*i/P))-$((N*(i+1)/P)) & pids+=($!); echo "file 'p$i.mp4'" >> "$W/list.txt"; done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -f concat -safe 0 -i "$W/list.txt" -i "$W/mix.wav" -map 0:v -map 1:a -c:v copy -af apad=pad_dur=0.1 -t "$(node -e "console.log($N/30)")" -c:a aac -b:a 192k -movflags +faststart "$2"
