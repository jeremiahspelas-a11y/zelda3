# Western Well · Light World, room 47

Entrances 128 (well drop) and 57 (village return) use the registered room and exit. The original room object grid has 8 source pixels per cell; one unit is 16 source pixels in the remake. Water floor, shallow water, raised chest shelves, stair footprint, and props derive from the native two-plane dump and object/POS data. The physical height difference is reconstructed, not a canonical SNES measurement. Geometry is drawn as actual terrain, walls, props, chests and basin rather than a sprite floor.

The retail chest table comes from $81:E96E, checked against the pinned US ROM. Three shelf chests are item 0x36 (20 rupees each). The display keeps the other original chests but does not claim the bomb-gated heart piece or the bomb chest works. The mirrored authored chest names and settings are independent of art. Native ledges only drop in the authored directions, and the east stairs climb back to the exit. The rest of the game uses the existing actor and geometry.

A versioned Light World save stores both wallet and chest flags in one localStorage record. A second opening (or a browser reload) does not award the same chest again. Persistence is per browser profile, not cloud sync, and a failed write does not grant an item. Run `node kakariko-connected/live-house/well/test.mjs` after building. Entry: `?play=well`.

## Running drop and touch controls

The shortcut starts above the west ledge facing the shaft. The opening was moved 0.94 world units closer without changing the room ID, native map or room layout. Walk or run straight over the lip; A no longer enters the well. The accepted movement vector is sampled at takeoff, preserved under gravity, and mapped through the shaft at the mouth. Shaft walls limit lateral motion, and floor contact plays an original Young Link landing before locomotion. Registered ordinary ledge drops likewise advance onscreen toward their collision-checked landing. Keep the original room exit 57 and the existing save.

A and B dispatch on pointer-down so a second thumb works with the movement pointer already held. A still honors nearby actionable doors/chests, otherwise plays the original roll with matched movement timing. Keyboard equivalents: Space (A), X (B), C (R), Z (recenter). The origin of the animation clips is documented in the [OoT decompilation clip names](https://github.com/zeldaret/oot/blob/main/assets/xml/misc/link_animetion.xml).
