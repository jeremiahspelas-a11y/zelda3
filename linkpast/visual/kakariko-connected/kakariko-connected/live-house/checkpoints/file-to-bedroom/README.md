# File-select to bedroom

Replay of an unmodified US cartridge in LakeSnes (SHA-1 in timing.json).
Fresh SRAM was used only in memory. After registering a name the real game
returns to Player Select. Confirming the named file next produces two
simultaneous commands: port 2 $2C (audible confirmation) and port 0 $F1
(fade file-select music). The menu goes black, port 1 $05 clears ambience,
then $03 starts indoor rain just when the bedroom aperture initializes.
$05 does not produce a separate audible cue from silence. This sequence
does not issue a separate opening-iris whoosh. The first visible text
tick ($0C) follows the reveal.

Captured frame pairs and exact boundaries are in timing.json. The aperture
begins over the sleeper around native x=72, y=86. At frames 1805 and 1810
its visible bounds imply a width:height ratio close to 2:1. The room is
open by frame 1835. This is an outgoing fade to black, not an outgoing
circle, then an incoming wide aperture. The original title sprite tiles
are not a cutscene and are not composited into the modern version.

## Adaptation

The previous preview left Player Select after 190 ms, truncating the
464 ms confirmation. Now the fade to black and music fade begin immediately,
but navigation waits 510 ms when effects can play. There is still no
arbitrary loading pause. The existing 3D renderer continues its real
readiness checks for the room, floor and characters. Its first complete
bedroom frame projects Link into the actual viewport and starts an
approximately 583 ms wide iris centered there. Reduced motion uses a
short opacity fade. The native rain and dialogue engine carry on unchanged.
Menu state resets after back/forward-cache restore. This does not alter
slot data, checkpoints or late-game reload location rules.

## Verification

1. Run the opening-audio capture with the inputs in timing.json, logging
   the late port-0 write (do not suppress it). Run the title-reference frame
   capture over frames 1710–1845 every 5 frames to compare the aperture
   with the separate original layers.
2. Apply the older opening-audio-cues checkpoint, then `python
   checkpoints/file-to-bedroom/apply.py`. Run the new test.mjs plus the
   existing file-management, storm, continuous-opening and house-to-cellar
   regression checks.
3. On a local-only origin, open a test file from Player Select. The browser
   should end with `data-rom-iris="complete"` and Zelda's text rendered on
   the existing 3D scene. This was verified in desktop Chrome; the pure
   geometry test covers both landscape and phone portrait layouts.
