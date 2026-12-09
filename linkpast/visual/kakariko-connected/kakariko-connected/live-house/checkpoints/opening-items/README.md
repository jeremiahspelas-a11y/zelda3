# Opening Items and Lamp

The existing Link's House chest, its existing audio, and the two ROM chests'
atomic claim logic remain in place. Room 260 grants the Lamp; the first
cellar chest (room 85) is a fallback, or yields a blue rupee (5) if the Lamp
is owned. Owning a Lamp selects it automatically; Pause → Equipment can
equip or stow it, and the existing Android controls show a touch-safe Y/Lamp
button while equipped. Keyboard Y also works. The fire action does not require
Uncle's sword/shield handoff and cannot fire during interactions or cutscenes.

The Lamp costs 4/128 magic (ordinary tier) per use. The green jars in the
cellar's two breakable pots already grant 16/128 each. The opening house pots
keep their original heart drops; the Lamp is not given free magic. Hold the
stick to face the free-standing cellar torch and tap Y at close range to light
it. Its exact source is the independent torch table at ROM $84:F36A, room $55,
word $1850 (2×2 tile at 40,48), not one of the nearby static wall braziers.
It casts warm local light, extinguishes after the original 192 × 4 frames
(12.8 seconds at 60 Hz), and has a mesh-matched physical base. A near-range,
forward Lamp burst lasts the original 23 frames and does not set scenery
or enemies on fire. No full ROM emulation, light cone, or fire-combat changes.

Original implementation references: [LinkItem_Lamp and magic table](https://github.com/snesrev/zelda3/blob/master/src/player.c),
[torch logic and timing](https://github.com/snesrev/zelda3/blob/master/src/misc.c),
[flame effect](https://github.com/snesrev/zelda3/blob/master/src/ancilla.c).
The original ignition effect is APU port 2, $2A. Build the private audio using
`python extract-lamp-cue.py OWNER_ROM PATH_TO_DECOMP TMP_PRIVATE_OUTPUT`;
the extractor is source-only. Apply with
`python apply.py PATH_TO_CONNECTED_VILLAGE TMP_PRIVATE_OUTPUT`.
Only the private build receives the .opus.

Verification: `node test.mjs PATH_TO_CONNECTED_VILLAGE/index.html` runs
the actual chest/save functions and live room-grid/interaction closures, tests
the torch approach/facing/footprint, checks asset routing, and checks script
syntax. No physical Android run is claimed.
