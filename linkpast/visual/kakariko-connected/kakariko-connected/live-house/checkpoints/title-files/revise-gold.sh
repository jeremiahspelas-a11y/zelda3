#!/bin/sh
set -eu
art=${1:-dist/title-art}
land=${2:-assets/title-reveal/land.png}
layers=$(mktemp -d /tmp/zelda-gold-season.XXXXXX)
trap 'rm -rf "$layers"' EXIT
python checkpoints/title-animation/render.py "$art"
sh checkpoints/title-animation/mix.sh "$art"
rm "$art/motion/opening-motion-silent.mp4"
cp "$land" "$layers/land.png"
python checkpoints/title-reveal/trace.py dist/title-rom-reference/main-title/bg1.png "$layers/logo.svg"
inkscape --export-background-opacity=0 --export-filename="$layers/logo.png" "$layers/logo.svg" 2>/dev/null
inkscape --export-background-opacity=0 --export-filename="$layers/sword.png" checkpoints/title-reveal/title-sword.svg 2>/dev/null
python checkpoints/title-reveal/reveal.py "$art" "$layers"
sh checkpoints/title-reveal/join.sh "$art" "$layers"
