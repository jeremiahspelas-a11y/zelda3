# Castle soldiers and Fighter’s Shield

## Original art and the fit

Green ($42) and Blue ($41) armor keep the same shield and should not inherit their armor colors on the face. The south-facing references show a rounded copper border, ivory center and an umber mark with spread shoulders; trace those boundaries as curves, not raised squares. The back is a 3D interpretation, not an independently recovered view from the cartridge. It has two parallel upright leather arches, perpendicular to the forearm length, with open tunnels across both and four riveted mounts. Both sit on the imported forearm rather than following the hand. The original Knife Guard ($4B) is drawn using the same head tiles but a different combined body and gear tile. Its front sprite has a gold-brown off-hand shape. The 3D Knife Guard intentionally follows the shared soldier design: same 1.92 m body and dual-loop shield, and only the short blade changes. The sprite alone does not establish a shorter 3D height or identify independently rendered shield art.

Only Link’s Fighter’s Shield has a silver rim, cobalt surround and steel-blue inset. Its RGB values come from the locally extracted native starter palette. Use a curved shell and beveled layers instead of a sprite extrusion. Keep the original blocking and stowed sockets; the story still hides all gear before the passage handoff. This updates the playable Link and the guard studio, not the guard placements or guard gameplay.

## Rebuild and checks

With the existing private Site output and private young Link source assets, apply the shared shield module and starter gear to `dist/connected-village/young`. Guard studio build: `python build_castle_guard_studio.py <private Sentinel GLB> <site>/dist/castle-guard-studio`. The studio uses a fixed-palette rebuild for the pair and the existing variants. Body GLBs do not include the live equipment.

- `node shield-variants-test.mjs "$(realpath <site>/dist)"` verifies both arm openings, 1,296 pose samples, clearance for sampled weighted forearm vertices, palette isolation, skin/shield orientation, and unarmed/stowed/raised draw behavior.
- Opening campaign checks should still preserve the Lamp, dialogue, and one-time grant behavior.
- The source-only branch excludes the private original sprite exports, ROM, body GLBs and extracted audio.
