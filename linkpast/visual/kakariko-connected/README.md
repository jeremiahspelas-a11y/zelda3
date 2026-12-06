# Connected Kakariko browser game

This is the source-only continuation of the Kakariko playtest on the existing `agent/dot/kakariko-playable-rom-link` branch. The private build uses an authentic N64 Young Link in the connected terrain; the older placeholder from this branch's history is no longer part of the playable build. This is not the separate Godot project.

- Playtest: [Kakariko with Young Link](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=lake) (owner access).
- `RELEASE.md` records the matching private deployment, exact source version and verification.
- Public GitHub stores implementation, tests and the recovery recipe only. Do not upload a ROM, game model, reference sprites, extracted asset tables, ROM audio captures, or a configured playable build. Keep those inputs in the owner-only working copy.
- Before each playtest update, sync reviewed source here, preserve earlier releases, and record the private deploy that was actually verified. Do not rewrite branch history or change the Zelda3 default branch as part of a Kakariko playtest.

## Recover and run

1. In the existing owner-only workspace, keep `kakariko-reference/private-site`, the unmodified `kakariko-connected/live-house/baseline.html` and the locally generated references used by it (including the private production lockfile). Do not replace the baseline with a generated `dist` file. A public checkout alone is deliberately not a complete game.
2. Overlay the `kakariko-connected` and `young-link-import` directories here into that workspace. Keep the owner's Young Link source at `young-link-import/source/oot-22deba2f42229ddd.glb`; the integration verifies its exact SHA-256. The `atlas/README.md` and `SPATIAL-INTERIORS.md` document regenerating world inputs from an authorized local copy.
3. Generate the private [ROM soundtrack](kakariko-connected/live-house/rom_music/README.md) from the owner’s ROM. From the workspace root run `bash kakariko-connected/live-house/check-module.sh`. Serve the private Site's `dist` over local HTTP and test `/connected-village/?play=well`. Test Android touch on hardware before making device-performance claims.
4. Publish only the owner-only Site. Historical experimental rigs and the current Game and Godot checkpoints are separate; do not restore a prototype as the current actor.

Read [the coordination handoff](ORCHESTRATION.md) before taking over shared work. The owner-only [production board](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/production/) records scope and coverage.
