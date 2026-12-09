# Castle guard footwork and charge

The SNES guard's [source reconstruction](https://github.com/snesrev/zelda3/blob/master/src/sprite_main.c#L4735-L4759) fixes the original chase speed and charge cue. The 3D spacing is adapted from Ocarina's [Stalfos sideways motion and wall response](https://github.com/zeldaret/oot/blob/main/src/overlays/actors/ovl_En_Test/z_en_test.c#L752-L832) and the [Iron Knuckle's approach and committed attacks](https://github.com/zeldaret/oot/blob/main/src/overlays/actors/ovl_En_Ik/z_en_ik.c#L365-L433), not copied game code or N64 animations.

- Sword guard telegraphs a rush with the original SNES cue, closes at the native speed, then circles facing Link. Beyond reach it can charge again; near Link it commits to the existing thrust or sweep. Charging is not itself a hit. Front parries are restricted to guarded phases, not the run or recovery.
- Knife guard has a different timing: short rush, close attack, backstep, and re-entry. The dual group keeps one damaging attack at a time.
- Actual boots and leg chains get distance-driven side and back steps while facing Link. Existing capsule/floor checks, wall probes, swept weapon contact, evasions, hearts, room placements and story equipment gates are preserved.
- New synthesized stone/armor footfalls play only on travel, with stereo position and distance attenuation; original sword, shield, hit, defeat and soldier charge sounds remain. No ROM or proprietary media is added to the source repository.

Run `python apply.py <connected-village>` against the preceding storm/technique checkpoint, and `node test.mjs <connected-village>` to exercise the installed private rigs, actual browser code, collision and audio-event decisions. Physical phone playability and human animation feel require a device playthrough.
