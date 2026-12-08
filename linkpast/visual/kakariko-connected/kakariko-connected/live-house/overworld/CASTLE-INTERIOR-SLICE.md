# Hyrule Castle indoor slice

Two playable volumes reuse the ROM layout and existing scene dispatcher.
Later story rooms, switches, combat and chest rewards are not wired here.

| Room | Reference | Model | Travel |
| --- | --- | --- | --- |
| 85, Secret Cellar | Original room graphic, tile collision, native entrance 125 and exit 50 | Violet masonry, blue paving, recessed basin, stairs and rails, pots, chest and wall torches | East-side bush drop and native south stair return |
| 97, Central | Floor contact line and palette, native slot 4 | Cross-shaped cutaway, slate diamonds, molded walls and arches, six gilt plinths and two bronze figures | Main door and return only. West, east and north remain closed. |

Room 97 uses the inside wall base, not the width implied by the projected sprite walls.
The automated tests check traversability to both side bays and the north alcove,
and original room 85 landing-to-exit movement at Link's collision radius.
The castle-cellar-3d and castle-central-3d review starts use the native landings.
