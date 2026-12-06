# Hyrule Castle: source-fit exterior masonry

Native Castle owner 27 remains the unit of work. This pass replaces generic retaining blocks with cut limestone coping and level ashlar courses along the original curtain walls, puts taller shoulders at the side bastions and gatehouse, and fits the iron grille and lower entrance surround to the SNES atlas. Four stone corbels are located by the source green emblems and checked against native solid tiles.

The south grille is modeled in the original static closed state. Dynamic story-dependent gates, the interior Castle route and the tower barrier are not implemented here. The raised terrace, moat, all corridor and courtyard collision, and the private field bytes are unchanged.

Use the **castle-walls** named geometry-only scope. Regression tests confirm native wall support, the central gate still blocks the same approach, terrace height is unchanged, and no wall mesh appears outside the Castle region. Compared generated geometry against the reference. No Android test.

[South Castle gatehouse](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=light-world&start=castle-gatehouse) · [Castle source comparison](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/area-evidence/?screen=27)
