# Kakariko tree shapes

Reference: the original 1024² village map used by the existing overlay. Inspect the isolated green tree left of the north hall (roughly source pixels x=347–419, y=122–209), and the first cherry in the two-column garden east of the weathercock (x=638–673, y=349–387). They have different branch silhouettes, not merely different palettes. The green canopy is rounded with uneven concentric crowns and dark edges, and its trunk splays into several blunt roots. The cherry has a pink flower-like crown over finer split stems.

The shared procedural kit translates the green sprite into a continuous rounded crown with nested raised rings and broad flared buttresses, and the cherry into its own irregular petaled canopy above four visible branches. Cherries are 52% taller, with wider crowns where spacing permits. The model geometry and palette are newly authored; the source pixel maps stay private. The exact existing trunk ground anchors and tree IDs are retained. Village movement uses the existing solid trunk bounds with the new visible trunk vertices, while connected regions keep their authored ROM ground blockers. The forest instance uses the same green shape at lower radial resolution.

Run `node kakariko-connected/live-house/environment/village-trees-test.mjs` to verify retained anchors/IDs, watertight meshes, cherry growth, a thicker green trunk silhouette than cherry, visible trunk collision, and crown spacing.

## Collision-led sculpt and layout

The green profile now has a wide ground flare with separate root lobes, a low inward pinch, a large second swell, a narrow upper neck, and exposed branches leading into the crown. The cherry profile and branch silhouette are unchanged. Compact distant greenery keeps the same shape with fewer loops. Shared forest collision honors native 0x27, a solid hookshot-compatible surface, rather than letting walkers through those tiles.

Matched 39 green tree bases by exact sprite samples and native obstructing cells. The remaining 16 have clipped, hidden, or uncertain anchors and kept their previous positions and conservative original colliders rather than guessing. The base follows 3D terrain while the north/south/east/west plan position comes from the registered ROM. Neighbor tree spacing reserves the original route throats. Native tile rectangles are merged in horizontal runs for runtime movement.

## Full 12-screen forest registration

This replaces the earlier matched/fallback split. There are 396 in-bounds anchors: 381 large green trees, 13 flowering trees and 2 green saplings. The detector expands native tile words across the combined atlas, checks palette-independent sprites with the exact horizontal flip flags, recognizes the alternate overlapping row, and suppresses weaker half-tile votes. It compares every atlas crop to its registered hash. The 19 residual fragments belong to trees with centers outside this 12-screen playable region and are not added as floating or inaccessible instances. The combined comparison and the lightweight forest map use the same anchor records as the 3D renderer.

Position is never randomized. Coordinate-seeded height, crown spread, bark tone, lean and twist choose from the same sculpted family with deterministic variants. Lower-detail families are reused in connected chunks. Native blocking cells form the playable forest footprint; the town build coalesces these into 267 ground-relative collider spans. Gate tests still exercise all 12 two-way trails.

## Shared canopy and Terrace extension

Screen 50 adds 20 native green anchors (416 total) without changing any existing center. 732 large-oak pairs interlock on the registered source. Each pair is confirmed by samples through the original upper foliage tiles, not simply by proximity. The 3D crowns ease toward only those neighbors; the trunk mesh, collision mask and disconnected clearings are unchanged. The canopy inspector is at `?canopy=1`, the new playable connector at `?play=grove-loop`.

## Exact visible root rim pilot

Two Castle West oaks share the same registered ROM bark footprint. The outline is stored once as a bitmap expressed in row spans, not approximated with a circle or canopy width. The renderer preserves the connected root footprint in ground projection; detached bark fragments stay in evidence only, follows the local terrain, and increases the join height toward the interior. The lower bole contracts and meets the middle of the trace, then transitions back to the existing upper trunk. Crown, color sampling, placement, and native collision are not changed. This is a reconstruction of visible roots from 2.5D, not an exact trace of what the sprite hides. Check and reuse by sprite family as neighboring screens are approved. The root and bole overlap visually at their joint; they are not a single welded topology.

## One-oak radial study

Open Castle West with `?play=light-world&start=castle-roots&roots=radial` to see the experiment without replacing the default trees. Three front tips are verified against the registered source bark mask and measured from the trunk axis. Three rear tips mirror those directions and are inferred. Each root is a lobe of the lower trunk mesh, tapering from ground into the common bole while leaving visible valleys. The crown is a revolved profile based on measured sprite row widths with fitted elevations. The original sprite is not a side orthographic drawing: height, tilt and hidden geometry remain hypotheses, and native collision is authoritative.

The second radial oak deliberately exaggerates the exposed stem. It pulls inward above the root flare, swells from a .33-unit pinch to a 1.03-unit middle radius, and contracts beneath the foliage. The base/root mesh and directions are preserved. The native dark crown rim and three nested leafy bands were traced from the private stamp: three adjacent cross-sections govern the band radii, and source rows bound the widest point. Heights and the shaded underside are still fitted. The previous version is available with `roots=radial-v1`.

The umbrella version (`roots=radial`) uses the three registered front root directions without duplicating them behind the trunk. The grounded base projects one-to-one onto the original connected bark pixels; the three sculpted root lobes taper into it. Crown width includes the dark outline adjoining the original green pixels, measured across its broad shoulder. The brim overhangs a concave underside; tapered branches extend from the upper stem and disappear into the canopy. The original stamp cannot establish hidden branch geometry or true vertical scale. Keep `roots=radial-swell` and `roots=radial-v1` for the earlier silhouettes.

Reusable asset tracing convention: keep the private original stamp registered in world coordinates. Trace the ground/contact mask and pivot separately from the visible outer silhouette. Annotate multiple ground features with their own offsets (like individual root groups), then sculpt the above-ground form at that registered base. Compare the exact footprint and the projected 3D outline separately; use native collision for movement, and label unobserved volume as modeled.

Both matching Castle West oak stamps now use one reusable mesh recipe in the latest opt-in preview. Hash the original stamp's world position to derive its seed. Low-frequency crown and stem warps, branch sweep and shaded 3D bark knots are driven by that seed. Widened upper root lobes bend into the stem and vary above ground. Both instances retain the same exact local ground trace and three registered root tips. No claim of GPU hardware instancing: the shared generator emits both variants into the existing cached chunk mesh.

Latest profile (`roots=radial`): a broad bole tapers upward instead of pinching and then swelling. The 0.98-unit lower radius rises to just 1.015 units before tapering to .46 beneath the cap; seed noise and knots are restrained. Three front ground groups keep their exact traced outline. Five smaller rear groups are inferred and checked against the native blocked footprint. The traced pad, canopy system, branches and original map collision are retained. Compare against the preceding hourglass variant with `roots=radial-knots`.


The full-cap version (`roots=radial`) stitches the eight-root terrain shell into the tapered trunk along a shared vertex loop. There is no separate overlapping root pad in this version. The three observed front root groups still match the connected source footprint, and the five short rear groups are inferred. Above the concave underside, the mushroom crown has a heavier rolled brim, rounded nested shoulders and a soft raised tip. `roots=radial-taper` keeps the previous thinner cap for comparison.


The current seam sculpt widens the shared root collar to meet the outer trunk skin instead of leaving a narrow step underneath it. Root-direction elevations feather into the trunk, and bark colors and vertex normals are evaluated across the join, rather than on two independent skins. `roots=radial-cap` preserves the earlier collar for comparison. Ground placement and the crown are unchanged.


The render-only root outline no longer exposes the square steps of the private source mask. A bounded contour relaxation rounds the outer edge by at most 0.72 original pixels while sharing the same edge indices across the top, side, and bottom faces. The source mark layer stays pixel-exact; the closed sculpt and native collision remain unchanged. Compare the earlier outline with `roots=radial-join`.


The current radial view emits only the outer shell (joined crown, trunk and roots). The neck loop is shared geometrically across its two render materials, without internal caps or branch faces. The original three visible root groups stay registered; the five inferred behind the trunk use the same sculpted taper and remain within native blocked cells in each Castle placement. Compare the earlier branch-containing version with `roots=radial-smooth`.


The latest radial view uses eight sweeps from one family, not eight radial copies. Every sweep is a rounded raised root with its own bend, peak position, width and height, varied reproducibly by the native placement seed. Keep the three observed front toe placements; the five inferred rear silhouettes can bend but remain within the same collision footprint. The loft is still one exterior shell. Use `roots=radial-outer` for the previous straighter sweep.
