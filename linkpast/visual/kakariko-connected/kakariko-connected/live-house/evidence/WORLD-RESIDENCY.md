# Light World startup and rendering

The default ROM playtest prepares the whole outdoor world behind a single startup screen. The existing sprite-floor atlas, elevations, modular scenery, native collision data, spawn, and indoor routes are unchanged.

- 51 wide terrain/prop meshes and nine authored neighboring buffers are prepared before play begins. Four more Kakariko sectors are already in the main scene buffer. The outdoor mountain entrance is also prepared, as are the authored material textures and the shared atlas.
- The map retains those buffers while Link walks or Fly changes position. The renderer skips a buffer only when its mesh is outside the actual camera frustum, not because the player entered a different map sector. The far plane covers the diagonal of the full map at maximum Fly height.
- Positions and material IDs stay float32. Outdoor colors and normals pack into normalized bytes, reducing each outdoor vertex from 40 to 24 bytes without moving any seams or changing collision. Gameplay can still replace the one affected exterior buffer when Link clears the cellar bush.
- The startup trades a longer initial wait for consistent traversal. This does not add 3D art to still-provisional regions or pre-build every dungeon. It keeps all currently built outdoor content ready.

The emitted game is exercised by `edge-test.mjs`: it opens the default route, delays the texture completion to verify the start gate, warms the actual terrain and model builders, and records draw calls and buffer uploads for separated Fly views. Shader smoke tests separately compile the emitted shaders with GLES2.
