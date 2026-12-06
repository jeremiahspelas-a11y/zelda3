# CP024 — runtime loader and textured rendering candidate
Parent CP023 b564eb0dc699d597e709bc42f256c6dfb504e3aa.
Viewer: https://chatgpt.com/space/page_4abf9403f8448191a7d8e14e95c041ad
Current visualization: visualize:fde1_bGliZmlsZV9WM24zVHRJSUg4X3p2SDdmLUgwV213_FileDrive_3ad78b3f98948191ac5b7dbbb1d4881e
HTML SHA256: b28e5b0ca8d8b7fad8921d533afb1e6a708e1ff7f06b0102c2cbb6cddcc81805, 515978 bytes.
Previous CP023 visualization: visualize:fde1_bGliZmlsZV9iNTVnNHdiYjVXR0Z6LXZaTGVPVHdn_FileDrive_3ad78b3f98948191ac5b7dbbb1d4881e (previous source SHA256 2aafdc02225d1ecab0318b61fbf8bf9415e34c03ba8bf38928a692eaba75f585). Original V34 unchanged.

## Implemented and tested
Recovered exact CP023 HTML from Page reference. Added local CP018 HTML input; only exact SHA256 a607bcaca4a78fd9e2a75ba900a3bdea7ef32a456a2f49a7974a878a18e0d9eb can be loaded. Enforces version 1 bridge, 14 materials, 5172 vertices, finite geometry and UVs, valid texture dimensions. Shared depth buffer, per-fragment textures, alpha cutout, cached texture uploads, buffer/texture cleanup. Character mesh root aligned to collision position; animation world is flat and presentation-only, not authoritative locomotion. Constant camera magnification across entry/exit. No Nintendo character asset added.
Executed exact saved HTML in hosted Chromium at 390px viewport. Wrong file rejected before execution. Synthetic 2x2 texture/one triangle bridge displayed through both room states with zero reported GL errors. Exterior 8922 triangles, interior 6688, open secret 6676; two transitions and exact return to start (-6.97,0,11.87179), 79 frames. Clearing runtime restored probe. Actual CP018 not loaded. Screenshot result exceeded response limit; no visual screenshot acceptance claimed. Page readback confirmed updated artifact.

## Next gate
CP018 asset was generated only in earlier sandbox, not committed or found in Library. Recover earlier runtime HTML via original conversation or user upload; do not use Dot placeholder, do not pretend triangle fixture is Link. Verify actual mesh, textures, idle, gait, direction, combat/equipment and horizontal foot locking with real bridge. Test actual Page sandbox file picker and Android; nested runtime access/security context not yet confirmed there. Adapt authoritative room-aware locomotion before character gate acceptance. Preserve original CP023 and V34 assets. Tracker remains 19/27 verified.
