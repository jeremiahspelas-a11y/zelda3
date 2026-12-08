# Exterior connector register
Classification is by the actual approach and corresponding indoor threshold, never by the entrance name alone. Use the original entrance ID and reverse exit; multiple doors can share a ROM room without sharing a destination in 3D. For example the Kakariko Pub's south/north portals share 259 but have different wall normals and within-room spawns. Drops are one-way, not swing doors.

| Shipped fit | Exterior | Destination and visual rule |
|---|---|---|
| Castle main entrance | 27 / 04 | Hall 97 south arch; raised portcullis and open rear arch, real mirrored destination view, walk crossing either way |
| Link's House | 44 / 01 | 260; shared wooden hinged leaf, same 3D floor and yard through the opening |
| Lumberjack, potion witch, lake cottage | 2 / 107, 22 / 76, 53 / 101 | 287, 265, 290; existing individual hinged leaves and shell bindings |
| Sweeper Lady | Kakariko / 75 | 264; older fitted cottage entry assisted, not migrated to new paired render |
| Castle secret bush | 27 / 125 | 85; revealed drop, not a door |
| Castle cellar return | 28 / 50 | 85; separate south stair and east pocket; still changes scene |
| Western Well | Kakariko / 128 and 57 | 47; distinguish well drop and return mouth; no hinge on drop |
| Smithy region cave and shaft | 34 / 17 and 126 | 227; open cave arch and drop; no hinge on shaft |
| Kakariko East/West Elder doors | 14 and 13 | 243 and 242, separate thresholds; align walls individually |
| Kakariko Shop, Sick Kid, Blind's Hideout, Guarded houses | 70, 64, 97, 62, 63 | 287, 258, 281, 257, 257; generic crossing; redo distinct doorway geometry with each sprite and floor contact |
| Kakariko Pub north/south and Inn | 67, 66, 68 | 259; verify north-side threshold separately and preserve other exits |
| Angry Bros East/West, Library, Shed, Chest Game, Smithy and Fortune Teller | 16, 15, 73, 74, 103, 100, 101 | 245, 244, 263, 263, 280, 289, 290; verify mesh footprint before reusing a physical door |

The shell registrations and the older ROM room-link tables sometimes reuse the same room template at different world placements; key the pair by exterior location + entrance, never room number by itself. This register is of the current playable area definitions, not a claim that all ROM doors are modeled.

Implementation order: model and sweep the reverse exit of the cellar and the well mouth next, then the Pub's two-sided geometry, then repeat by archetype. A pair is ready when the linked real geometry is visible at the approach, touching the jamb blocks, crossing does not change the player's heading, and a locked/closed leaf occludes both directions. A pit must preserve vertical motion and cannot be walked back uphill.
