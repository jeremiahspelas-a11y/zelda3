# Uncle equipment
Run `blender -b -P build_uncle_gear.py -- output-dir`. Outputs two dependency-free GLBs and a Blender master. Copy the two GLBs and `gear-preview.html` (as index.html) to the private `connected-village/uncle-equipment/` directory for preview. The viewer uses the already-vendored Three.js and GLTFLoader.

- SwordGrip sits in the palm, blade +Y in glTF. ShieldForearm sits between two vertical strap arches, with the face +Z and the straps toward −Z. Fit prop transforms to the actual rig, not drawn image coordinates; the reference as pictured puts the sword to the viewer's right. Do not derive bone handedness from a mirrored image.
- Verify a closed grip, forearm under both straps, shield away from the torso, and clearance through the doorway across idle, walk and turn. Props are separate scene objects so they can be animated or handed over. The character GLB was unavailable; no bone binding or character integration has been claimed.
- Keep the house gameplay route and prop preview separate. The sprite reference is not a selectable gameplay terrain on the direct house route.
