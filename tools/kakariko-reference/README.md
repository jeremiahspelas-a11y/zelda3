# Kakariko original-map and motion comparison

This source-only checkpoint extends the V32 comparison in a separate branch. Do not commit ROMs, emitted maps, sprite pixels, private builds or personal saves here.

## Rebuild privately
1. Get a local checkout of Zelda3 at source commit `ad64140b127a118a4e358bd4490190f0851573fb`. With Pillow and PyYAML, run `python assets/restool.py -e -r /absolute/path/to/your-us-rom.sfc` there. Output must remain private.
2. Make a private working directory and copy this tool folder into it. Copy V32's original `index.html` to that tool directory as `v32.html`. Copy the code-only `link-body-frame-map.json` from PR #2's branch (`linkpast/reference/fixtures/`) to the tool directory.
3. From that tool directory run `python extract.py /path/to/pinned/checkout /path/to/your-us-rom.sfc private`, `python compose.py`, then `python build-preview.py`. Serve the single HTML file locally or to the owner only. It references no ROM bytes. If hosting a private download, package only reference files from `private/`, never the ROM or `zelda3_assets.dat`.

## Evidence and limits
Verified USA ROM, matched repository checksum. Recovered a 1024×1024 tile render covering quadrants 24, 25, 32 and 33, 13 entrances, 2 well opening cells, three story-phase spawn lists and a three-phase animation with 216 visibly changing positions. Composed 36 Link body frames, idle + 8 walk poses per 4 directions. Equipment, full NPC animation sheets, gameplay overlay, other areas and interiors are outside this first pass. The animated 3D lake uses the original 9-tick phase cadence with newly authored shading; two first-visit Cuccos use source spawn points with an interpretive 3D hop. This is not a playable 3D Link model or a byte-for-byte replay of NPC AI. Browser checked the original view, phase switch, walk direction, pause, and the 3D Cucco camera. Physical Android not tested. No original baseline file changed.
