# V27 surface relief
Branch based on V26, implementation commit 9389bf7d3a6cdab16626d5120407d89ed6457bb0; index blob 0f0d4711048f7d31eb53cf1a18c756c0b7e68782.

Added distance-faded procedural micro-normal perturbation for terrain, rounded cobblestone bevel shading based on existing signed-distance stone contours, and material-dependent specular weights for grass, dirt, mortar and stone. No external dependency, displacement or collider changes. Original embedded geometry line byte-identical to V26; re-fetched blob SHA matches; JS parse passed. GLSL compilation, real browser rendering and Android performance remain untested. The V26 retained elevated terrain exceptions remain unchanged.

Next: actual Android visual acceptance and profiling; fix elevated terrain exceptions with slope-aware remesh and collision agreement; improve foliage/contact shading, then precipitation and wet surfaces. Preserve V26; do not merge master before visual acceptance.
