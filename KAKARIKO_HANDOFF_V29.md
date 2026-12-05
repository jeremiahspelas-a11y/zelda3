# V29 living landscape
Implementation dbfdaaee12bb0b3e51541dc101da822f0efada7d; index blob 4da609a1386d90d115b4b445f5ae328255e4ccf0. Based on V28; no embedded geometry changes.

Grass vertex animation bends tips while roots remain anchored; weather influences wind amplitude. Randomized clump fade at 12–22 units, vertex cull beyond 24; map overview skips grass. 49 building/stair/lake exclusion footprints with clearance; reused terrain mask instead of rasterizing twice. Idle close perspective redraw capped at approximately 20Hz, map 8Hz. V29 deterministic audit: 632 clumps, 7584 finite vertices, all root mask/height/obstacle checks pass, 2097 original parts; JS syntax and re-fetched blob verified. GPU link/render, Android FPS and external preview remain untested. Original asset mesh not imported.

Next: visual acceptance, terrain height exceptions, contact shading, improve grass atlas variety and density if profiling permits, rain/wetness. Preserve earlier branches and do not merge master until accepted.
