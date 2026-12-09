# One-shot opening and practical door performance
Apply on top of `grounded-opening` in the existing assembled Light World. The overhead camera moves continuously to the rear corner behind Link's pillow, then drifts toward the doorway without cuts during the staging, talk, and exit. Reduced Motion holds a static rear-corner view.

Uncle turns with a step, walks around the room, lowers at the existing door's real latch height, grabs the latch with his free right hand (shield still strapped on), pulls the leaf partway, releases it and walks through only after it is clear. He then turns outside and walks out of view. The physical door stays open and can be operated as usual when control returns. Replay shuts it and resets the same timeline. No dialogue, save or ROM asset is overwritten.

The same outdoor storm is visible past the sill only, with world-space rain clipping, exterior-only grading, distant lightning, and a crossfade from muffled to outdoor rain. Depth-tested rain does not enter the room. The existing storm carries on in gameplay.

Run `node checkpoints/continuous-opening-shot/test.mjs` for true hinge/pose verification against the installed door mesh and rig, portrait and landscape coverage, continuity, and path and threshold checks. Run `python checkpoints/continuous-opening-shot/porch-gpu.py dist/connected-village` to check the rendered rain clip in GLES 2. These are not a phone playthrough.
