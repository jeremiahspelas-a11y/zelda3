#!/bin/sh
set -eu
art=${1:?specify dist/title-art}
layers=${2:?specify the local layers folder}
cue=${3:-dist/connected-village/rom-audio/track-01.opus}
ffmpeg -y -v error -i "$layers/lead.mp4" -i "$layers/tail.mp4" -i "$cue" \
 -filter_complex '[0:v][1:v]concat=n=2:v=1:a=0[picture];[2:a]volume=0.78,adelay=2280:all=1,apad=whole_dur=22[audio]' \
 -map '[picture]' -map '[audio]' -c:v libx264 -pix_fmt yuv420p -threads 3 -preset veryfast -crf 18 -c:a aac -b:a 128k -t 22.000 -movflags +faststart "$art/reveal/title-opening.mp4"
