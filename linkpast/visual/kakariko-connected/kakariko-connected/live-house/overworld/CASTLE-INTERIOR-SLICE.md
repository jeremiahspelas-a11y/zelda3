# Hyrule Castle indoor assembly

## Built and registered

| Room | Spatial rule |
| --- | --- |
| West 96–Central 97–East 98 | Reciprocal E10/W4 doors are regular doors (2/64) plus a visibility-layer marker (22), not keyed corridor gates. World seams are x=-11.5 and +11.5, opening z=-0.5 to +1.5, on the same grade. Each seam has one wall with an open arch. All three rooms render and walk in one scene. |
| Secret Cellar 85 B1 | Two galleries share a one-unit masonry doorway. Removed the previous 8-unit synthesized bridge from the clear floor grid without moving source anchors or losing exits. Native entrances 125 and 50 are still separate. |
| Roofs | Each room has vaulted masonry, ceiling underside and separate roof rendering. Roof Auto shows ceilings below the vault and cuts them away for an elevated camera. A Roof button selects Auto, Cutaway, or Show. The cellar roof leaves the original drop shaft uncapped. |
| Props and blockers | The plinths and two pots stand on the floor, not behind ghost walls. Walkability and wall generation separate fixture footprint from architectural wall. Tests check both cellar pots from both landings, without moving their native anchors. Pot interaction is a later task. |

Measure from the inside wall-base pixels, not the projected wall/cornice top.
The room-only comparison can be opened with start=castle-central-3d or
start=castle-cellar-3d. Story placement and the rainy opening are unchanged.

## Next source-backed connections, not yet open

- Central 97 F9E at (30,4) leads to Throne 81 at [81,2]; FA9 at (30,55) returns to [97,0].
  Give this pair one stair and landing at measured elevations. Do not replace it with a horizontal door.
- Fit Tower 224's genuine floor and story-gated landing independently from the side wings.
  Keep the original Electric Barrier and the tower's shutters/locked stair separate.
- Do not connect the cellar directly to the prison or to Sanctuary without the native sewers route.
- Verify fit against exterior grade and doorway thresholds before connecting the wing exterior doors.
  Current inner layout is an independent interior assembly, not a structural overlay of the outdoor terrain.
- Extend tests to the game's exact door, movement, camera and roof toggles. No Android claim until device playtest.

## Masonry finish

Mortared running bond offsets every other course by half a stone.
The hall and cellar retain their separate warm and violet palettes.
Bevel light, shallow pitting and slight mineral variation are material detail;
there are no open joints or alpha cutouts. Room 85's old individual brick
strips are replaced by continuous floor-to-vault backing panels. These match
the same native collision perimeter. The newer material indices use the
192–194 render band so the existing 64–127 packed terrain flag stays intact.
The GLES2 preview test compiles the complete game shaders and renders both
palettes for comparison; the room tests separately check traversal.
