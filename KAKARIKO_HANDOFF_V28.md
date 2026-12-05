# V28 living grass
Implementation b74338308bda124d451f5ec802bc53be24d191f4; index blob a5f438545494a2ebb2628f86944bf424fe8de5da.

Source: supplied grass_medium_01_4k.blend (1).zip. Embedded cropped 80x42 diffuse/alpha PNG; base64 length 1708 and rolling checksum 157387333 match local derived asset. Crossed textured cards, deterministic placement, material-mask exclusion and walk-world height/obstacle checks. 661 clumps, 7932 finite vertices, all root checks passed, 2097 original parts. JavaScript parses. Not the original Blender mesh. GPU compilation, external preview and Android FPS remain unverified.

Next: wind animation and robust distance culling; reuse terrain mask; explicit stair/water exclusion and validate full placement. Keep V28 unchanged as rollback. Terrain height exceptions and precipitation remain open.
