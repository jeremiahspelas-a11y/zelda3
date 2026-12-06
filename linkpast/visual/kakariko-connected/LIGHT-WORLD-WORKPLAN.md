# Light World 3D work plan

**One playable chunk at a time.** Kakariko is the asset and scale reference; the stitched SNES map, original collision, and native entrances are the placement reference. GitHub holds this checklist and each checkpoint; the private preview holds the playable release. These are different from native Godot implementation.

## Repeat for each screen

- [ ] **Register:** Identify the screen and native owner. Pin the same sprite, collision overlay, nearby joins and portals. Check area notes for what the sprite depicts, not for numerical height.
- [ ] **Mark every footprint before modeling:** Label terrain boundaries, props and openings. Annotate ground-contact center or base outline, rotation, occupied cells and native interaction. Use pixels for identity, ROM rules for behavior. Mark hidden bases, unknown elevations, and mismatches for review instead of guessing.
- [ ] **Check the existing kit:** Mark each asset as exact reuse, fit of reuse, new, or unresolved. For exact reuse compare mesh, scale, palette and shader. Keep platform-specific behaviors separate. Match walls, fences and connector ends by family; don't close unverified gaps.
- [ ] **Build into the current world:** Preserve neighbors and existing native collision, water/ledge direction and exits. Add geometry only where there is evidence. Fit height from connected planes, drop direction, stair/door pairs and existing scale, not pixel color.
- [ ] **Verify:** Compare the full before/after overlay, source silhouette from the base, entry/exit and neighboring seams. Run the full scoped gate, compare native bytes, then inspect 3D. Record browser and real Android separately. Don't mark a chunk final if Android or native behavior is still unverified.
- [ ] **Ship and resume:** Record the area/claim, test results, exact branch and private deployment, rollback point, and next smallest step here and in the release notes. Give Jeremiah one playtest link and a short done/next/untested summary. Keep ROMs, extracted assets and built packages off GitHub.

## Progress ledger

| Area | Done | Open |
| --- | --- | --- |
| Kakariko baseline | Original village, authored proportions, native reference points and modular kit | Audit ordinary wooden fence runs for consistency; verify gaps and unchanged collision per run |
| Light World terrain | 64 registered screens share one terrain/collision lattice; original sprite underlay available | Authored props, elevations, entrances, playable traversal and Android coverage vary by screen |
| Castle bridge and moat (27/28/35/36) | Verified short north–south stone parapets; Kakariko east–west wood kit at matched moat/courtyard footprints | Interior progression and story-state gate; do not replace stone or iron with wooden kit |
| Castle West garden (27) | 62 prop annotations; 17 passable flowers; 13 exact Kakariko bush mesh instances at original anchors; matching wood fence; two oaks share a traced, centered 3D root profile; optional two seeded oaks sharing one sprite-width umbrella crown template, wide taper, a layered rounded cap, and a joined mesh for three traced front and five inferred rear roots and original-sprite bush study; unchanged native field | Device playtest; bush cutting/lifting behavior not added here |
| Castle East (28) | Annotated original foliage; reused exact assets at 66 bush and two oak anchors; kept original collision | **Next:** match the east boundary fence and pale ground ornaments from original tile pairs, then verify the terrain joins and test on Android. |
| Sanctuary (19) and mountain passage | First exterior/connected passage passes | Native interiors, reliable transition tests and device review |
| Western Well (24) | Running ledge drop and original exit | Original bombable Heart Piece behavior and device review |

## Queued after the current screen

1. Iterate through one adjacent Light World screen at a time; reuse verified gates and keep shared seams exact. Reuse each identifiable tree sprite’s registered base outline and tapered root mesh; do not fit unrelated species to one stencil.
2. Audit ordinary wooden fence families, one confirmed run at a time. Keep hedge, stone and iron shapes separate where source differs.
3. Connect real interiors at matching native endpoints, then refine interaction and progression. Pass reusable contracts and acceptance tests to the Godot lane.
4. Keep device verification separate from desktop testing, including two-thumb play, frame pacing, nearby walls and camera occlusion.
