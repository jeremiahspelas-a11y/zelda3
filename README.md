# Kakariko Reimagined

A mobile-first, interactive 3D reconstruction of Kakariko Village from A Link to the Past. This standalone export preserves the exact V16 viewer from [the original development checkpoint](https://github.com/jeremiahspelas-a11y/zelda3/commit/200c3f1d4f9bae63507d1c648d1d48d38cdaac5e).

## Run
Serve `index.html` from a static HTTPS host and open it in Android Chrome. No build system or external runtime libraries are required. The original development file remains at `kakariko-preview/index.html` on `kakariko-browser-preview`.

Controls: drag to orbit, pinch to zoom, Map view / 3D view, reference overlay, detail views, house interior, bush cutting/regrowth, sun presets and shadow toggle. WebGL is preferred; a software renderer is included.

## Recovery and scope
- Source commit: `200c3f1d4f9bae63507d1c648d1d48d38cdaac5e`
- Exact V16 viewer blob: `64a32b30f625a23317bab2c14578d6c5edb84774`
- Geometry, original reference overlay, shaders, controls, and fallback are embedded in the viewer.
- This export deliberately excludes unrelated Zelda3 engine files from its working tree; original branches and all V1–V16 history remain intact.
- Physical scale and heights are inferred; the original map is the layout reference. Not yet a verified metric-scale simulation.
- Android runtime and public hosting still require verification. No new visual changes are claimed for this export.

## Next development
1. Verify V16 on Android; record renderer, frame rate, load time and any visual regressions.
2. Preserve the map footprint and building proportions; verify interiors against original sprite maps.
3. Continue realistic materials, organic hedges, vegetation and modular architecture without replacing the existing scene.
4. Create a separate repository if desired and transfer this branch's files. Keep source checkpoint and attribution.

This is a fan reconstruction. Original Zelda imagery and names belong to their respective rights holders. Do not infer an asset redistribution license from the upstream engine license.
