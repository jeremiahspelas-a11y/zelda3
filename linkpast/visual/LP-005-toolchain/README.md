# LP-005: Dot 3D visual toolchain check

This is an original two-joint test shape, **not Link** and not a second compiler. It verifies the export/preview path while the shared schema and the rigged candidate are pending. No ROM, sprites, or other game assets are included.

1. From this directory run `blender -b -t 3 --python-exit-code 1 --python probe.py -- out`. It creates a native `.blend`, an animated GLB, and checks visible deformation on reimport.
2. Copy `index.html` to `out/`. Install Three.js with `npm install --no-save --no-package-lock three@0.180.0`; copy `three.module.min.js` and `three.core.min.js` from `node_modules/three/build/` into `out/vendor/`. Copy `examples/jsm/loaders/GLTFLoader.js` and `examples/jsm/controls/OrbitControls.js` into `out/vendor/`, then copy `examples/jsm/utils/BufferGeometryUtils.js` into `out/utils/` (all relative to `node_modules/three/`).
3. Run `python3 -m http.server 4173 --directory out`. Open localhost:4173, wait for “Rigged Blender export loaded,” then orbit or pause/play the bend. The committed `probe.glb` and `probe.blend` are the actual checked exports; use them instead of regenerating to reproduce the exact reviewed input.

## Next visual pass
Start with four rotations at rest and inspect sword/shield anchors during motion. The fixture uses a left sword and right shield, Y up and +Z forward. Keep anchors and skeleton intact; shape the cap/hair, head and ears, tunic, hands and boots in silhouette first, then check sleeve/boot deformation and texture readability. Compare at thumbnail gameplay size as well as up close. Do not claim fidelity against ROM pixels before the original frames can be verified. Do not replace Kakariko, approve an unreviewed branch, or implement another agent’s compiler.
