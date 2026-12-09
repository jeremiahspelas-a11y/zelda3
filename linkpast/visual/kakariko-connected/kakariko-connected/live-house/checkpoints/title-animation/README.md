# First Triforce motion study

The first two private art files remain untouched. Reproject the three fronts
of frame 02 onto independent bevel-edged volume meshes. Measured positions
and an orthographic pose fit preserve the visible separate-piece composition
at 3.55 s. Give each piece its own timed path, depth and angle. The models
match in proportion and come into alignment at 5.62 s. The third full-HD
still is a render at 7.25 s, not a separate generated image. The start and
copyright planes are from the preceding artwork.

`python checkpoints/title-animation/render.py dist/title-art` recreates the
geometry, PNG and 228-frame 1920×1080 silent H.264 master from frames 01/02.
Optional private review mix: add the existing cartridge-derived title cue at
2.28 s, fade at the end, preserve the video stream using `sh checkpoints/title-animation/mix.sh`. `motion/index.html`
provides playback and three ways to inspect the beats. This is a title
motion preview, not a change to the live game's start sequence. No ART, ROM,
or audio is needed to read this source checkpoint, and derived art and audio
are distributed only through the owner-only preview.
