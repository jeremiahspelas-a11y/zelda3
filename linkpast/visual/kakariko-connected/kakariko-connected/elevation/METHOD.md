# ROM-grounded elevation authoring
Retail USA data was independently re-decoded for ten relevant overworld screens. Neighbor behavior grids match the existing private playtest byte for byte. The extractor verifies the source revision, expands Map32 → Map16 → Map8, and looks up each subtile in the retail behavior table. Its output is per-screen footprint evidence, not a retail metric height field.

Behavior: 0x22 contributes to stair detection; 0x28/29 mark north/south ledges; 0x2A/2B are handled by horizontal ledge checks; 0x2C–2F mark diagonal ledges. 0x10–13 and 0x18–1B are screen-plane diagonal collision behaviors, not inclines in height. 0x08/09 mark deep/shallow water; 0x20 marks a pit. Direction, feet probes, player state, and landing area determine what the source engine actually does. Source north landing checks beyond the lip; the ordinary jump uses a persistence timer, distinct from deck height. References: https://github.com/snesrev/zelda3/blob/master/src/tile_detect.c and https://github.com/snesrev/zelda3/blob/master/src/player.c (TileDetect, Link_HandleMoving, RunLedgeHopTimer).

Reconstruction order:
1. Fix world coordinates and match both sides of every enabled trail, preserving shared material and grade.
2. Trace walkable regions and rank terraces above or below their neighboring landings using the native transition rules and art. Treat diagonals as screen-space barriers unless other evidence supports vertical relief.
3. Fit local relative heights from existing ground scale and choose a safe slope on exact walkable stair footprints; make rendered and walked geometry share a support function.
4. For ledges, test walk-up rejection, sustained directional input, safe landing footprints, and camera on both sides. Implement only the verified lanes. Water currently renders and blocks walking, not swimming.
5. Build details only after those tests. Keep house shells independent of room loading.

Smithy screen 34: stair rectangle local x=[13.5,14.5], z=[12,15] (12 native cells); terraces use a fitted 1.16 m rise, not a canon measurement. The selected southward hop begins near world x=47.26, z=12.455 and lands around z=15.27, with inferred drop about 1.11 m. Automated test verifies 19 held frames at 60 Hz, safe landing, midair move lock, and reverse rejection. Other Smithy ledges are conservatively blocked for now. Rendered deep water covers 177 ROM cells at y=-0.20; water is otherwise nontraversable. The cave portal stays available; the separate drop-in remains disabled. Annex 41 extracted stairs local x=[6.5,7.5], z=[10.5,13] and x=[22.5,23.5], z=[21.5,24]. West trail and all 14 crossing directions still pass. Chrome verified the south hop and readable landing; Android untested.

Current private playable source 733898a38417bf30a9cbfc15a9207fc222b1653e; ?smithy=stairs and ?smithy=ledge.
