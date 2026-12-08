# Playable rainy opening

Default and explicit prologue routes open inside the existing house. Preserve `?start=home-play` for immediate controls and `?start=home-stage` for the no-dialogue staging views. No prior save is changed by the intro.

Begin is a real user gesture for browser audio. Original ROM messages 0x1f and 0x0d supply textbox text, type speed, wait commands, scroll order and page advances. The wake uses the ROM's 16 color steps at one per four game frames; the uncle starts cue 03 when the warning opens. His provided walking clip is blended over his supplied idle rig. The west and south legs use 64 and 224 frame windows, fitted to the existing 3D floor and physical hinged door. Young Link's sheet and sleeping pose are preserved; the rise and hop hand off into ordinary controls. This covers the opening and walk outside, not the subsequent castle or sword handoff scenes.

The sword is rolled 90 degrees about its existing grip axis, so the cutting edges run toward and away from the uncle rather than presenting the broad blade face. The shield's mount is unchanged. Rafters share the warm wood treatment; the door keeps its modeled silhouette, original color bands and collision, with lower-contrast, distance-filtered fibers instead of pixel grain.

Original SPC captures: outdoor rain 01 on port 1, thunder 54 on port 2, glyph 12, message 36 and door 21 on port 3. Music and effects keep their independent settings. Rain persists through the door and is low-pass filtered indoors; visible rain and lightning only appear outside. Accessibility: the lightning overlay obeys reduced motion, with one subdued flash on an eight-second minimum interval. The original ROM files and compiled media remain private.

Validation commands: `overworld/rainy-opening-test.mjs`, `play/world-launch-test.mjs`, `overworld/uncle-tableau-test.mjs`, `equipment/uncle-actor-test.mjs`, and `overworld/link-home-door-test.mjs`. Compile the main shader with GLES2, with and without derivatives. These checks don't substitute for testing on the owner's Android device.
