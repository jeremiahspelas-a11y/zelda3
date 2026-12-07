# Light World render culling

All outdoor geometry remains resident after the initial load. This changes draw ranges only. Walking, flying, collisions, terrain, native sprites, room transitions and sound do not switch scenes or stream out chunks.

- **Frustum:** keep the coarse sector reject; then test each occupied eight-unit geometry bin before submitting that range. The village's main scene also rejects offscreen object bounds. Actual mesh bounds include overhanging roots, roofs, and terrain edges.
- **Occlusion:** a small per-frame CPU depth grid accepts only full screen tiles behind real opaque exterior wall triangles. Skip a box only if all its projected tiles are guaranteed behind the same-frame wall depths. No guesses from empty AABBs or stale frames. Skip unsafe near-plane and far-plane cases. Existing indoor cutaways still exclude exterior draw calls.
- **Backface:** enable WebGL face culling only for verified opaque upward ground, regularizing its winding during packing. Water, cliffs, feathers/leaves, thin panels, actors and unknown meshes stay double-sided. Restore state after the terrain draw.
- **Subpixel:** only known decorative meadow flowers qualify. Full scenery, entrances, colliders and covered props have no player-distance disappearance rule.
- **Draw batching:** nearby sectors first, with merged short draw ranges. When the browser advertises [WEBGL_multi_draw](https://registry.khronos.org/webgl/extensions/WEBGL_multi_draw/), bundle disjoint ranges within the same material/face state. A test also exercises the ordinary drawArrays fallback.

Camera sweeps across nine poses logged **31,888,647 → 26,385,390 submitted outdoor vertices** (17% fewer) with no new uploads/evictions. The Castle approach sample fell **2,107,038 → 956,343** (55% fewer), before GPU face/depth rejection. The baseline is the same sector-only renderer and baked data, not an Android FPS benchmark. Fallback draw calls rose from 369 to 554 over all nine views; WebGL multi-draw reduces API submissions when supported. Real device timing is still pending.

For diagnosis, open `/connected-village/?cull=stats` for the readout, or `?cull=baseline` on that path to compare sector-only mode. The stats count submitted geometry ranges rather than claiming hidden pixels rendered.
