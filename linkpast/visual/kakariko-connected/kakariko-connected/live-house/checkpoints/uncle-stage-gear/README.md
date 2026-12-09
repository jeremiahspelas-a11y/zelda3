# Existing-engine Uncle staging

Apply `uncle-actor.patch` from the checkout root, or copy the staged `uncle_actor.js` over `dist/connected-village/uncle-equipment/uncle_actor.js`.

The existing `importUncle()` renderer accepts its unchanged draw signature and optional `spot.stage`. During the opening keep the stage set continuously, including walking, so the opening's corrected floor placement remains active. Outside the opening the prior renderer and collapsed cellar pose are preserved.

- `stage.seated`: 1 at the chair, 0 upright. Supply `stage.seatY` as the world-space top of the seat. Player timeline controls easing.
- `stage.sword` and `stage.shield`: world-space socket poses with `{x,y,z,yaw,reach,taken}`. A mark can be omitted if its prop should stay equipped. Rotate yaw so the prop's broad +Z side points into the room. An east wall needs −π/2.
- Approach a marked socket before starting reach; actual upper+lower arm span is only around .21 world units. Raise `reach` 0→1, set `taken` at 1, hold the location on that cue, then ease reach down to 0 to settle into the existing carry grip.
- There is only one sword and one shield scene node; both retain original imported geometry/materials. The pose temporarily reparents each while fixed to the wall or blending off the hook.

Run `node checkpoints/uncle-stage-gear/test.mjs` under Node 22.15+ or 24+. This checks real private GLB rig, standing-to-sitting leg articulation and unchanged bone lengths, fixed world-space props, continuous transfer and restored fallen draw/equipment hide via `importUncle`. It stubs the WebGL/image surface, so the independent browser/Android verification must take place in the parent opening integration pass.
