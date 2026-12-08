# Native treasure and dry entry audio

Produce private assets with `python rom_music/extract-treasure-entry.py OWNER_ROM ZELDA3_CHECKOUT PRIVATE_OUTPUT`. Apply the asset installer and HTML-text patch from `rom_music/treasure_entry_audio_patch.py` after dungeon object interactions and seamless thresholds.

- Ordinary chest: native lid command $0E, port 3; then item receipt $0F on port 3 at elapsed 16 game frames (56→40), from `Ancilla22_ItemReceipt` in src/ancilla.c. For a Heart Piece, `AncillaAdd_ItemReceipt` writes $2D to that same port during the opening frame, and later suppresses $0F. Street and pot rupees retain native pickup $0A without an item-receipt cue. Separate post-pickup HUD increment effects are not simulated in this layer.
- The committed pit fall uses $1F on port 3, from `LinkState_Pits`; dry landing is $21 on port 2, from `HandleDungeonLandingFromPit` (src/player.c). Ordinary ledge drops, open archways, and quiet walk-through thresholds do not use those two pit effects. Western Well, Castle bush shaft, and Smithy pit use the native pairs.
- Manual animated cottage doors already use their reserved separate cue; not added to the Uncle's silent departure or to the threshold crossings.
- Media and manifests from the ROM stay private. Test compiled HTML via `node rom_music/treasure-entry-audio-test.mjs /path/to/connected-village/index.html`. Decode tests and Node stubs do not replace listening on a physical Android phone.
