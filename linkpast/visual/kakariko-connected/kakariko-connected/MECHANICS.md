# A Link to the Past in 3D: mechanics contract

**Rule of thumb:** A Link to the Past decides where you can go, what an item does, when you earn it, and what changes in the world. Ocarina of Time informs movement, the close camera, contextual A, Z-targeting, and how the action looks in 3D. When the two disagree, preserve the SNES puzzle or progression, not an unrelated N64 quest. Use original ROM map/entrance data for topology; 3D heights and collision volumes are authored, not claimed as SNES dimensions.

## Current browser slice

Young Link and the original SNES room/town music already play in the existing browser world. B draws with the original item-change clip; subsequent B attacks. Sword-in-hand persists through idle, travel, recovery, and shield use; stationary A is Put Away when no more important interaction is in range. The signed-off room and world layouts are not replaced. Sparring is a drill only: a contact event enables its reach/facing check, not free damage to the larger world. Grip changes are authored events inside the clip, not button clicks. Attack damage is a gameplay rule, not a property of the visual mesh. Practice gear remains placeholder geometry.

References:
- [Nintendo's Ocarina of Time N64 manual: basic and sword controls](https://m1.nintendo.net/docvc/NUS/USA/CZLE/CZLE_E.pdf#page=9).
- [Ocarina code reconstruction, original item-change clip and transfer markers](https://github.com/zeldaret/oot/blob/main/src/overlays/actors/ovl_player_actor/z_player.c#L1482-L1513); [contextual roll/put away](https://github.com/zeldaret/oot/blob/main/src/overlays/actors/ovl_player_actor/z_player.c#L6017-L6040). The browser uses similar priorities, not exact N64 timings.
- [Nintendo's SNES manual: lamp and item effects](https://www.nintendo.co.jp/clvs/manuals/common/pdf/CLV-P-SAAEE.pdf#page=38).

## Integrate in playable slices

1. **Traversal:** reproduce one village-to-cave route with one-way drops, stairs, doorway focus, return spawn/facing, camera clearance, and persistent room state. Keep original entrances where they exist. Any sample bush/cave/torch combination is a mechanics test, not claimed as an original Kakariko solution.
2. **Combat:** one original-style enemy in a small room. Add Z acquisition/release with line of sight, strafe and backstep, shield recovery, hit reaction, and item drops. Keep ordinary rolls and interactions available when the context calls for them. Test view and two-thumb controls on Android.
3. **Item puzzle:** a C-slot Lamp applies the SNES torch/magic rule. Then reuse the item model for boomerang/switch, bombs/cracked wall, and later bow/hookshot. Persist chest, switch, key and door state; write a small save/reload fixture before scaling to more rooms. Light/Dark World and larger dungeon progression follow after one room works end to end.
4. **Sound:** keep the existing original SNES score and loop routing. Make a separate local sound bank for world feedback (door, chest, rupee, puzzle jingle) and compatible player sounds (steps and swing). Use validated cue IDs from owned ROM captures, not a synthetic imitation. Use one sound per confirmed event: swish is not impact, impact is not block; stone and grass differ; a jingle ducks the score instead of restarting it. The `link-action-cue` event now exposes draw, stow, swish, contact, and confirmed shield block. Swish and shield block use genuine USA SNES port 2 commands 1 and 6. The other sound hooks are not voiced yet.
5. **Shared implementation:** keep input intents, room/exit identities, item rules, save flags, and animation event names in data. The browser uses the current WebGL bridge; Godot can implement the same contract with its own input and animation tools. Don't share engine-specific player controllers. Keep ROMs, extracted media, and supplied assets out of public GitHub.

Ship each slice with a phone-friendly route, a reproducible input sequence, and recorded checks for camera, transitions, collision, audio and frame time. Keep the 573-clip viewer as a lookup tool, not a substitute for a playable state.
