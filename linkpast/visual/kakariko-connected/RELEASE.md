# Sprite-fit bushes and stone props

- Build one faithful model per original Map16 sprite family: green and dry bushes, light/dark small rock and large boulder, plus the five-stone pile. Recover contours and surface colors from the registered original pixel crops, model the unseen depth, and keep each mesh closed with the ground pivot centered on the stamp.
- Attach visuals to 951 exact shapes across the Light World. Swap models without touching native blocker bytes or the live Kakariko cuttable bush objects and physical anchors. Keep authored Smithy positions and use one five-stone mesh over the original four-cell-group layout.
- Use the private 3D comparison for all seven meshes and the matching Blender/GLB assets. Use `?props=classic` in the existing game for the prior visuals. Model topology, native field and runtime movement regression tested; actual Android hardware not verified. No new cut/lift behavior was added.
