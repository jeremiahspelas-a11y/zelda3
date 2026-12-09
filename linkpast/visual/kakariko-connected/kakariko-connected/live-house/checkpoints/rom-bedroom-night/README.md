# Room $104: dark blue-violet opening

Native region sampled from the verified US cartridge captures: dominant
telepathy floor colours are RGB 0/0/41, 0/0/49 and 0/0/66; violet
trim 8/0/82 and 24/0/66; a quilt highlight 66/57/173. The awake scene
brings back neutral brown timber. Match the family of colours, not flat
pixelation, on the existing authored wood, fabric and skin. Keep tactile
contrast between the boards and the brighter blanket.

The bedroom film uses the blue-violet grade through Zelda's dialogue.
Link's wake motion brings back a softer, dim indoor palette. After
the cutscene the darker palette persists while the player is inside
this cottage at night. The main fragment shader grades just the
cottage footprint at the end of lighting, so rain, sky and geometry
beyond the door keep their previous treatment. HUD, audio, scene
layout, saves and daytime entries are unchanged.

Apply with `python checkpoints/rom-bedroom-night/apply.py`. Run
`node checkpoints/rom-bedroom-night/test.mjs`,
`python checkpoints/rom-bedroom-night/gpu.py dist/connected-village`,
and the existing file-to-bedroom, storm and continuous-opening tests.
The GPU proof samples the actual compiled fragment shader, including
an early-return geometry path, and asserts identical exterior pixels.
Chrome verified the updated state into the replay; the hosted browser's
WebGL screenshot did not capture the 3D layer, so it was not used as a
visual reference or a phone test.
