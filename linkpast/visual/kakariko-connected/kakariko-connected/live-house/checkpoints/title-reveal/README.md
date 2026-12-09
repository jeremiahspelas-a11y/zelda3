# Title and sword reveal

The full widescreen preview is 22 seconds (660 distinct frame timestamps).
The standalone 7.6-second Triforce preview remains unchanged. Render the slower
lead directly from the three animated meshes, not a slowed screen recording.
Keep the publisher card and the first music cue at their original place in
this remake. Hold once the Triforce settles, fade the lettering onto black,
then drop the sword straight down behind the left side of the Z. Reveal the
landscape only after the sword settles, and hold the completed title for
3.8 seconds. The full original title cue plays at its own speed; the movie
holds a few seconds after its natural ending. No hard white flash.

Registration is based on the isolated original SNES sword in the US
cartridge's final-title OAM layer (x=56..86 at y=38..165, center x=71.5),
relative to the BG1 lettering (x=50..223). A two-source-pixel leftward optical
correction compensates for the thicker modern bevel. The horizontal axis
does not change during the sword's descent. The crossguard is fully visible
and the point clears the subtitle and copyright. Keep the two sources
separate so that the red strokes still occlude the sword.

Private inputs: original BG1 capture, the existing 01, 02 entrance and 03
PNGs, the owner-provided title cue, and the castle/lake plate land.png.
Do not add media or cartridge bytes to the public source branch. To
recreate the long cut with Python/PIL, NumPy, SciPy, ContourPy, Inkscape,
ffmpeg and ffprobe:

1. Run `python checkpoints/title-reveal/trace.py dist/title-rom-reference/main-title/bg1.png "$layers/logo.svg"`.
2. Render the traced SVG and title-sword.svg on transparent backgrounds with Inkscape to `"$layers/logo.png"` and `"$layers/sword.png"`.
3. Copy `assets/title-reveal/land.png` from the private project to the layers folder.
4. Run `python checkpoints/title-animation/render.py dist/title-art --extended-lead "$layers/lead.mp4"` and `python checkpoints/title-reveal/reveal.py dist/title-art "$layers"`.
5. Run `sh checkpoints/title-reveal/join.sh dist/title-art "$layers"`. Copy viewer.html to dist/title-art/reveal/index.html. When the opening-audio-cues checkpoint is present, apply its native cue mix to this render before running the visual regression test.
6. Run `python checkpoints/title-reveal/test.py dist/title-art`.

The title preview's Start game action still opens Player Select. Player
files, save data, and the existing playable prologue are untouched.
