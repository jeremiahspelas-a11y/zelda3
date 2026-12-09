# Original opening visual reference
The existing game entry point stays unchanged. The private viewer at /title-rom-reference/ was captured from the supplied unheadered US ROM (SHA-1 6d4f10a8b10e10dbe624cb23cf03b88bb8252973), not from a wiki or remake. Only this source checklist belongs in GitHub. Never push its ROM, PNGs or video-state binaries there.

Use [LakeSnes](https://github.com/elzo-d/LakeSnes) revision 9db90b86e46a377609305e298dd92d71cd1d4c8a, C compiler, Python, Pillow and NumPy. Run bash reproduce.sh ROM LAKESNES_SOURCE PRIVATE_OUTPUT. The headless emulator boots a new empty synthetic save. It neither uses nor modifies the owner’s saves.

The attract story is an idle branch; pressing Start instead moves to Player Select. Captures show the actual screen and source background tile maps, Mode 7 flat map, animated foreground character/cursor placements, both sprite banks under the active palettes and raw VRAM/CGRAM/OAM. The full map views are unscrolled and unblended; the actual composite shows the hardware-style rendered camera windows and color effects. The actual title Triforce model is already rasterized on the PPU; captures give selected poses, not its 3D vertex tracks. There is no audio extraction for this reference, nor every transitional frame or possible name/save state.

Reference: [attract controller](https://github.com/snesrev/zelda3/blob/master/src/attract.c), [file select, copy, erase and name-entry controller](https://github.com/snesrev/zelda3/blob/master/src/select_file.c).
