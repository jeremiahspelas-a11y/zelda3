# Opening audio cues and visual reference standard

Build modern artwork from the cartridge map, tiles and palettes. Match the
old framing, layout, silhouettes, layers, palette relationships and event
order, but render the title, interiors, and game interfaces in the remake's
style. Original sprite/tile captures belong in the clearly labeled private
reference views, not pasted over the finished art. Preserve prior play modes
and references when upgrading an unfinished area.

## Source of truth and coverage

The original US cartridge was run headless with LakeSnes at
`9db90b86e46a377609305e298dd92d71cd1d4c8a`. The traced CPU writes recorded
music 01 at original frame 392, sword swoosh and contact on port 2 at frames
851/856, title fade then music 0B for file select, port 3 cursor, port 2 letter
and accept, and the file-load handoff into the bedroom. The rain starts
before the first text tick. Track 03 starts at the uncle's speech, not on
the title or before Zelda's warning. Invalid/empty and confirmed erase
commands come from the select/name/erase routines. Do not substitute
fabricated effects when a native trigger has not yet been verified.

The 22-second video stream is identical to the approved previous render.
Its native soundtrack starts 6.523 seconds in. The swoosh precedes impact
by 83 ms (five original frames) and the contact sound lands on the already
modeled 15.780 second impact. No visual assets were changed. Menu music uses
the original track 11 loop points and starts when the browser allows audio,
usually on the first interaction. The original cursor, typing, select,
blocked and erase effects are separate from music and respect the same
persisted preferences as the game. A native confirmation and short music
fade accompany entry to the existing game; no changes to saves or bedroom
behavior. This is not an audit of every gameplay scene.

## Reproduction

Given the verified owner's ROM and the pinned emulator:
1. `bash checkpoints/opening-audio-cues/build-capture.sh "$LAKESNES" "$LOCAL_TMP"`
2. Trace without changing SRAM: `"$LOCAL_TMP/capture" "$ROM" 5535 trace 1100:3 1200:0 1350:0 1500:3 1720:0 $(seq 2000 120 5500 | sed 's/$/:0/')`.
3. `python checkpoints/opening-audio-cues/extract.py "$LOCAL_TMP/capture" "$ROM" dist/connected-village/rom-audio`
4. `python checkpoints/opening-audio-cues/apply.py`
5. `python checkpoints/opening-audio-cues/mix-title.py "$APPROVED_TITLE_MP4" dist/connected-village/rom-audio "$NEW_TITLE_MP4"`. Place the result in the existing reveal directory; do not use the same input and output path.
6. Run `node checkpoints/opening-audio-cues/test.mjs`, `node checkpoints/title-file-management/test.mjs`, `node checkpoints/opening-storm/test.mjs`, and `python checkpoints/title-reveal/test.py dist/title-art`.

The browser check uses a separate local origin. Create only a disposable
duplicate, check its native erase feedback, and discard the duplicate.
The public GitHub checkpoint stores event documentation, adapter source and
tests only. ROM bytes, extracted sounds and private rendered media remain
on the owner-only preview.
