#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="$(realpath "${1:?gltfpack executable}")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 "$here/make-fixture.py" "$tmp/original.glb"
before=$(sha256sum "$tmp/original.glb")
node "$here/optimize-static.mjs" "$bin" "$tmp/original.glb" "$tmp/optimized.glb" 0.50
test "$before" = "$(sha256sum "$tmp/original.glb")"
python3 - "$tmp/optimized.glb.report.json" <<'PY'
import json,sys
r=json.load(open(sys.argv[1]))
assert r["structuralGate"]=="passed"
assert r["trianglesBefore"]==1152
assert 0<r["trianglesAfter"]<r["trianglesBefore"],r
assert r["productionApproved"] is False
print("CP033_MESHOPT_SMOKE_PASS",r)
PY
