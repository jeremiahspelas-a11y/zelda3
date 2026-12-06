# Checkpoint 021 — source-derived doorway approaches

Parent: CP020 commit 12ae8b2ea1546293f435f2af7ce3b93155991b59.
V34 source blob 24ee7ba49ca87a110c08c3213555b738ba7711f6, unchanged. Host adapter commit 9309b18e924295aeffd1e7c15fab58664abca492.

Implemented a reusable, source-derived nine-door registry, exterior approach detection, actual collider-height clearance audit and explorer status reporting. Closed by default; no unverified interior placement, no global collision disable, no camera or architecture changes. CP020 UV candidate retained.

## Executed tests
Original V34 preprocessing and collision code executed, 2097 parts, 1588 ground triangles and 558 blockers. Eight of nine approaches detected with intact vegetation. East lower cottage is blocked by cuttable bush 113; temporarily removing bushes 113 and 114 (parts 452 and 453) in the test's removal set yielded nine detected approaches and nine successful stops at their respective wall colliders. No permanent vegetation removal. 36/36 off-axis, inside, too-high and distant negative cases rejected. All patch anchors matched and village/loader scripts parsed.

Door clearance against current collision capsule H=1.35 (not the shorter 1.1624 visual extent): north annex -0.34513, west cottage +0.186, east cottage +0.218, SW cottage +0.506, middle cottage +0.202, east lower cottage +0.218, south hall +0.522, south shed -0.118, forest shed -0.118 map units. These are bounding-box checks, not verified arch clearance. Do not globally shrink Link; local repair of three openings or validated pose-dependent capsule needed.

## Remaining
Private CP018 runtime (exact hash in CP020) not recovered; no actual GPU/Android test. Existing interior assets include a single Sweeping Lady cutaway; their world placement must be verified before use. Do not clone that interior to all houses. Next: align verified interior floor and entrance threshold with one exterior doorway, generate bounded wall aperture and local collision shell, maintain original camera, hide exterior and roof as needed, test walking both directions and off-door rejection. Keep all other doors closed until their interiors are connected. Preserve original V34 index.
Tracker remains 19/27 verified overall; CP020/021 candidate implementation not a completed milestone. No hosted viewer delivered.
