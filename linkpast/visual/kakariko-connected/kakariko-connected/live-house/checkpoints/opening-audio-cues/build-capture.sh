#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
lake=$(realpath "$1")
out=$(realpath -m "$2")
mkdir -p "$out"
python - "$lake" "$out" <<'PY'
import sys
from pathlib import Path
src=Path(sys.argv[1])/'snes/snes.c'
s=src.read_text()
old='snes->apu->inPorts[adr & 0x3] = val;'
assert s.count(old)==1
s=s.replace(old,'extern int trace_port(Snes*,int,int);\n    snes->apu->inPorts[adr & 0x3] = trace_port(snes,adr & 3,val);')
(Path(sys.argv[2])/'observe.c').write_text(s)
PY
mapfile -t files < <(find "$lake/snes" -name '*.c' ! -name snes.c -print | sort)
cc -O3 -I"$lake" -I"$lake/snes" "$here/capture.c" "$out/observe.c" "${files[@]}" -lm -o "$out/capture"
