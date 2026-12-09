#!/bin/sh
# Run only with the existing owner-private track and the generated video.
set -eu
art=${1:-dist/title-art}
cue=${2:-dist/connected-village/rom-audio/track-01.opus}
ffmpeg -y -v error -i "$art/motion/opening-motion-silent.mp4" -i "$cue" -c:v copy \
 -af 'atrim=duration=5.32,afade=t=out:st=4.76:d=0.50,volume=0.78,adelay=2280|2280' \
 -c:a aac -b:a 128k -movflags +faststart -shortest "$art/motion/opening-motion.mp4"
