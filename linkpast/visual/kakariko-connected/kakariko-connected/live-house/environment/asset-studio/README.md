# Kakariko Asset Studio
A private isolated modeling bench. Build from the latest verified browser game using
`node kakariko-connected/live-house/environment/asset-studio/build.mjs`, then run
`node --experimental-vm-modules kakariko-connected/live-house/environment/asset-studio/test.mjs`.
The published game HTML must stay byte-identical to the pinned baseline for this studio release.
Only commit studio source to GitHub, never generated sprite crops, models or boards.

## First study
- Bush: split projected vertical height from ground depth. Read the original 16×16 stamp at build time. Trace the green outline and its four directional lobes; sample its dark/green/light pattern into the surface colors. Private visual reference study: four pointed primary leaves at the crown, four smaller diagonal leaves between them, and 34 staggered leaves sweeping down. Use only the two original sprite greens as sRGB base colors; lighting supplies the depth. Use closed, thick curved blades with raised midribs and shaded veins, batched into one draw over the sprite-fit cushion. Bush-only height control goes to 200%. Compare side view before considering a global rollout.
- Fence: retain center-to-center spacing, existing height and the single crossrail. Use a round log profile with a broad cut end and the three wood tones sampled directly from the source fence.
- Door: use a broad elliptical exterior and smaller inset arch. Rebuild the cut depth, crown carving, heart, boards and latch from the sprite's pixel placements and its five exact swatches. Preview the cut door over a 0.012-unit clearance at the sill, jambs and oval crown, with the closed slab centered through the trim depth and equal setbacks on each side with two modeled pinned hinges and a tested 90° swing. Anchor the panel envelope and source heart column center to the arch axis. Split the 2.5D cap band onto the rounded upward-facing shell; map the front trim separately. Model the junctions as three-step roundovers and map the cap with the 46° sprite projection and carry each source jamb stripe across the whole depth at its height, leaving a plain wooden foot with a small geometric flare; do not duplicate stretched cap rows without changing the leaf opening. Both faces carry the same traced carving, boards, heart and latch pattern, checked per vertex and viewed in reverse from inside. The working depth, latch lever and jamb returns stay modeled. The actual cottage remains untouched.
- Oak: start with the existing rooted trunk, hold all lower vertices fixed, adjust the canopy shoulder only. Original pixels constrain the visible root silhouette; back roots and true height are interpretations.
- Small and large stones and the five-stone pile are staged as unchanged baselines.

## Upgrade gate
Pick the exact source stamp. Mark the ground contact on the sprite and orient the current model to match. Compare the original projection, side view and top view. Height and placement are separate. Keep consistent palette, pivots and shared asset names. Check the walking/collision impact only in a private test branch after visual approval. Do not replace working world models from the studio.
