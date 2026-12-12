#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
python3 "$here/stage.py" --validate-only
godot --headless --path "$here/lab" --import
log=$(mktemp)
trap 'rm -f "$log"' EXIT
godot --headless --path "$here/lab" --quit-after 600 2>&1 | tee "$log"
grep -q 'CP031_RESULT navigation=true collision=true' "$log"
if grep -Eq '^(SCRIPT ERROR|ERROR):' "$log"; then exit 1; fi
