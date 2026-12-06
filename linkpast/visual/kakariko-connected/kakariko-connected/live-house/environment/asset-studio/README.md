# Kakariko Asset Studio
A private isolated modeling bench. Build from the latest verified browser game using
`node kakariko-connected/live-house/environment/asset-studio/build.mjs`, then run
`node --experimental-vm-modules kakariko-connected/live-house/environment/asset-studio/test.mjs`.
The published game HTML must stay byte-identical to the pinned baseline for this studio release.
Only commit studio source to GitHub, never generated sprite crops, models or boards.

## First study
- Bush: split projected vertical height from ground depth. Reuse the closed mesh, keep its base pivot, compress its depth and raise the crown. Compare side view before considering a global rollout.
- Fence: retain measured center-to-center spacing and reuse the shared posts. Test one raised continuous beam and taller posts. Expose real cut ends only at the two terminal posts; the rail goes through the center post without an overlapping join. The reference controls post spacing, not the proposed extra overhang.
- Door: reuse the arched cottage doorway. Compare the visible heart, latch, board seams and frame against the original crop. This is a visual fit, not an updated live hinge or collider.
- Oak: start with the existing rooted trunk, hold all lower vertices fixed, adjust the canopy shoulder only. Original pixels constrain the visible root silhouette; back roots and true height are interpretations.
- Small and large stones and the five-stone pile are staged as unchanged baselines.

## Upgrade gate
Pick the exact source stamp. Mark the ground contact on the sprite and orient the current model to match. Compare the original projection, side view and top view. Height and placement are separate. Keep consistent palette, pivots and shared asset names. Check the walking/collision impact only in a private test branch after visual approval. Do not replace working world models from the studio.
