# Green and Blue Soldier audio, types $41/$42
These sprite types share `Sprite_41_BlueGuard` in src/sprite_main.c. They both have base flags $61 / flags5 $91 (src/sprite.c); physical SPC ports are mapped explicitly through src/nmi.c.

- `enemy.soldier.parry` = port 2/$05, only when the sword hitbox overlaps the guard weapon hitbox and `Guard_ParrySwordAttacks` calls `Link_PlaceWeaponTink`. This is not shield damage or a generic block cue.
- `enemy.soldier.charge` = port 3/$04. During chase state 4, `Soldier_Func12` queues this on its first permitted phase tick and sets sprite_G to keep it from repeating until the guard leaves that state. It is not a separate sword-swing sample.
- `enemy.soldier.hit`, `enemy.soldier.death`, `player.hurt` use the same already-verified captures as the Knife Guard version: port 3/$1C, port 3/$09 and port 2/$26 respectively. Ordinary sword swishes still belong to Link's attack. No stock separate soldier swing or shield-block playback is installed: these flags lack the $20 incoming projectile shield gate.
- Captures use the privately supplied clean USA ROM and the existing SPC/DSP capture at centered pan; native per-entity positional pan is outside this patch. No generated assets or ROM may be committed to public source.

    python rom_music/castle-soldier-extract.py OWNER_ROM ZELDA3_CHECKOUT PRIVATE_OUTPUT
    node rom_music/castle-soldier-audio-test.mjs INDEX INDEX_DIR/rom-audio

Apply the installer and patch after Knife Guard audio is installed. Engine event gates are separate from the bus test.
