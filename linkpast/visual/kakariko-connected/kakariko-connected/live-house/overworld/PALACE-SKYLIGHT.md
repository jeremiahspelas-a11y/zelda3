# Secret bush pickup and skylight

The original ROM's 2×2 terrain cells remain authoritative. The visible dirt and masonry follow a shared 48-segment rounded-square profile, with lip bevels and rounded throat. The outer rim touches the existing half-tile terrain, and the underside touches the existing vault with no ceiling swap.

- A selects the in-range prop Link is facing, not the nearest off-angle object. Walls, different floor heights and glove requirements filter this selection. On contact, remove the ground instance before attaching the carried instance.
- Once the secret bush clears, finish the lift and release any held direction before starting a new movement. The fall triggers only after a fresh step inside the rounded mouth's player clearance. The same X/Z reaches the floor, and the camera eases down without clearing the scene or resetting Link. The original reveal and fall/landing cues fire once at the existing events.
- From beneath the opening, drag up or press **Look up**. The aim follows the same 3D opening. The vault and throat occlude the reflected daylight/rainy sky pass in the depth buffer; only a sightline through the opening sees sky or the outside edge of the terrain. The roof stays present on landing. Restored story checkpoints remember the cleared bush.
- A previous frame error came from accessing the renderer's main-loop-only shadow-map variable from an independent pass as soon as the aperture was drawn. Both portal passes now save and restore their actual shader uniform. The cellar sees only the two nearby terrain sectors through the hole.

Reproduction: apply `palace_skylight_patch.py` and `lift-intent.py` to the compiled private game from `PALACE-CELLAR-LIVE.md`, then `palace_shaft_lifecycle_patch.py`. Do not commit the private game bundle. Run the loop files `lift-intent.test.mjs`, `palace-shaft-lifecycle-test.mjs`, `palace-continuous-shaft-test.mjs`, and then `palace-skylight-gles.py` with the test-emitted mesh. Source only on GitHub.
