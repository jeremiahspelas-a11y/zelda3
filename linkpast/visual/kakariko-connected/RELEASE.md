# Latest verified playtest: original SNES soundtrack

- Owner-only: [Play Kakariko](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=lake). Tap Music, or choose one of 34 cues in Soundtrack.
- Private build commit: `c6018577b9969e081034f21a003940f62a9a4a35`; deployment `appgdep_6b14f25a22d88191a076475899b9f55d` succeeded.
- Replaces the synthesized score with music rendered from the provided A Link to the Past USA ROM using its original SPC700 music driver and an emulated DSP. Uses the original post-rescue ROM map/entrance music mapping. Same-track transitions preserve playback; separate tracks crossfade.
- Browser: Chrome started Kakariko Village, exposed all 34 cues, switched to Sanctuary and resumed map music. Tests: native cue selection, looping metadata, same-track fade, stale transition cancellation, atlas, routes, cottage and existing sparring. Android handset audio not tested.
- Current practice gear remains. The newly linked gear archive is not yet accessible and no contents were assumed or added.
- Keep the ROM and generated audio/assets private. This public branch stores source, tests, and the local recovery recipe only.
