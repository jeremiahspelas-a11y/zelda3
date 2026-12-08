# Zelda hybrid HUD

A Link to the Past contributes stepped hearts, rupees and a quick read of what Link owns. Ocarina of Time contributes the blue contextual A, green B, gold camera button, and a pause menu organized into pages. Z keeps tap-to-lock, tap-to-unlock and double-tap-to-switch from the Android adapter. The camera, collisions, combat, scene and save files are not replaced.

- Hearts show real fractional damage. The three-digit wallet uses the live save, including zero.
- Pause opens to **Equipment**, which lists the actual sword, shield, Lamp and supplies. It is a readout, not a claim that selecting a Lamp or bomb action has been implemented.
- **Map & view** keeps the real room or overworld map, optional mini-map, supported fly mode and current geometry/view tools. **Controls** keeps move/look and combat help out of the 3D view.
- The previous compact UI is available with `ui=compact` and the original interface with `ui=classic`. Existing player progress is shared by all three layouts within the same entry route.

References: [Nintendo’s A Link to the Past manual](https://www.nintendo.com/es-es/games/oms/snes-classic/manuals/zelda/manual.pdf#page=7) and [Nintendo’s Ocarina of Time controls](https://m1.nintendo.net/docvc/NUS/USA/CZLE/CZLE_E.pdf#page=8). HUD shapes are project-authored SVG/CSS; no source ROM, sprite or model is needed for the new UI code.

Apply to the prior compact HUD entry point with `python apply.py <index.html>`; put `zelda-hybrid-hud.css` beside it. Run `node test.mjs <index.html> <zelda-hybrid-hud.css>`, and the Android play-HUD checks. Verified in automated tests: actual pause rendering logic, menu navigation, unarmed and equipped saves, wallet including zero, fractional-heart wiring and prior controls. The cloud browser session could not reopen the game; visual/device testing of this revision remains separate.
