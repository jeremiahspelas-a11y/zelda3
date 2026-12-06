# Hyrule production contract

## Work in playable increments

Keep one region registry and one player contract across all scenes. Every change starts from the last verified candidate or stable release. Pin the source commit and fixture revisions for the task. Keep the reference map, the approved 3D reconstruction and the engine adapter distinct.

- **ROM is the plan and rulebook.** Build from stitched world coordinates plus tile behavior, exits, warps and room layouts. Separate blocking, one-way edges, shallow/deep water, climbable stairs and toggled walls. A sprite may distinguish assets with the same footprint, but it does not override behavior. Infer and document 3D grade; the original map does not give metric elevation.
- **One Link.** All areas share character model hash, rig, proportions, item slots, controller state and animation library. Use adapters for browser/Godot rather than changing source proportions or replacing character art by area. The animation browser is not evidence that all gameplay actions have been wired.
- **One update to an asset, reused everywhere.** Shared kits for trees, walls, trails, doors, audio and controls. Keep trunk and terrain collision separate from cosmetic changes. Lock placement in the original coordinates; don't jitter anchors for visual variety.
- **Physical traversal, explicit progression.** Test boundaries both ways and wrong-way ledges. Room and warp arrival positions use exact portal IDs, not screenshot adjacency. Stable game-wide flags use meaningful IDs (world, native area or room, item/reward), with explicit save version. Give a reward once, write the flag before the transition, and test leaving/reloading with the flag intact.
- **Verify and report.** Compile the emitted GLSL, exercise canonical controller/actor moves, repeat gate crossings and affected end-to-end routes, then verify visual seams. Check real Android touch, loading, UI scale, and performance separately. Record handset, viewport, tested path and known limitations. Never count a reference-only screen as playable or report desktop as an Android hardware test.

## Per-module handoff

Record native screen/room IDs, coordinate registration, explicit joins, occupied cells and exceptions, asset kit revision, progression prerequisites/output flags, exact test commands, playable route and the previous release ID. Working areas may be reference-only, terrain-playable, progression-playable, or release-reviewed. Record the stage per feature; a single word like “done” obscures missing systems.

## Release protocol

Run `bash kakariko-connected/live-house/check-module.sh`. The final production gate checks that the approved baseline map registration, reference crops, routes, tree anchors, character profile, gear binaries and rig have not drifted. The lock is additive. A deliberate replacement must be documented, diffed against the previous lock, and reviewed rather than regenerated to silence a failed check. Candidate snapshot command: `python kakariko-connected/release/production-gate.py --snapshot <new-file>`. Run the complete suite and mobile/visual review before recording a revised accepted lock. Candidate verification is not deployment.

The first lock comes from the published Grove Terrace build. Neither the command nor the proof page deploys code or changes a repo. Deploy only the intended owner-only candidate, verify the returned URL, and preserve the stable release as a rollback point. The build can use the owner's ROM-derived material privately; never put the ROM or extracted binaries in a public branch.
