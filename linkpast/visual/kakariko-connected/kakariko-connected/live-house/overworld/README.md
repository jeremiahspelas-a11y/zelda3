# Light World continuous terrain preview

The same 16 source pixels per unit and native 8×8 atlas use a single registered coordinate range: X −32 to 224, Z −128 to 128. The 64 logical chunks are for culling and loading only, not screen transitions. Each reads the same 512×512 collision field; native border openings continue directly into neighboring chunks. The thirteen detailed Kakariko modules and existing rooms are preserved. The extra 51 chunks have terrain, original collision footprints and first-pass kit dressing (including 329 native tree anchors using existing meshes). Unknown or gated behaviors stay blocked rather than opening new routes.

Land mesh and player height sample the same global vertex lattice, with authored terrain anchoring at old chunk joins. Water components are solved across the whole field as level surfaces, not separately for each chunk. The highland grades and water levels are 3D reconstruction choices, not metric values stored in the ROM. Some solid land represents scenery placeholders, and native diagonal/quest obstacles are intentionally conservative. This is not all rooms, enemies, gates, or quests.

**Preview**: `?play=light-world&start=sanctuary` starts facing the Northern Pond → Sanctuary boundary. `?play=light-world&start=mountain-cave` starts facing the lower entrance of Death Mountain Express. **Collision comparison**: `?atlas=world-collision`.

**Death Mountain Express spatial proof**: verified entrances 6 and 7, native rooms 240/241 and paired chamber doors. The upper data owner is area 3 and its actual exterior cell is 11. The pass keeps Link in world coordinates from one entrance to the other. No prompt, warp or camera reset. The render switches to an interior cutaway to keep the surroundings out of view. The chamber footprint and gradients are a reconstructed first pass, not a complete replica of the native rooms, enemies, branches, pitfalls or scripted Old Man sequence. Other caves and interiors are not upgraded by this preview.

Run the standard module gate. It checks all 112 neighboring screen boundaries, water alignment where both tiles are wet, dry movement, known blocked approaches, both directions of the first cave, and existing-area transitions. No Android hardware sign-off. The original ROM, derived collision field, reference raster, and private preview binaries are not part of the GitHub source sync.

**Castle details**: `?play=light-world&start=east-parterre` starts on the path between the four original Orangecaps, with Rosehedges to either side. `?play=light-world&start=castle-ramparts` starts on the upper walk, where the blue surface is dry paving and the low masonry lip belongs to the parapet. The photographic comparison point is the East Castle Garden, about X=105, Z=−1.25. Inspect the collision map separately; never render the collision guides as masonry or as substitutes for source plants.

**Castle entrances:** `?play=light-world&start=castle-east-pocket` starts outside the East Garden fence. Clear only the right registered grass bush with **A**, then cross the one-unit fence opening and descend six treads to the Secret Cellar. At the threshold, **A** loads native room 85 (entrance 50, floor −1). `?play=light-world&start=castle-front-entry` starts at the main approach: four short original steps rise into the open arch framed by paired round stone pillars. Its threshold opens native room 97 (entrance 4, floor 0). Each room has its original tile projection and collision and returns via its own door. Both interior scenes are layout exploration, not scripted dungeon encounters. The separate cellar drop (#125), guards, scripted rewards and original castle story gates are not changed by this pass.

**Sprite-first Light World:** `?play=light-world&start=world-atlas` opens the
64-screen Light World at the outdoor threshold of Link’s House on screen 44.
The original game begins indoors; the complete story room and intro are not
part of this viewer. One registered atlas supplies the continuous sprite
ground. Keep modeled terrain, water, architecture and fitted props where
they already exist; provisional screens do not raise generic 3D obstacle
blocks from collision alone. Original route collision and the currently
known grades carry through the global coordinates. Unsurveyed elevations,
dungeon routes, and the Dark World are not claimed complete in this mode.

**Default play URL:** The site root and plain `/connected-village/` open
that ROM-first world directly. The previous `?play=light-world` link does
the same without a special start query. Verified by decoding all 64 Light
World screens from the original ROM again and byte-comparing the atlas to
the ground used by the released app. The loading screen hides the old camera
until the new start position and shared atlas are ready. The overworld map
remains available as an in-game tool; dedicated inspection links are not
part of the default controls.

**ROM world continuity pass:** The production controller replays walks from
the main Link’s House start to the outer Castle approach, West Woods, and
Kakariko, without changing scenes. See the [portal route audit](../evidence/PORTAL-ROUTE-AUDIT.md)
for the original room transitions and which 3D adjacencies remain inferred.
Preserve intentionally blocked seams and use the original route around them.

The first surveyed level break is the native Zora headwater cascade on screen
15. Its lower pool stays one plane through the next screen, 0.12 world units
below the reconstructed stone toe. Adjacent water that is part of the same
pool stays level. Other waterfalls still need individual traces; the ROM
marks topology, not absolute 3D height. The existing round stake kit now
builds the ten matched posts and visible rail beside Link’s House.

**Aerial review:** The main game has **Fly**, with a separate camera, rise/lower
controls, and full Light World bounds. It streams around the camera rather
than around Link. **Back to Link** restores the walking view without teleporting.
