# Opening scene in room 260

Apply `apply.py` to the assembled game HTML; copy the matching staged Uncle actor from `../uncle-stage-gear`. Apply `../cinematic-storm-audio/apply.py` to the updated HTML/storm module and then `indoor-thunder.py` to the result. The separate `../prop-throw-arc` checkpoint enhances the world interactions without touching the opening timeline. No assets need to be downloaded or re-made by these patches.

The camera starts under the tallest part of the real roof, glides from a high view to an oblique view of Link asleep and Uncle seated, and cuts to the wall gear. Uncle rises from a backed chair fitted to the existing north stool position, walks around the table, takes the real sword then the shield from matching room pegs, and walks to Link before his original ROM dialogue. Existing dialogue waits, house threshold, story save and cellar handoff remain. Replay Shot is available during the scene; `?play=light-world&start=prologue&replay=1` runs on an isolated in-memory save.

Rain begins before the first spoken line when browser audio is allowed. When blocked, **Start opening** is the explicit browser audio gesture; no text appears until the overhead shot completes. A low filtered indoor thunder roll follows the pre-dialogue house flash; outdoors a variable schedule drives both the existing lightning and ROM sample. Reduced Motion suppresses bright flashes, not the ambient audio.

Checks: `node test.mjs [connected-village directory]` samples exact furniture contacts, all camera stages under the roof, chronological state and replay. Uncle actor, weather, throw, and bed-to-Uncle route each have regression tests. Browser/speaker and phone interaction quality should be recorded separately.
