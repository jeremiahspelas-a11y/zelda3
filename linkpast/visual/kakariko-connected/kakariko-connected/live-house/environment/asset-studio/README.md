# Kakariko Asset Studio
A private isolated modeling bench. Build from the latest verified browser game using
`node kakariko-connected/live-house/environment/asset-studio/build.mjs`, then run
`node --experimental-vm-modules kakariko-connected/live-house/environment/asset-studio/test.mjs`.
The published game HTML must stay byte-identical to the pinned baseline for this studio release.
Only commit studio source to GitHub, never generated sprite crops, models or boards.

## First study
- Bush: split projected vertical height from ground depth. Read the original 16×16 stamp at build time. Trace the green outline and its four directional lobes; sample its dark/green/light pattern into the surface colors. Private visual reference study: four pointed primary leaves at the crown, four smaller diagonal leaves between them, and 34 staggered leaves sweeping down. Use only the two original sprite greens as sRGB base colors; lighting supplies the depth. Use closed, thick curved blades with raised midribs and shaded veins, batched into one draw over the sprite-fit cushion. Bush-only height control goes to 200%. Compare side view before considering a global rollout.
- Fence: retain center-to-center spacing, existing height and the single crossrail. Use a round log profile with a broad cut end and the three wood tones sampled directly from the source fence.
- Door: use a broad elliptical exterior and smaller inset arch. Rebuild the cut depth, crown carving, heart, boards and latch from the sprite's pixel placements and its five exact swatches. Preview the cut door over a 0.012-unit clearance at the sill, jambs and oval crown, with the closed slab centered through the trim depth and equal setbacks on each side with two modeled pinned hinges and a tested 90° swing. Anchor the panel envelope and source heart column center to the arch axis. Split the 2.5D cap band onto the rounded upward-facing shell; map the front trim separately. Model the junctions as three-step roundovers and map the cap with the 46° sprite projection and carry each source jamb stripe across the whole depth at its height, following a softly rippled jamb that narrows in width and depth before flaring into a plain foot; do not duplicate stretched cap rows without changing the leaf opening. Both faces carry the same traced carving, boards, heart and latch pattern, checked per vertex and viewed in reverse from inside. Mirror the decorative wood colors left to right and keep stray source-outline pixels off the exposed wood. Use the original near-black only on the fine center of the rounded edge, not on the faces. The working depth, latch lever and jamb returns stay modeled. The default realistic finish bakes the same ornament into five smooth local-space paint charts, with satin directional highlights, warped wood growth rings and fine pores, and separate iron shading. The crown and outer jambs share the same source-edge paint coordinates at each end of the depth, including both bevels. Inspect the joined pattern in **Back + top** or with `view=backtop`. It removes the visible pixel-step paint relief only in this finish, not in the editable geometry. Toggle to compare original lighting or use `finish=cel` for the earlier cel study. All three finishes have static open/closed fallbacks. Atlas baking uses Pillow, NumPy and SciPy. The actual cottage remains untouched.
- Oak: start with the existing rooted trunk, hold all lower vertices fixed, adjust the canopy shoulder only. Original pixels constrain the visible root silhouette; back roots and true height are interpretations.
- Small and large stones and the five-stone pile are staged as unchanged baselines.

## Door families
The private `door-families.html` review compares eight reusable exterior threshold
families. The exterior audit checked 79 distinct area/entry/position records (80
records including a duplicate) against the Light World composite. Re-run `door-audit.py --source <checkout> --world <private atlas folder> --out <private output folder>` to regenerate the annotated contact sheets. Doors with the
same cottage silhouette should share the same model and keep building signs
separate. A hole or a rock mouth is not a hinged door. Interior locks, shutters,
hidden barriers and story changes need a separate audit.
The Sanctuary study uses five source-blue glass panes, pink dressed masonry,
and two separately pivoted oak leaves with symmetric hinges. Source colors,
full sweep clearance, touch-view fallback renders and the original cottage
finish are checked. The Castle exterior has one identical closed stamp across all four Palace exits.
`palace-evidence.py --source <checkout> --rom <local verified ROM> --atlas <private overworld image> --out <private output>` checks all four stamps and rooms, then decodes the two original Castle opening updates into a proof sheet. It also emits the four measured anchors as data for later integration, not current collision. The center clears first in the original two-step animation; inward swing is the 3D interpretation and is checked against the curved opening from 0 to 84 degrees. The green is treated as opaque painted pigment and the light diagonals are raised geometry. The actual village game and its collision remain untouched.

## Watergate
`watergate-evidence.py --source <checkout> --rom <local verified ROM> --atlas <private overworld image> --room-tool <local room renderer> --out <private asset studio>` reconstructs the native exterior before/after and five views of the interior sluice animation. Run it before the studio build to supply the private room sprite, and keep its generated images off GitHub.
Area 59 / entrance 78 leads to room 267. The event rewrites the exterior terrain and water tiles, but not the physical doorway. The shared kit models the exterior as a fixed open vault and the interior as two lateral plates. Verify the open exterior corridor, separate moving parts, stowed plate clearance and unchanged gameplay before publishing.

## Upgrade gate
Pick the exact source stamp. Mark the ground contact on the sprite and orient the current model to match. Compare the original projection, side view and top view. Height and placement are separate. Keep consistent palette, pivots and shared asset names. Check the walking/collision impact only in a private test branch after visual approval. Do not replace working world models from the studio.
