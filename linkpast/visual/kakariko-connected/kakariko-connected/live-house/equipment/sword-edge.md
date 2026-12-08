# Link held-sword edge alignment

Attach the new module and edited actor at the same relative paths in the private preview and any source-only package:
- `dist/connected-village/young/actor.js`
- `dist/connected-village/young/sword-edge.js`

If deployed over an existing cached actor, bump the actor query tag in the preview HTML. The new module's URL was not previously used. No asset binaries are new. Do not put the private ROM/rendered copyrighted references in a public source package.

Run `node live-house/equipment/sword-edge-test.mjs` on a local checkout with the original private Link GLB present. The test uses the real 21-bone skin data, original Three.js clips, and frame sampling. It does not render a physical device view or claim changed physics. The animated grip, actual blade's longitudinal line, imported timeline, chests/props, collisions, hit window, shield, sheath and hilt on the back remain untouched. The edge of the held blade rolls around the same length axis, aligned to the native projected tip trajectory (vertical attack, two separate horizontal arcs, mixed/jump trajectory and spin). Thrust uses the point directly and keeps the source mount. Visual smoothing is suppressed in weak/axial motion and at clip boundaries. Target outcome hit/block/miss remains the responsibility of the separate encounter logic at the existing contact cue.
