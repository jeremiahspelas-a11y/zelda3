# V26 terrain and weather
Base V25 added630b052518d071dd2da65bbd9137b56a090. Implementation 099016a3969231aad84ae2e1591f7019939489dc; index blob 281e8d0b9f3e8e1c3bea77cc2dfd92692ee76b5b.

23 raised overlay meshes omitted from WebGL rendering, shadow and walk collision passes; original 2097-part geometry remains byte-identical. 1024x1024 material mask blends grass, dirt, gray and tan paving with world-space noise. Two height exceptions retained: part 11 upper paving and 1326 north plateau dirt path; their supporting terrain differs by >.14 units. Sky pass adds animated clouds, approximate cloud shadows, sun disc and glow, clear/scattered/overcast presets and haze. No precipitation yet. Canvas fallback retains V25 surfaces. No new dependencies.

Verification: JS parses; re-fetched index SHA matches; mask counts 793729 unassigned, 214552 gray, 28583 tan, 11712 dirt, no overlapping channels. Full mock DOM/WebGL run passed previewReady, camera mode transitions, sky draw calls, weather uniform updates. Five lower terrain samples at zero, upper path at 2.20513; 204 walk triangles, 558 blockers. Mock does not establish GPU compilation, Android FPS or visual appearance. External preview unverified.

Next: real Android acceptance; remesh two height exceptions without altering stair/approach topology; add scaled normal/roughness detail and foliage, contact shading, then precipitation/wet surfaces. Preserve V25 and do not merge master until acceptance.
