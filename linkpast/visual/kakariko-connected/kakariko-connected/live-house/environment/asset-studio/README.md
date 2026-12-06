# Kakariko Asset Studio
A private isolated modeling bench. Build from the latest verified browser game using
`node kakariko-connected/live-house/environment/asset-studio/build.mjs`, then run
`node --experimental-vm-modules kakariko-connected/live-house/environment/asset-studio/test.mjs`.
The published game HTML must stay byte-identical to the pinned baseline for this studio release.
Only commit studio source to GitHub, never generated sprite crops, models or boards.

## First study
- Bush: split projected vertical height from ground depth. Read the original 16×16 stamp at build time. Trace the green outline and its four directional lobes; sample its dark/green/light pattern into the surface colors. Private visual reference study: four pointed primary leaves at the crown, four smaller diagonal leaves between them, and 34 staggered leaves sweeping down. Use only the two original sprite greens as sRGB base colors; lighting supplies the depth. Use closed, thick curved blades with raised midribs and shaded veins, batched into one draw over the sprite-fit cushion. Bush-only height control goes to 200%. Compare side view before considering a global rollout.
- Fence: retain measured center-to-center spacing and reuse the shared posts. Test the single visible rail in the exact fence crop.
- Door: reuse the arched cottage doorway. Compare the visible heart, latch, board seams and frame against the original crop. This is a visual fit, not an updated live hinge or collider.
- Oak: start with the existing rooted trunk, hold all lower vertices fixed, adjust the canopy shoulder only. Original pixels constrain the visible root silhouette; back roots and true height are interpretations.
- Small and large stones and the five-stone pile are staged as unchanged baselines.

## Upgrade gate
Pick the exact source stamp. Mark the ground contact on the sprite and orient the current model to match. Compare the original projection, side view and top view. Height and placement are separate. Keep consistent palette, pivots and shared asset names. Check the walking/collision impact only in a private test branch after visual approval. Do not replace working world models from the studio.
