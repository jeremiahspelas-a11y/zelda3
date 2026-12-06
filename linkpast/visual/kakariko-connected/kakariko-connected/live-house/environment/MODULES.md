# Evidence-backed modular environment kit

The atlas is a registered source, not a 3D heightmap. Do not use a pixel color by itself to assign a mesh or collision. Use this record for each new piece:

| Field | What to record |
| --- | --- |
| Native owner and member screens | Which domain owns the structure and why edges must join. Default to a single render screen. |
| Roles | Which bands are walkable surfaces, low protection, tall structure, water, thresholds, or decoration. Name roles before creating the mesh. |
| Registered anchors | Ground contact, facing, run across the source grid, footprint and shared edge or entrance. Do not use the center of a 2.5D canopy or roof as ground contact. |
| Evidence | SNES wiki context; original atlas pixels; ROM collision and room/portal IDs; fitted or unresolved 3D decisions. |
| Kit and overrides | Existing reusable asset first. Pass per-instance dimensions, palette, orientation and fitted height as data; do not clone an entire chunk. |
| Verification | Test both sides of every seam, expected permitted and blocked moves, geometry above water when applicable, and unchanged unrelated fields. Separate automated, visual and phone verification. |

## Straight bridge example

Use `drawBridgeKit(plan, ground, put)` in `bridge-kit.js`. A bridge plan names the longitudinal axis, run, deck limits, both parapet bands, wet channel under the bridge, cap height, course length and visible deck thickness. The same prototype works north–south or east–west; the test rotates it without importing another mesh. Do not use these dimensions or colors for a different bridge until its own sprite and native cells are matched.

The Castle trial has a six-unit walkable lane, two one-unit stone parapet bands, a ten-unit run, a 0.46-unit fitted parapet height, and a separate water surface. Existing terrain supports the deck. The gatehouse is a different kit, not a continuation of the rail height. A closed gate remains closed; the bridge cannot create a route through it.
