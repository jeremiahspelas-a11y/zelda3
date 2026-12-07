# Light World: sprite-footprint exterior pass

The ROM atlas remains the placement reference. Set `overlay=1` on the whole-world view to see the unchanged original pixels. The normal launch keeps the sprite ground but suppresses the painted-on duplicates under the four newly modeled lawn buildings. The ROM texture, height field, collision cells, camera spawn and connected traversal are not changed by the building layer.

| Atlas screen | New 3D exterior work |
| --- | --- |
| 2 | Lumberjack house: full plank roof, foundation, framed door and windows |
| 4 | Tower of Hera: stepped stone courses, reliefs, columns and main doorway |
| 22 | Witch’s cottage: red roof, recessed entry and star trim |
| 31 | Eastern Palace frontage: broad temple portico and carved stone panels |
| 44 | Link’s house: sprite-width red roof, original palette and threshold centered at X108 |
| 48 | Three distinct Desert Palace annex and main-entry stone shells |
| 53 | Lake cottage: mint canopy and recessed entrance |
| 59 | Watergate: moss-colored masonry, stone trim and framed sluice entry |

Hyrule Castle’s rear keep gains a wider bearing course and a higher crenellated central tower above the already playable gallery. The ramparts, entrances and traversable gallery floor retain their previous layout. Existing village, maze and Sanctuary architecture remain in place and still uses its registered modular kits.

This is an exterior placement pass, not an interior or height-map replacement. New models sample the current ground and use the existing native obstacle field; the newly modeled doorways do not claim a playable interior. The gate checks source width and depth, Link’s spawn clearance, the main-render hooks, the unchanged field, and existing gameplay routes.
