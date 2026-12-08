# Original chest and indoor pot sounds

Reproduce with the privately supplied clean USA ROM and the same Zelda3 engine:
`python rom_music/extract-interaction.py OWNER_ROM ZELDA3_CHECKOUT PRIVATE_OUTPUT`.

| Game event | Native APU input | Source |
|---|---|---|
| `chest.open` | Port 3, $0E | `Dungeon_OpenChest`, `OpenBigChest` in src/dungeon.c write sound_effect_2 |
| `magic.pickup` | Port 3, $0B | src/sprite.c, `Sprite_HandleAbsorptionByPlayer` for magic refill t=7; `kAbsorptionSfx[7]` |
| `pot.lift` | Port 2, $1D | src/sprite.c, `Sprite_SpawnThrowableTerrain` writes sound_effect_1 |
| `pot.smash` | Port 2, $1F | src/sprite.c, `ThrowableScenery_TransmuteToDebris` uses `kSprite_Func21_Sfx[0]` indoors through `SpriteSfx_QueueSfx2WithPan` |

The SFX2/SFX3 queue numbering maps to physical APU ports 2/3 in src/nmi.c. Captured through the cartridge SPC program with a centered pan command in the initial/overworld bank, including silence trim and Opus compression. Captures have distinct PCM hashes and independently decode with ffprobe. Don't commit the ROM, APU bank, captures, or generated private manifest; only extractor/source/docs belong in GitHub.
