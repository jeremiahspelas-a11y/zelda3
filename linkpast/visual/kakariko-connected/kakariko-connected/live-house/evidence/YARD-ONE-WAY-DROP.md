# One-way step down from Link’s yard
Hold the stick toward a clear edge from above. A brief hold avoids accidental drops while brushing the side. The movement ray must cross the actual top and toe of the modeled hill, point outward, and reach walkable lower ground away from water, fences and props. From below the face still blocks. The dirt path remains the way back up.

The existing airborne movement state carries Link's movement toward the safe landing. He stays at the upper grade until he reaches the crest, then falls with gravity while moving forward into the real lower plane and plays the existing landing animation. This does not add climbing or change ledges anywhere else.

The integration test starts at the normal spawn, checks the short hold and its reset, exercises the real walking router, advances the game’s flight step through landing, attempts the reverse approach, and checks the nearby rock remains solid.
