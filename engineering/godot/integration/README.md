# CP031 — ten-library integration checkpoint

Base: CP030 (8f5ab3234760d9f9bf720ae20067ddbcd2964457). Existing character ground-contact lab, private actor and owner-only deployment remain unchanged. All 10 sources are pinned in libraries.json. This is an additive engineering lab, not a production world migration. Source pins are upstream reference revisions, not a claim of binary compatibility or versions bundled in Godot.

## Execute
- `python3 stage.py --validate-only`: validates the lock.
- `python3 stage.py --cache /absolute/outside/repository/cache`: checkout and verify all 10 sources; no code execution from upstream and no modification of original project. Submodules and build dependencies must be resolved by their respective toolchains before compilation.
- `bash check.sh`: import and run synthetic Godot lab, fail if navigation bake/path or rigid-body collision fails.
- From engineering/godot: `bash build-web.sh integration/lab /tmp/cp031-web-new` uses CP028's unchanged single-thread exporter. That helper currently quits after 60 iterations, so the separate check.sh is required for the full timed test.
- Actual Android test: run the fresh export on an owner-only host; verify touch drag, paths, collision, frame pacing. No private asset should be added to this public repository.

## Integration boundaries / acceptance gates
| Dependency | Route into the existing project | Required test before production |
|---|---|---|
| Jolt | Engine setting in isolated lab; compare CP030 actor physics on unchanged and Jolt backends | collision and gait residuals on native and Web |
| Recast | NavigationMesh bake and path query in lab | paths around village walls and doorway widths; crowd load |
| FastNoiseLite | Deterministic synthetic heightfield in lab | border samples and canonical region alignment |
| meshoptimizer | Godot glTF import LOD path; standalone candidate for GLB optimization | compare triangle counts, error, skinned weights, silhouettes |
| Terrain3D | Native plugin on a copy of approved region, data import; do not replace map by noise | seams, surface height, collisions; extension-compatible Web templates |
| Effekseer | Godot 4 addon; route gameplay hit/throw events to authored effects | visible hit and leaf/pottery bursts, frame cost, Web export |
| Voxel Tools | Isolated cave region, persistent edit deltas, separate chunk budget | dig, save/reload, boundary and Web checks |
| Material Maker | Author offline PBR maps; import outputs via Godot | before/after grass, stone, timber visuals; memory and material count |
| ozz-animation | Offline/native animation sample/benchmark first, glTF converter and original clip comparison | same bone order, pose errors, CPU time and sole-contact deltas |
| bgfx | Separate native rendering benchmark using same synthetic asset; no second renderer in Godot process | compare memory, frame time; no claim of Godot runtime integration |

Do not install arbitrary latest addon binaries against pinned source without recording the exact source/binary mapping. GDExtension requires matching Godot templates; test compatibility renderer, WebAssembly and threading requirements. An engine module and standalone upstream HEAD are not necessarily identical. Do not add bgfx as a replacement renderer or ozz as a second animation runtime without a measured gain and a deliberate architectural change.

## State at commit
Source lock and checkout tooling implemented. Three built-in technology paths wired into a synthetic lab; execution pending. Seven further paths remain unimplemented as production integrations, including meshoptimizer asset measurements. No new private preview or hardware test claimed.
