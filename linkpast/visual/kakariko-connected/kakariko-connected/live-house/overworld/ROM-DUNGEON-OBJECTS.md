# Native dungeon objects, 3D projection

The checked US ROM supplies all 168 room/chest reward records
(`$81E96E`) and placed pot secret tables (`$81DB69`). The current build
implements these interaction rules in the 3D runtime, not an emulator
that owns the whole game's state.

| Scene | Playable reward and prop coverage |
| --- | --- |
| Link's house (260) | Original Lamp chest; three original heart pots. Front-facing chest access and pot removal use modeled floor contacts, so the house doorway stays seamless. |
| Castle Secret Cellar (85) | Original Lamp chest; two small-magic pots; pot collision clears only its own 2x2 stamp. |
| Western Well (47) | Five native chest reward slots (including the heart piece), eight fixed heart/blue-rupee pots, conditional on physically reaching each one. |
| Castle Central (97) | No original chest; no invented reward. |
| Outdoors | Existing bush/rock interaction, original bush-drop entrance and original overworld drops stay active. |

The first Lamp chest grants the Lamp; a second one grants a $35 blue
rupee (5 rupees). The room, slot, packed room bit and item grant are
saved atomically in the same browser record. Neither a closed chest
without a supported reward nor a failed save grants an item. A chest
opens from the front; a 56-frame chest-rise receipt matches the
native method's delay. Lift or smash a pot to release the original
fixed drop; Link still has to touch it to collect it. Lift, throw,
and sword contact reuse the existing animation events when the rig is loaded.

Next: port Lamp use and torch/magic logic; wire enemy placements,
door locks, key gates, and room transitions. Before introducing an
authoritative headless ROM runtime, define and test a replayable
input/state bridge and the translation between SNES tile coordinates
and 3D anchors. Do not let both runtimes grant the same item.
