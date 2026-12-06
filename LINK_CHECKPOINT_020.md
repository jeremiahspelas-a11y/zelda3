# Young Link integration checkpoint 020 — UV renderer candidate

Parent checkpoint 019: e911bfb52e7e33a29c22299e1cd9edaf46b7e590.
V34 source index.html blob: 24ee7ba49ca87a110c08c3213555b738ba7711f6 (must remain 24ee7ba49ca87a110c08c3213555b738ba7711f6).
Host adapter blob: f45a63bf674862a1c0a446237ad5e5aff783dfe8.
Private runtime remains checkpoint 018 SHA-256 a607bcaca4a78fd9e2a75ba900a3bdea7ef32a456a2f49a7974a878a18e0d9eb. No runtime or Nintendo asset pixels were uploaded.

## Implemented
- Full per-fragment UV sampling for Link in the existing village WebGL program and depth buffer; same projection, world lighting, camera and original geometry.
- Material-local UV ranges, linear filtering, clamped textures, alpha cutout, cached texture allocation, and restoration of active texture, binding, pixel unpack flags and shader mode.
- Canvas fallback remains the CP019 vertex-color approximation; not a full texture viewer.

## Evidence
- CP019 + CP020 patch anchors all matched the original 3,302,196-character V34 document; patched document length 3,303,295. One executable inline village script parsed; loader script parsed.
- Synthetic WebGL API mock: two material ranges rendered twice (0/3 and 3/3 vertices each), two uploads total, exact distinct UV coordinates retained across both draws, active texture restored. This tests host logic, not real GLSL compilation or GPU output.
- Original village blob unchanged. Character runtime absent from this session's mounted files and Library search; real private runtime and whole-village visual test unavailable.
- No public deployment. No claim of Android usability or actual character texture appearance.

## Tracker: 19/27 confirmed (unchanged)
CP020 implementation is a candidate, not a passed milestone. Next gate: recover private CP018 HTML matching hash, test real shader link and textured animated mesh in original V34, confirm depth occlusion and no village regression. Then locally correct north annex door headroom, unblock all nine exterior door transitions, retain camera and architecture, test private Android HTTPS viewer. Never substitute an old or asset-free preview for the requested playable result.
