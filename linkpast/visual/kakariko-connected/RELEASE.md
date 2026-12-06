# Latest Kakariko playtest: persistent sword, original effects and new trees

[Owner-only browser playtest](https://kakariko-map-animation.justjeremiah.chatgpt.site/connected-village/?play=practice)

- Private source commit `7084f274610d22b91941bc970c6cdfaa9a965d7f`; Site deployment `appgdep_6b14f79421788191acf022d5d208bf8e` succeeded.
- B draws the sword, then B swings. A puts it away when stationary with no nearby action; navigation actions and moving rolls keep priority. The armed pose survives locomotion, guard and recovery. Draw/stow uses the original item-change clip and a grip-transfer marker. The slash contact marker drives reach/facing checks in sparring.
- Two genuine USA SNES effects: Fighter's Sword swish and shield repulse. They are separate from the existing 34 original music cues.
- Young Link is 75% of the prior scale, about 0.945 m to his cap tip. The existing 2.08 m arch stays adult-sized. Camera boom is 3.25 instead of 3.9; the door cutaway and camera angle remain continuous.
- 55 green trees use broad flared trunks and sculpted canopies. 13 flowering trees are taller and use slimmer branching trunks. Existing anchors and the shared forest kit are retained.
- Verified the changed composition and loaded actor visually in local Chrome; cloud input timed out. Automated checks used the actual GLB and Three.js mixer plus atlas/travel, doorway, tree collision, independent audio effects, and sparring rules. No physical Android playtest.
- See [integration roadmap](kakariko-connected/MECHANICS.md). Current practice props remain; nothing was imported from the inaccessible gear archive.
- Public GitHub contains authored source and tests only, not any ROM, generated audio, original model, or game payload.
