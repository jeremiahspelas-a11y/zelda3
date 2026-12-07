# Light World: reusable stonework canvas

The compiler scans all 64 Light World screens for complete original tile-word stamps, including flip bits. It checks the matching native collision grid before placing anything, anchors each mesh at its ground-contact footprint, and samples the local stone palette. No inferred cliff elevations or new collision are written.

| Mesh family | Registered placements | Coverage |
| --- | ---: | --- |
| Tall octagonal pillars | 29 (23 new) | East crossing and southern wetland screens 45, 51, 52, 59, 60 |
| Short carved face stones | 13 | Eastern Ruins screens 31, 38, 39 |
| Paired-pier gateways | 2 | Eastern Ruins, screen 38 |
| Rounded grave markers | 14 | Cemetery, screen 20 |

Six existing bridge pillars reuse their exact prior position and geometry. Replacing a duplicated low-resolution obstacle wall is a render-only ownership change. The four clear tiles between each gateway's piers stay clear. Gravestones are exterior scenery only: push/secret interaction isn't part of this art pass.

The live map's **Asset fits** layer shows the registered feet on the unchanged sprite atlas, plus the ten modeled building thresholds from the previous pass. Compare the placement at the base of the sprite, not at the visual center of the painted object. Normal play removes the duplicate texture where an eligible pillar is surrounded by a safely identifiable flat grass swatch; the explicit sprite reference remains original.

For a later height-map pass, count the original horizontal dirt bands on a cliff face as evidence for relative height. Cross-check against adjacent stairs, routes, and ledges. Do not treat the visible width of a projected cliff face as a walkable slope.
