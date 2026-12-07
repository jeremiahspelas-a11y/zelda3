#!/usr/bin/env bash
# Prepublication gate; no remote writes. Visual sign-off remains separate.
set -euo pipefail
cd "$(dirname "$0")/../.."
python kakariko-connected/live-house/patch.py
python kakariko-connected/live-house/evidence/build.py
node kakariko-connected/live-house/evidence/test.mjs
python kakariko-connected/live-house/evidence/gate.py
python kakariko-connected/live-house/evidence/gate_test.py
if [ "$#" -gt 0 ]; then python kakariko-connected/live-house/evidence/gate.py "$@"; fi
python kakariko-connected/live-house/shader-smoke.py
node kakariko-connected/atlas/verify-world.mjs
node kakariko-connected/live-house/environment/smithy-props-test.mjs
node kakariko-connected/live-house/environment/rom-props-test.mjs
node kakariko-connected/live-house/environment/approved-assets-test.mjs
node kakariko-connected/live-house/environment/native-tree-stem-test.mjs
node kakariko-connected/live-house/overworld/world-buildings-test.mjs
node kakariko-connected/live-house/overworld/ornament-test.mjs
node kakariko-connected/live-house/overworld/cottage-shell-test.mjs
node kakariko-connected/live-house/rom-drop-test.mjs
node kakariko-connected/live-house/combat/sword-variation-test.mjs
python kakariko-connected/live-house/prop_interaction_test.py kakariko-reference/private-site/dist/connected-village
node kakariko-connected/live-house/environment/smithy-water-test.mjs
node kakariko-connected/live-house/edge-test.mjs
node kakariko-connected/live-house/test.mjs
node kakariko-connected/live-house/play/follow-camera-test.mjs
node kakariko-connected/live-house/collision/test.mjs
node kakariko-connected/live-house/well/test.mjs
node kakariko-connected/live-house/overworld/test.mjs
node kakariko-connected/live-house/overworld/terrain-tree-test.mjs
node kakariko-connected/live-house/overworld/radial-oak-test.mjs
node kakariko-connected/live-house/overworld/oak-collision-test.mjs
node kakariko-connected/live-house/overworld/rose-hedges-test.mjs
node kakariko-connected/live-house/overworld/orange-caps-test.mjs
node kakariko-connected/live-house/overworld/east-pocket-test.mjs
node kakariko-connected/live-house/overworld/castle-rooms-test.mjs
python kakariko-connected/live-house/overworld/castle-assembly-audit.py
node kakariko-connected/live-house/overworld/castle-vestibule-test.mjs
node kakariko-connected/live-house/overworld/castle-upper-test.mjs
node kakariko-connected/live-house/overworld/castle-exterior-test.mjs
node kakariko-connected/live-house/overworld/castle-footprints-test.mjs
node kakariko-connected/live-house/overworld/castle-rampart-width-test.mjs
node kakariko-connected/live-house/overworld/stitched-atlas-test.mjs
node kakariko-connected/live-house/play/world-launch-test.mjs
node kakariko-connected/live-house/play/world-flight-test.mjs
node kakariko-connected/live-house/play/world-culling-test.mjs
node kakariko-connected/live-house/play/world-culling-runtime-test.mjs
node kakariko-connected/live-house/overworld/waterfall-test.mjs
node kakariko-connected/live-house/overworld/link-yard-fence-test.mjs
node kakariko-connected/live-house/evidence/portal-route-audit.mjs
node kakariko-connected/live-house/overworld/courtyard-test.mjs
node kakariko-connected/live-house/overworld/terrace-test.mjs
node kakariko-connected/live-house/overworld/masonry-test.mjs
node kakariko-connected/live-house/overworld/bridge-test.mjs
node kakariko-connected/live-house/overworld/moat-fence-test.mjs
node kakariko-connected/live-house/overworld/botany-test.mjs
node kakariko-connected/live-house/overworld/east-garden-test.mjs
node kakariko-connected/live-house/overworld/east-expansion-test.mjs
node kakariko-connected/live-house/overworld/east-routes-test.mjs
node kakariko-connected/live-house/underlay/test.mjs
node kakariko-connected/live-house/underlay/terrain-test.mjs
node kakariko-connected/live-house/underlay/castle-ground-test.mjs
node kakariko-connected/live-house/map-editor/test.mjs
node --test kakariko-connected/live-house/rom_music/test.mjs
node kakariko-connected/live-house/combat/test.mjs
node young-link-import/web/equipment-test.mjs
node young-link-import/web/actor-smoke.mjs
node young-link-import/web/prop-actor-smoke.mjs
node young-link-import/web/sword-actor-smoke.mjs
node kakariko-connected/live-house/environment/village-trees-test.mjs
python kakariko-connected/release/production-gate.py --board
printf '\nData and movement gates passed. Inspect the changed module in browser and approve the appearance before publishing.\n'
