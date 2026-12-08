# Original covered-entrance reveal

The USA ROM cue is APU port 3 command $1B, taken by both lift and cut paths from
`Overworld_RevealSecret` (src/overworld.c), previously missing from the castle bush.
Trigger only after the committed original palace prop removal; failed actions,
ordinary bushes, returning to the already opened passage, and chest receipts
do not call it.

Prepare private source media using `python rom_music/extract-secret-reveal.py OWNER_ROM ZELDA3_CHECKOUT PRIVATE_OUTPUT`.
Apply `secret_reveal_audio_patch.py` after prop/interaction changes, and run
`node rom_music/secret-reveal-audio-test.mjs PATH_TO_INDEX`. The ROM, cartridge
capture manifest and Opus stay private; only scripts, tests, and this note are source-controlled.
