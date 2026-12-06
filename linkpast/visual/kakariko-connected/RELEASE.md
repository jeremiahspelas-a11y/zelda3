# Light World sprite underlay and Sanctuary exterior

- [Play Sanctuary with the sprite underlay](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=light-world&start=sanctuary-yard&overlay=1)
- [Inspect original sprites, collision, and elevation notes](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/sanctuary-elevation/)

Owner-only source `687d2a9a81c002d8a0a17327c6f085b033b918b3`. Rollback `c5d4fcb855058a16659ecb93d02b0008ce7e3cdf`. Toggle **Sprite underlay** in the 3D preview. Same terrain X/Z, unchanged movement/camera, same architecture and foliage. Kakariko and standard Light World controllers are preserved.

Reviewed the original sprites and collision across Northern Pond and Sanctuary, plus the screen above the chapel. The west shelf is raised; the path and courtyard stay level; the porch rises locally; the river stays below its bank. Absolute heights are reconstructed, not stored as distances in the ROM. This is a first exterior pass at Sanctuary, not a finished Light World or complete chapel interior.

Verified with source crops, diagnostic geometry render, both GLES2 configurations, full movement/registration regression gate and the comparison controls in an automated harness. Cloud browser startup timed out. Android remains unverified.

Private deployment: `appgdep_6b156f07fc748191b3f0c2da981a8bdb`.
