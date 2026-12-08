# Room 260 opening audio gate

Source is the supplied clean USA ROM plus the matching Zelda3 engine's commands. The browser adaptation does not emulate whole SNES frames:

- Dungeon ambience is native SPC port 1 command 03 in Link's house and port 1 command 01 outside in the pre-rescue storm, not an equalized reuse of the same outdoor recording. The transition uses a short crossfade at the room boundary. Authority: `Module_PreDungeon_setAmbientSfx` in src/dungeon.c and `Overworld_Load` in src/overworld.c.
- Zelda's message 1F and the wake do not start a music track; Uncle's warning 0D starts track 03, which remains phase-continuous through his departure and the opening outdoors. Authority: `Uncle_AtHouse` in src/sprite_main.c.
- Dialogue port 3 command 12 comes from rendering a nonspace glyph, not from a generic UI-text-change timer. Fast reveal does not burst-play skipped glyphs. Accepted page advances use port 3 command 36 with the native 27-frame confirmation delay. Authority: `RenderText_Draw` and `VWF_RenderSingle` in src/messaging.c.
- Thunder is native port 2 command 54 on frame 36 of each 256-frame outdoor weather cycle. The renderer tolerates a modest browser frame skip, never replays missed strikes from while indoors, and honors reduced-motion. Authority: `OverworldOverlay_HandleRain` in src/overworld.c.
- Uncle's native scripted departure and Link's snoring visual do not emit a door slam, voice, or footsteps. The moving 3D door stays, but it no longer triggers the unrelated dungeon door sample during this sequence.
- Assets/manifest remain private. The source compiler is called with the same verified or privately supplied ROM. Native sound IDs are not claims of byte-identical original playback timing beyond the recorded events. Chrome may require a tap for sound.

On entering a separate native room, the global opening cue no longer overrides its entrance table. Castle Secret Cellar (entrance 50, room 85) keeps cue 03 but stops rain below floor zero; main Castle (entrance 4, room 97) switches to cue 16 and uses port 1 command 03 while the pre-rescue weather is active. Direct review already uses these unmodified entrance cues.
