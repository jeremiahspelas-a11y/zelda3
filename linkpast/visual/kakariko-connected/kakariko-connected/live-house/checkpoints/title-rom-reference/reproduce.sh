#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rom=$(realpath "$1"); lake=$(realpath "$2"); out=$(realpath -m "$3")
echo '6d4f10a8b10e10dbe624cb23cf03b88bb8252973  '"$rom" | sha1sum --check
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cc -O3 -I"$lake" "$here"/capture.c "$lake"/snes/*.c -lm -o "$tmp"/capture
cd "$tmp"
for mode in full path copy erase wake; do mkdir "title-color-$mode"; done
./capture "$rom" title-color-full 10800 90 &
./capture "$rom" title-color-path 3300 25 1100:3 1200:0 1350:0 1500:3 1720:0 2100:0 2400:0 2600:0 2800:0 3000:0 &
./capture "$rom" title-color-copy 1980 30 1100:3 1200:0 1350:0 1500:3 1700:5 1740:5 1780:5 1840:0 &
./capture "$rom" title-color-erase 1980 30 1100:3 1200:0 1350:0 1500:3 1700:4 1810:0 &
./capture "$rom" title-color-wake 5535 45 1100:3 1200:0 1350:0 1500:3 1720:0 $(seq 2000 120 5500 | sed 's/$/:0/') &
wait
mkdir -p "$out"
cp "$here"/{index.html,app.js} "$out"
python "$here"/make-index.py "$tmp" "$tmp"/scenes.json
python "$here"/export.py "$tmp"/scenes.json "$out"
python "$here"/verify.py "$out"
