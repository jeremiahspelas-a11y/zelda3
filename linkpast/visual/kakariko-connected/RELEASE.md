# Hyrule Castle: one raised terrace structure

The same dry rampart surface in the original Castle tiles spans render screens 27/28/35/36, all native ROM owner 27. It must not split at the texture boundaries. Read the original SNES [Nintendo floor plan](https://db.hfsplay.fr/files/2019/07/04/Nintendo_Players_Guide_SNES_The_Legend_of_Zelda_A_Link_to_the_Past_1992_iWz8M3V.pdf#page=30), verify the three upper doorway records, and inspect the landed surface instead of treating its blue-green as water.

- Raised the connected 1,236-cell dry surface to one fitted height, Y=1.92. Render and movement use that same plane. The smaller similarly colored patch at the main lower door was not raised.
- Matched west and east exterior doorway surrounds. West terrace is a direct inspection start, not a substitute for the missing normal indoor access. Tower interior and original barrier behavior are unimplemented.
- No changes to raw collision, original water, terrain palette input, props, court or any neighboring native region. The scope gate allows only the evidenced shared deck class, not unrelated edits in the four render cells.
- Automated walk checks reached every deck cell from the west landing. Checked 26 directed same-height boundary crossings and 638 directional probes against terrace edges. Shaders and existing project gates passed. Offline geometry comparison only; no Android press-to-play sign-off.

[Walk the west terrace](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=light-world&start=west-terrace) · [Castle evidence](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/area-evidence/?screen=27)
