# Facing correction

Sprite rows are named for the direction Link faces, not the camera location. The east-facing ROM row goes on the west camera (-X), which sees Link facing right; the west-facing row goes on the east camera (+X), which sees him facing left. The face points along Blender -Y / glTF +Z. Do not fix this by rotating the downstream camera or swapping front/back button labels. The cap crown is inferred from the ROM's green cloth colors rather than stretching unseen front headband colors across the overhead surfaces.

After rebuilding, run `python orientation-check.py`. It validates front headband vs rear cap, opposing profile landmarks against the source, and silhouette overlap. Checked 97.07% mean matched-view overlap, which was unchanged; outline scores alone cannot detect misoriented side colors. No ROM, render, or extracted pixel data is committed.
