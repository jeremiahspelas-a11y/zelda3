# CP022 — door-anchored interior collision candidate

Parent CP021 9e6cad046bbc8d4c7a2109e90c0377abad28b36a. Original V34 index blob 24ee7ba49ca87a110c08c3213555b738ba7711f6 unchanged. Module commit 0d4323e018b332f6d443eef27ecb8db8b0219007.

Source interior registry describes Sweeping Lady / Chicken Lady's House and attached SW annex with bombable east wall. SW cottage association is inferred from this repository geometry/registry, not verified against exact ROM coordinates. The native main room spans 13.6875 x 12.75 units versus exterior 5.58974 x 5.64102. Do not compress furniture or globally scale Link. Candidate preserves native geometry and anchors entrance to exterior at (-6.97,0,10.87179), translation (-2.1575,-0.08,4.49679). Interior overlaps other exterior areas when represented at native scale; renderer must show only active interior while inside, not both maps. If true physical footprint correspondence is required, redesign modular interior at character scale rather than claim fit.

## Executed on actual V34 preprocessed geometry
214 original interior components translated, excluding five static Link reference pieces; 45 obstacle boxes, two floors. Collision module not yet wired to renderer or private runtime.
- Continuous entry from (-6.97,0,11.87179) to (-6.97,0,9.87179), room crossing once; exact reverse returned to start; no elevation change or teleport.
- Three valid off-axis approaches blocked by original exterior wall; inside off-door exit rejected by cutaway wall.
- Closed breakable panel blocked eastward travel; opening permitted travel through partition.
- Original removed set restored to zero; no changes to original exterior.
- Initial invalid off-axis fixture rejected and corrected to verified starting points.
- Doorway path step maximum .075; no guarantee yet for every diagonal, furniture clearance or actual animated character capsule.

## Remaining
Integrate atomic visibility and world/animation bridge, maintain camera settings and continuous character coordinates, test full textured renderer, run corner cases and frame-time tests, then validate real private Android HTTPS delivery. CP018 runtime still unavailable. Tracker 19/27 verified; CP022 is collision candidate evidence, not a new fully accepted milestone. No playable preview or visual test claimed.
