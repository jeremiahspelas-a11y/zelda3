# Sprite cottage standard: room 260

Link’s House is the reference implementation. Preserve the previous working private checkpoint `7b694ab42b3626a5252048fe122099c7627fb623` and its four fitted cottages. Use the existing kit rather than making a project or a second room. This document contains no ROM assets or source-asset download links.

| Component | Authoritative source |
|---|---|
| Room identity, exterior doors and destinations | `overworld/cottage-rom.json`, screen 44 / entrance 1 / room 260 for Link’s House |
| Floor registration and individual furniture meshes | `overworld/link_home_furnishings.js`: floor anchor rectangle, traced base contacts, and mesh parts emitted by kind |
| Distinct object finishes | `overworld/link_home_furniture_finish.js` and `overworld/link_home_materials.glsl` |
| Reusable hinged door, threshold and jambs | Existing Asset Studio door through `overworld/cottage_door_rollout.js`; do not clone the mesh or state |
| Wall opening, recessed hearth and visible chimney | One opening and masonry registration from `linkHomeHearth`, referenced by exterior, furniture, collision and roof |
| Roof underside, plates and rafters | `overworld/link_home_roof.js`; true thickness and chimney clearance zone |
| Android walk and look | `overworld/link_home_walkthrough_patch.py`; switches cameras at the actor without moving the actor or door |

## Repeat for the next building
1. Record native entrance and room IDs. Mark floor bounds, sill centerline, wall faces, and every object’s floor contact. Reject wall/elevation pixels from the floor sample.
2. Fit a shell around that registered usable floor. Stretch footprint placement and furniture on the same horizontal transform. Treat height and unseen faces as authored, not measured from the sprite. Leave comparable silhouette and clear walking space.
3. Fit the shared door and keep hinge, sill, and collision in the same local frame. The same actor walks both ways through that door. Missing room data means an identified shell, not a fictional furnished room.
4. Decompose furniture by sprite object. Keep verified names (`DD-Table / Rock [4-way]`, `123-Table`, `F99-Chest`); use semantic names for unconfirmed sprite labels (bed, stool, shelf, pot, hearth). Keep props separate for eventual animation and collision changes. A visual model is not a gameplay interaction.
5. Match color and pattern before adding grain, wear, shading or local light. Fit beams beneath the actual roof surface and route them outside masonry and fixture volumes. Check junctions from eye height and from above. Move attachment points before adding filler or clipping through things.
6. Verify the candidate without overwriting the previous version: door closed/open/return, furnishing contacts, threshold clearance, roof view, cutaway restored, touch targets and camera toggle without position change. Compare the before/after on a portrait screen. Publish only the verified build to the owner-only preview.

## Checkpoint status
- Implemented: in-world touch-accessible First person / Third person control near Link’s House and inside it, with intact ceiling in first person. Optional Cutaway stays in third person. A direct URL can start in first person at the closed door.
- Tested: real compiled JS camera state lifecycle; four door round trips; 25,014 furnishing vertices; 5,652 structural timber vertices and their triangle bounds; recessed pot and veneer. See the `link-home-*-test.mjs` and `cottage-door-rollout-test.mjs` checks.
- Supplied external file: not admitted into the asset library. Access blocked; no replacement, conversion, or assumption about its contents. Compare and test it in an isolated checkout once accessible.
