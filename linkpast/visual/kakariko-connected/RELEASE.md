# Castle oak collision
- Replaced the tree-owned blockers at all four registered oaks in Castle West/East (screens 27 and 28). Use the new sculpt by default in 3D. Archive query modes continue to pair their historical sculpture with original collision.
- Wood collision is projected from the rendered trunk and roots and queried with Link’s body radius. It leaves the canopy clear and blocks swept movement at the actual root silhouette, rather than at a sprite-sized box.
- Confirmed all eight spokes per tree, released rear routes, preserved every non-oak cell, and kept the original six-plane world field byte-identical. Android device play not verified.
- Next: inspect and classify Castle East fence runs and pale ornaments before fitting models.
