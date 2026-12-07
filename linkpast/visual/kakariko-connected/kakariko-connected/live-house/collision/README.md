# Collision-led placement

The US retail ROM overworld decompresses Map32 → Map16 → Map8. Each background subtile has an 8×8 px collision attribute. The connected game registers these at 16 px per scene unit (0.5 unit per behavior tile), on the same origin and axes as the combined sprite map. The ROM provides plan coordinates and behavior, not 3D elevations; use the remake's walkable terrain height for object bases.

First applied class: all 169 16×16 bush sprites within village screens 24/25/32/33. Each must be an exact original sprite match and have four 0x50 behavior cells. Reused the existing 158 individual meshes and 11 instances of the same kit. Each collision box uses the original one-unit square and the same part ID as its render mesh; removing the bush clears that collider. The renderer retains its usual player radius and vertical checks.

Native Collision view compares documented original codes to the current 3D center probe in the core village. Transparent/unclassified tiles aren't guaranteed walkable. Ledges, slopes, diagonals, stairs, water, and tool-dependent behavior must not be flattened into a generic wall. Three surveyed hedge tips (11, 20, 21) now end at their ROM Map16 0x3e7 cap, leaving the exact two-bush interruptions playable when cut. Six bush tiles still hit one of three more complex hedge corners (listed below); their verified bush placement remains unchanged. The overlay spans 12 screens; object replacement only affects the four core village quadrants. Read the selected outline next to the underlying sprite, identify the asset's actual base, derive its dimensions from the original footprint, and verify adjacent paths and entrances before porting the next object class.

Original movement semantics: https://github.com/snesrev/zelda3/blob/master/src/tile_detect.c

## Hedge reconciliation queue (world X, Z)

Boundary review: legacy review only; the verified bush remains at its native anchor when corresponding hedge geometry differs.

| Hedge | Native bush centers that still hit it |
|---|---|
| 13 | (-5.5, 12.5), (-5.5, 13.5) |
| 17 | (3.5, 17.5), (3.5, 18.5) |
| 18 | (18.5, 17.5), (18.5, 18.5) |
