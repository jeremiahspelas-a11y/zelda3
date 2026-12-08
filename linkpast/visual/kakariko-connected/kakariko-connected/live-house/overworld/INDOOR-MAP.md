# Current room sprite map

Use the normal map button or tap the minimap. Once Link walks into a room the map changes, without changing Link's position or the camera. **Back to game** closes it. **World atlas** opens the existing Light World map without leaving the room; outdoors the previous map buttons still do what they used to.

The room canvas uses the same scale and registration as the native room grid. In the castle, the two joined wing transforms select their own room images (96 and 98), instead of continuing to show Central Hall (97). The Secret Cellar image and marker omit the same sixteen padding rows from their visible extent. Link's House uses the measured furniture floor fit, then crops to its native quadrant. Other registered cottage maps are proportional fits to the 3D floor and centered exterior door. The Sweeper Lady's hand-fitted rooms use a clearly labeled footprint until their sprites are individually registered. Missing or wrong-sized room sprites show the best available room grid/outline, not an unrelated sprite. Visibility through a doorway does not change the active room.

The map pauses in-game input while open; it does not create a new game scene or alter collision/navigation. Native room images are requested only as the current room comes into scope, and are hosted privately alongside other world references.

Apply to the built site and test (replace the index path if checkout location differs):

```sh
python indoor_map_patch.py /path/to/site/dist/connected-village/index.html
node indoor-map-test.mjs /path/to/site/dist/connected-village/index.html
```

Reference images are `world/r96.png`, `r97.png`, `r98.png`, `r85.png`, `r260.png`, and the other available native room captures. `world/r260-link-home.png` is the compatible cropped fallback. Keep native art out of the public code checkpoint.

The test exercises the existing game's actual map entrypoint with a mocked browser DOM and real capture headers, not a device browser. It checks the loaded image, player coordinate, collision fallback, close/back state, minimap hook and the generated game scripts' syntax.
