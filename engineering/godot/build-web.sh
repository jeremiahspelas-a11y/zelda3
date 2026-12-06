#!/usr/bin/env bash
set -euo pipefail
# Work on an isolated copy so importer metadata and the preset never modify the source.
source_dir=$(realpath "${1:?Pass a Godot project directory}")
output=$(realpath -m "${2:?Pass a new output directory outside the project}")
case "$output/" in "$source_dir/"*) echo "Output must be outside source" >&2; exit 1;; esac
test -f "$source_dir/project.godot"
test ! -e "$output"
[[ $(godot --version) == 4.7.2.stable.* ]]
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/project" "$stage/out"
tar -C "$source_dir" --exclude=.git --exclude=.godot -cf - . | tar -C "$stage/project" -xf -
cp "$(dirname "$0")/web-preset.cfg" "$stage/project/export_presets.cfg"
run() {
  godot --headless --path "$stage/project" "$@" 2>&1 | tee "$stage/run.log"
  if grep -Eq '^(SCRIPT ERROR|ERROR):' "$stage/run.log"; then return 1; fi
}
run --import
run --quit-after 60
run --export-release Web "$stage/out/index.html"
for suffix in html js wasm pck; do test -s "$stage/out/index.$suffix"; done
mkdir -p "$(dirname "$output")"
mv -T "$stage/out" "$output"
