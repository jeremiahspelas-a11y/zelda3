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

## Post-and-rail fence example

Match the two native tile words for a visible post independently from the two words for the rail between posts. The shared Kakariko kit uses post-foot offsets of 4 px across and 13 px down within a matched stamp. Pass another area's registered local pixels, verified spans and ground sampler to the exact same emitter. No new gameplay geometry or camera movement is implied by a fence match.

Render complete joins only between confirmed posts. Where the source has a terminal rail, end it at the last verified tile boundary. Do not fill a bridge entrance, the original scenery gap, or an occluded connection just because a collider continues. Mark those three categories on the source overlay (post, complete rail, terminal rail) before promoting the asset.

## Annotate before choosing an asset

For a screen pass, create a registered annotation first: feature class, source ground point or surface bounds, native behavior, and an asset decision (reuse, new module, or review). Use sprite art to distinguish flowers from bits of grass or paving ornament, and ROM data to distinguish passable decoration from a cuttable bush or a solid hedge. The renderer should consume the approved anchors rather than rescan or scatter props.

The preferred ordinary wood fence is the Kakariko post-and-rail kit. Hill maze, Castle moat banks, and the verified west Castle courtyard now use it. Inventory and compare the other baked village and regional wooden variants before migrating their meshes; keep their verified spans, gaps and collision. Stone parapets and iron gates deliberately stay separate.

Use `bush-kit.js` for the exact visible Kakariko village cuttable-bush mesh variants, not the generic low shrub. Anchor each unscaled translated mesh at the registered native bush base. Placement alone does not add cut or lift behavior.
