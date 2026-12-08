# Android play HUD

The existing connected game remains the entry point. This is a HUD and input pass, not a new renderer, a change to dungeon state or a new game mode. The launch sequence retains its original controls. `ui=classic` returns the previous control layout without changing saves.

- Play: the left thumb moves; dragging the scene looks around. Hearts remain fixed at the top, including fractional damage. A previews the actual in-range action, near the button. The old test buttons and exit shortcut do not float over the 3D view. B and R remain gated by equipment. Z still uses the existing target state machine; the touch adapter dispatches once even when another pointer holds the stick. C-up goes to Look and Back returns without moving Link.
- Pause: access to the current sprite map, optional mini-map, Fly when outdoors, and applicable roof/floor/reference tools. Map is also immediately available at the top right. Neither Pause nor the map moves Link. The mini-map defaults off, and the old Fly layout remains in Fly mode. The cellar's dedicated Look up control stays reachable.
- Responsive: safe areas, a short landscape layout, 48px main utility targets, stable button positions and high-contrast labels. This pass does not affect terrain, knight tuning, or audio.

Run `python checkpoints/android-play-ux/apply.py <pre-HUD-index.html>`, place `play-hud.css` beside the HTML, and run `node checkpoints/android-play-ux/test.mjs <index.html> <play-hud.css>`. The patch targets the verified combined reference build, and fails explicitly on a mismatched or already-patched entry point.

Verification: the full inline runtime parses and automated checks exercised context labels, equipment gating, pointer cancellation, synthetic click de-duplication, and the keyboard path. Cloud Chrome loaded the real Central Hall, paused/resumed, entered and returned from Look, opened the original room map and returned to the hall with its existing hearts. Physical Android multi-touch and thumb reach still need device testing.
