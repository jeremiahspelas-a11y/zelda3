# ROM opening production checkpoint

Status: **reference recovered; opening is not release-ready**. The Android report was a blank load. Do not use HTTP success or a passing route test as evidence that a player can see the scene. Preserve the existing house, modular furniture/door, Link rig, and separate map/review routes.

## Verified source of truth

- US ROM, Light World screen 44, house entrance 1, room 260, blockset 3. Inspect the bright room capture with the original sprite footprints and collision data overlaid. The sprite above a floor object is not its ground position; register the floor, bottom edges, and threshold first. The bed is at the upper left, the chest at the lower left, the table on the right, and the south threshold centered. Retain the existing modeled dimensions and place actors using this same registration. Compare the original dark presentation separately from the bright placement reference.
- Direct ROM reads confirm the uncle's only in-room spawn record, actor 0x73 at room tile (26,23) on the upper layer. The engine tucks Link at (0x0940,0x215A) and shifts him to Y=0x2157 once awake. Verify both positions in the native view and the 3D stage, not against the cropped image origin alone.
- Reference extractor: `overworld/link_home_opening_reference.py`. It reads native room sprite records and preserves the full dialogue token stream from the ROM. Movement and text wait tables are checked against the corresponding engine routines. Keep generated output, the ROM, audio, captures and imported models out of public GitHub.

## Cue sheet

| Order | ROM trigger and timing | Required 3D review |
| --- | --- | --- |
| 0 | New game, room 260. Link asleep; blanket is separate; snore cadence every 32 game frames while asleep. | Show the bed, posed Link under the quilt, and the uncle already visible. Stage lighting, furnishings and framing must be in place before the dialogue begins. |
| 1 | Uncle triggers Zelda's 0x1F telepathy. Window mode 02, text speed 03, Wait 01 (table value 63), 5 Waitkey commands, and scrolling. | Recreate the textbox and line/scroll timing from the native playback, not instant full-page text. Each original input wait stays a real player wait. |
| 2 | After telepathy closes, the brightness/awakening phase advances on eligible 4-frame ticks; it ends when the engine's color state reaches its limit. Then Link wakes and is immobilized. | Add the measured fade/wake beat; ensure Link's skin, bedding and bed do not intersect from the actual camera. No arbitrary skip directly to the warning. |
| 3 | Uncle's 0x0D warning and music cue 03 are initiated in the same state. | Turn/head/talk performance follows the textbox. Confirm browser unlock on the first gesture and the cue at the warning, not on loading. |
| 4 | On resuming after the warning, uncle moves west for 64 game frames (−48 px), then south for 224 (+168 px); first leg begins with a −2 px Y adjustment. | Retarget the walk to the native turn point and calibrated door threshold. Preserve the timing, verify both foot plant and hands/gear, and drive the existing door when he reaches it. No empty door animation. |
| 5 | Uncle exits, progression/telepathy follower flag is set and Link is freed. A fresh input starts his get-up; the original enters a timed hop/recoil before normal control. | Sitting/turning, quilt release, hop, floor contact and player-control handoff. No input carryover, clipped furniture, invisible walls, or camera jump. |

The house scene does not include the equipment handoff. The secret passage encounter (0x0E) happens later; keep its trigger, equipment, and progress flags separate. Obtain a frame/input log of the original opening to settle presentation offsets (fade length, window transitions, scroll cadence and hop), rather than assuming fixed wall-clock timings across dialogue waits.

## Asset and animation signoff

- [x] ROM version, room capture, prop footprints and opening actor coordinates identified.
- [x] Existing house shell, recessed hearth, fitted rafters, furniture, hinged door and floor reference retained.
- [x] Young Link's rig and quilt geometry exist; prototype has posed sleep, wake and dismount.
- [ ] Opening animation pass: snore/breath, timed wake, turn, quilt release, hop, planted landing, control blend. Match the native timing and recheck clip clearance.
- [ ] Obtain the uncle model from the user-supplied handoff; the GLB was not accessible in this workspace. Validate the checksum, joints, textures, idle/talk/turn/walk and gear; tune the exit path on the real floor and verify opening the actual door. Do not stand in a different NPC.
- [ ] Render and compare the full opening from a clean new-game state, including calibrated camera, native text renderer behavior, music cue and door threshold.

## Loading and release gate

The current watchdog can hold the opening behind the entire 64-screen world residency check, including distant geometry and atlases. That dependency is verified in the code; the cause of the specific phone's blank load is not. The route test confirms routing only.

1. Make an explicit first-scene dependency list: WebGL/shaders, room shell and sprite registration, visible props/textures, both actor rigs/clips, quilt and door, opening camera, text script and UI. Preflight these resources and require an actual rendered room frame. Audio playback permission is a separate gesture-dependent state, not a prerequisite for the frame.
2. Give the intro only local scene dependencies. Warm the yard and world while the opening plays; if they are still missing, gate the exterior transition, never the bed or first line. Fail with a visible, actionable retry reason for a missing asset, WebGL failure or timeout. Never reveal a blank canvas or the Kakariko flyover as a substitute.
3. Test the private URL end to end on Android Chrome from a cold cache. Capture first frame, first rendered text, 5 text advances, warning/audio cue, visible uncle path and door, get-up and walk through the threshold. Repeat with a throttled connection, blocked request, WebGL context failure and resume after backgrounding. Preserve world-map and cottage-review routes and existing saves. Do not deliver another opening preview before these checks.
