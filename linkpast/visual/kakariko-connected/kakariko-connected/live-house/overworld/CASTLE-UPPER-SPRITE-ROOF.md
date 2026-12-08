# Native Castle upper roof courses

Owner-27 native atlas pixels, origin (64,-32), scale 16 px per world unit:

| Entrance | Cream crown range at row 16 | Cobalt mouth at row | Fitted aperture axis |
|--|--|--|--|
| #3 | [216,408) | [280,328) at 64 | (83,-28) |
| #5 | [616,808) | [696,744) at 64 | (109,-28) |
| #36 | [424,600) | [488,536) at 112 | (96,-25) |

The cream crown is overhead projection, not a ground or collision footprint. Three stepped pale stone cap volumes now join the existing gallery bearing roof, limited to its footprint. Their lower walls front the original aperture plane, entirely above each arch, and the narrower top transitions into the keep. This changes exterior render geometry only; no roof volumes become walkable, no new collision, no footprints move, and the Central #4 hall portal and original ramparts remain untouched.

Integrate via `castle_upper_sprite_roof_patch.apply(existing_site_html)` after existing Castle sources are installed. The transform attaches to the existing exterior emitter, currently enabled only in upper-gallery reviews. To expose this in normal play safely, render the existing bearing gallery mesh as well (without enabling the Central vestibule flag, which would disable the live hall portal). Do not activate unsupported roof pieces independently of their bearing geometry.
