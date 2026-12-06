# Connected Kakariko playable map: piece tracker

Keep one coordinate system and the existing camera/game. Art modules are independently authored from native maps, not generic scenery pasted into every screen. Do not replace rooms that already work to fix outdoor blending.

| Piece | Status | Acceptance |
| --- | --- | --- |
| Village and Sweeper cottage | Playable, preserved | Original doorway and in-place cutaway, no camera reset; prop maps, colliders and outlines remain |
| Maze 40 | First art pass published | Source-derived fences and trees, authored rock and path textures, native collisions |
| South Annex 41 | First art pass published | Native roof silhouettes, four fitted doorway approaches across 40/41, shared elevation and roof, stairs, connected native trails |
| Smithy 34 | ROM elevation pass published | Two-way stairs, one tested south drop, village grade, water footprint, cave portal |
| Fortune Teller 17 | Next | Keep native terraced approach, anchor facade, align along village and Lost Woods edges |
| Lost Woods outskirts 16 | Waiting | Distinct native groves and both entrances, fit heights and path shoulders without a false crossing |
| Full seam audit | Waiting | Check every edge and camera angle, no material gaps, replay seven two-way crossings, add phone playtest |
| Remaining physical interiors | Waiting | Match actual building envelopes/doors, not centered room sheets; use cottage as the acceptance template |

Latest owner-only source: 4d3dd32decbe3f7f85e09e191d6c408fb606c7da. Annex test start /connected-village/?trail=33-41-0. Maze-to-Annex test start /connected-village/?trail=40-41-0. The painted source ground is retained via ground=pixels. The procedural terrain reuses a single height sample for render and walking, with continuous constraints on both tested Annex trails. The shared Angry Bros ridge at x=0 and fitted door anchors are tested in emitted geometry. Max Maze-to-Annex contour mismatch along the measured shared edge, excluding the first 1.25 m at the three-screen corner, is below 1e-8 m. Chrome verified the Annex north crossing and Library facade; Android is untested. The remaining buildings still use their existing room loading on entry.

Newest published piece is now the Smithy elevation pass (733898a38417bf30a9cbfc15a9207fc222b1653e). See elevation/METHOD.md for decoded evidence, inferred heights, repeatable acceptance gates and remaining mechanics. The prior Annex commit is the pre-Smithy checkpoint, not the current site.

Use the combined retail sprite reference at /connected-village/?atlas=1 for remaining area-by-area authoring. The original twelve adjacent submaps are stitched in a single coordinate system; see atlas/README.md. Do not create walk links to another tile merely because it is shown as context.

Whole-overworld context is now available in the same build at ?atlas=world and ?atlas=dark. Use the full atlases to establish cross-region adjacency, the regional atlas for current geometric registration, and ROM tile behavior for collision and elevation. The full map is a reference, not a new playable scene.

Shared-environment pass: the original green Kakariko tree asset now serves all five attached screens (142 instances), with native footprints, shared height sampling, and spacing checks across joins. Screens 16/17 now use the established ground-material kit instead of the baked sprite color at ground level. Northern facades and remaining habitat props are still the previous blockouts. Advance one area at a time, using this same asset vocabulary.

Eastern expansion: Northern Pond 18 and West Woods 26 are playable. The verified ROM openings create two east trails from the Fortune Teller approach to the Pond and two south trails from the Pond to West Woods. Kakariko/Smithy cannot shortcut into West Woods; they only touch in plan view. Heights are inferred from the water footprint. Existing scenery kit is reused; water blocks walking and the pond ladder is visual only. The Grove remains map-only. The next expansion should validate Sanctuary or the Death Mountain Gateway from the Pond rather than open crossings just because atlas cells touch.

## Haunted Grove: native western approach

Screen 42 is built from the same stitched visual atlas, original ROM behavior grid and existing outdoor kit. The South Annex connects at the only approved 41→42 trail (world X=32, Z=57), with the same terrain edge vertices and world-space grass/path material. Added the compact thick-trunk tree kit at matched grove sprites and a native-blocking stump at the clearing landmark. The west entrance reaches the southwest branch (171 foot-traversable native cells), not the main clearing. The source forest wall is not cut to fake a shortcut. The south loop through screen 50 remains a later module and is not yet traversable. Gate verification includes both travel directions, edge rejection outside the native strip, and retained portal behavior.

## Haunted Terrace closes the Grove loop

Screen 50 is stitched directly beneath screen 42 using the registered Light World ROM crop and two independent 8-pixel walkability strips. The southwest approach now leads south into the new terrace, across the forest trail, and north into the Grove clearing. Terrace ground uses the old forest/soil kit and an inferred escarpment; the north edge samples the exact existing Grove edge. Tests exercise both directions of fourteen gates, off-path rejection, then navigate the complete 42→50→42 route using the same movement function as the game. No teleport or blocked-tile exceptions are involved in the route. Untested neighboring sectors stay closed.
