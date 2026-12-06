# Young Link integration checkpoint 019

Parent: Kakariko V34 index.html blob 24ee7ba49ca87a110c08c3213555b738ba7711f6 (unchanged).
Character runtime: checkpoint 018 SHA-256 a607bcaca4a78fd9e2a75ba900a3bdea7ef32a456a2f49a7974a878a18e0d9eb.
Candidate only; no public deployment or new Nintendo asset bytes.

## Actual tests
- Executed V34's original V32/V34 geometry repairs and walkWorld builder over 2,097 original parts, using the WebGL overlay omission rule: 1,588 ground triangles, 558 solid blockers, 23 omitted overlay parts.
- 15,625 grid samples: 10,582 walkable, 4,563 blocked, 480 without ground.
- Six straight routes from (3,0,-3) stopped at existing colliders.
- Nine exterior door meshes: eight have positive headroom for the 1.1624195-unit equipped idle extent at provisional scale 1.0. North annex door height 1.00487; negative headroom 0.15755. All nine tested entry points blocked by current wall colliders.
- Chromium software-path isolated original middle cottage wall/ground fixture: actual character produced 5,172 vertices / 1,724 triangles, 14 material groups, finite buffers, 240 changed animation frames; wall stop at z=5.0105, velocity 0, armed idle; retreat z=4.27855; 2 mm sampled boot clearance; no JS errors. Not a full village browser run.
- V34 patch anchors all matched uniquely; complete patched script and loader script parsed successfully. Original index blob verified unchanged on candidate branch.

## Status
19/27 tracked milestones; scale and collision compatibility audit complete for provisional cottage scale. Full rendering not counted complete. The host adapter consumes actual animated geometry but samples texture colors per vertex, not full UV textures. Candidate loader is local-private runtime only and verifies exact runtime hash before execution. It is not a hosted viewer and has not been tested end-to-end with the full village.

## Next acceptance gates
1. Render actual private runtime and complete original V34 scene together with unchanged camera; verify full UV textures and depth/occlusion.
2. Resolve exterior doorway collision and seamless interior handoff without replacing original architecture; north annex scale must be corrected locally, not by shrinking Link globally.
3. Verify interactive private HTTPS Android delivery. No files as a substitute for viewer. No new Nintendo asset redistribution.
