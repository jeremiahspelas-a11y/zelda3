# Room 85 Knife Guard audio

Only the real Knife Guard encounter cases are covered. Reproduce privately:

    python rom_music/knife-encounter-extract.py OWNER_ROM ZELDA3_CHECKOUT PRIVATE_OUTPUT

- Guard struck: `enemy.knife.hit` = physical SPC port 3, $1C. Native
  `kSpriteInit_Flags[0x4b]` is $61 (no $02 override), `kSpriteInit_Flags5[0x4b]`
  is $91 (has $10, lacks $20 shield gate). `Sprite_GiveDamage` writes $1C via
  `sound_effect_2`, which `src/nmi.c` forwards to APUI03.
- Guard defeated: `enemy.knife.death` = port 3, $09, from
  `Sprite_MiniMoldorm_Recoil` at lethal damage via `SpriteSfx_QueueSfx3WithPan`.
- Link wounded: `player.hurt` = port 2, $26, from
  `Link_ControlHandler` at damage application via `Ancilla_Sfx2_Near(38)`.
  Mere overlap during no-damage frames should not play again.
- Sword misses retain the regular sword-swing cue. No synthetic shield block is
  assigned to this native unshielded guard. Audio files are centered recordings
  of the cartridge SPC code, not an assertion of original position panning.

Apply `knife-encounter-audio-patch.py` to the assembled private index, and run
`node rom_music/knife-encounter-audio-test.mjs INDEX INDEX_DIR/rom-audio --encounter`.
Exported media and decoded/bank data stay outside public Git.
