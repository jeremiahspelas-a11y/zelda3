# Room $55 combat pass

The two Knife Guards stay on their native room-$55 spawn points, health and movement classes. They carry the full-size 3D model's shield, but it does not introduce parry logic. An aligned in-plane lane can still trigger the native rush. Solid terrain, another guard, Link's body and stair-level jumps cannot be crossed by a rush. The alert before the rush is visual only, shown during the end of the existing pause; the original behavior does not gain a separate slash or another hit.

- Added swept contact with the player's and guard's step segments, one hit for overlapping attackers, the original half-heart damage, and a 58-tick cooldown. Inactivity doesn't accumulate damage time.
- Damage to a guard causes a short, swept recoil rather than an instant shift. Sword reach, direction and collision remain distinct from the new movement and animation transitions.
- The shared Sentinel rig blends idle, patrol, alert, rush, contact and recoil using independent pose clocks. Defeated guards fall on the actual floor before clearing. The actual Young Link asset plays its armed or unarmed hit animation and eases back to locomotion.
- Hearts and a local retry are available during the fight. Retry resets the two enemies and health without losing inventory or resetting the opening. It does not add or override any full-game save or continue screen.
- Existing audio routes tested: original $1C enemy hit, $09 enemy defeat, and $26 Link hurt. Contact cooldown and defeat were verified not to retrigger these cues. No ambient or global audio-completeness claim.

To rebuild on the approved private release, run `knife-combat-refinement.py INDEX --actor YOUNG_ACTOR` and `knife-guard-motion.py INDEX KNIFE_ACTOR`. When reconstructing from an older baseline apply the combat encounter installer first. The source-only repository does not contain the cartridge, extracted sound files, or imported model.

Tests: `knife-combat-refinement-test.mjs`, `knife-guard-encounter-test.mjs`, `knife-guard-motion-test.mjs`, `knife-link-reaction-test.mjs`, `rom_music/knife-encounter-audio-test.mjs`; plus existing Uncle and shaft regressions. The private GLB was exercised in the actual Three.js animation code with mocked draw calls. Full gameplay browser navigation timed out; this is not evidence of Android end-to-end playback.
