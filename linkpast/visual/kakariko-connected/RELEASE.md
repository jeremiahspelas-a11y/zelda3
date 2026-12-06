# Light World checkpoint: Western Well

Owner-only playtest: [Western Well](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=well) and [production board](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/production/). Press A at the mouth. Head around the rock on the left to the raised shelf; the pool and east stairs lead back out. Chest progress persists within the same browser profile.

- Private deployment: `appgdep_6b150a8fdaa881918d7e676b9a30033e`, private source `55d496b230ab1b4f630e3ff7ed605050f75b74f3`; no ROM, assets, build files or private lockfile in this GitHub update.
- Source checkpoint covers the intermediate forest and map work, including 13 Light World screens, 14 tested two-way trails, 416 registered tree anchors, the Terrace loop, the protected production gate and the Western Well gameplay slice.
- Room 47 uses native drop 128 and exit 57, both collision layers, reusable shaders and the same proportioned Link. Three original 20-rupee chests save wallet and claimed state atomically. The special bomb chest and bomb-gated Heart Piece are not wired.
- Verified: GLES2 shader compile/link, source/collision registration, full map crossings, desktop browser mouth and interior render, integrated drop/action/chest mesh change/walk/return, fresh-context save and no double award, and the pinned actor tests. Native Android handset performance is not verified.
- Next: complete Well item progression or open Northern Pond → Sanctuary Grounds using the registered openings; keep Dark World reference-only. See [GitHub coordination](ORCHESTRATION.md) for ownership, branch safety and handoff.
