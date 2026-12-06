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
| Kakariko baseline | Original village, authored proportions, native reference points, modular kit and sprite-fit cuttable bushes | Audit ordinary wooden fence runs for consistency; verify gaps and unchanged collision per run |
| Light World sprite-fit props | 951 certified placements (816 green/dry bushes, 127 small/large stones, 8 piles); seven closed palette-sampled meshes, same original collision, classic visual switch, private Blender review | Android performance test; cutting and lifting only where already implemented |
| Light World terrain | 64 registered screens share one terrain/collision lattice; original sprite underlay available | Authored props, elevations, entrances, playable traversal and Android coverage vary by screen |
| Castle bridge and moat (27/28/35/36) | Verified short stone parapets on the south bridge and supported blue terrace; Kakariko east–west wood kit at matched moat/courtyard footprints | Interior progression and story-state gate; do not replace stone or iron with wooden kit |
| Castle West garden (27) | 62 prop annotations; 17 passable flowers; 13 exact Kakariko bush mesh instances at original anchors; matching wood fence; two oaks share a traced, centered 3D root profile; two seeded oaks share a closed eight-root shell and matching Link collision; archive preserves the earlier root layout; original-sprite bush study | Device playtest; bush cutting/lifting behavior not added here |
| Castle East (28) | Annotated original foliage; reused exact meshes at 66 bush and two oak anchors; replaced only the oak-owned blockers with fitted tree collision | Matched the original east wood-fence runs into screens 29 and 36. Pale ground ornaments and device play remain open. |
| Sanctuary (19) and mountain passage | First exterior/connected passage passes | Native interiors, reliable transition tests and device review |
| Western Well (24) | Running ledge drop and original exit | Original bombable Heart Piece behavior and device review |

| Castle East Bridge (29) | Native plank span and wooden rails modeled, river continuous underneath | Android playtest; roadside prop detailing |
| Moundlands (37) | All 19 exact mound stamps fitted with one reusable earthen model; verifies a walkable seam to screen 29 | Android playtest; native sign and enemies remain separate |
| Graveyard and South Bend (20/21) | Matched wood posts and rails on both sides of the screen border without moving passability | Graveyard stones and cave route |
| Uncle’s Estate East (44) | Original post run (including diagonal) and 20 flowers use the Kakariko kit | House and its terrain tiers |
| Eastern Ruins Bridge and Ridge (45/46) | Low stone bridge, six repeated carved pillars, 67 flowers; shared water and continuous bank shading | Trace the first compound terrace and stair pair next; Android pending |
| Smithy (34) | Vertical bank from the original toe around the creek, rounded rim, both plan diagonals; shared mesh and collision edge, flush upper floor with no protrusion, and a momentum-based approach to the original well; stairs retained in a rock cut; house and porch shifted to remove the projected rock depth; upper fence seated at the lip, with fitted root-level prop collision | Android playtest |

## Asset Studio (side track)

Private review first, with the exact source sprite beside the existing mesh and an isolated candidate. Bush height is distinct from depth; use side and top to check. Fence, cottage doorway, and eight-root oak have separate trials. Stones are staged as baselines. No studio trial is in the live Light World.

## Queued after the current screen

1. Begin with the Eastern Ruins compound’s first stair pair (38/45): verify both landings and native open path before raising another terrace. Iterate through one adjacent Light World screen at a time; reuse verified gates and keep shared seams exact. Reuse each identifiable tree sprite’s registered base outline and tapered root mesh; do not fit unrelated species to one stencil.
2. Audit ordinary wooden fence families, one confirmed run at a time. Keep hedge, stone and iron shapes separate where source differs.
3. Connect real interiors at matching native endpoints, then refine interaction and progression. Pass reusable contracts and acceptance tests to the Godot lane.
4. Keep device verification separate from desktop testing, including two-thumb play, frame pacing, nearby walls and camera occlusion.
