#!/bin/sh
set -eu
art=${1:?specify dist/title-art}
layers=${2:?specify the local layers folder}
cue=${3:-dist/connected-village/rom-audio/track-01.opus}
ffmpeg -y -v error -i "$art/motion/opening-motion.mp4" -i "$layers/tail.mp4" -i "$cue" \
 -filter_complex '[0:v][1:v]concat=n=2:v=1:a=0[picture];[2:a]atrim=duration=11.62,afade=t=out:st=11.0:d=0.57,volume=0.78,adelay=2280|2280[audio]' \
 -map '[picture]' -map '[audio]' -c:v libx264 -pix_fmt yuv420p -threads 3 -preset veryfast -crf 18 -c:a aac -b:a 128k -movflags +faststart "$art/reveal/title-opening.mp4"
