# Source sword animation pass

The existing Young Link rig supplies ten active Ocarina of Time clips, with its original corresponding recovery clips. The [original player attack table](https://github.com/zeldaret/oot/blob/main/src/overlays/actors/ovl_player_actor/z_player.c) identifies the one-handed moves and active frame range. The [Nintendo Ocarina booklet](https://m1.nintendo.net/docvc/NUS/USA/CZLE/CZLE_E.pdf#page=11) describes the directional moves, thrust, charge, and jump. [A Link to the Past’s original sword controls](https://www.nintendo.com/es-es/games/oms/snes-classic/manuals/zelda/manual.pdf#page=3) and the linked project's `Player_Sword_SpinAttackJerks_HoldDown` define the 48-step charge and release behavior.

- Free neutral B starts a horizontal sweep. Side inputs choose the original corresponding sweep, and stick-forward B while not focused chooses an overhead cut.
- Holding Z keeps Link’s facing. In the sparring yard it aims at the training target. Z + forward + B thrusts; Z + A jump-slashes if there is no contextual action. This is not full enemy lock-on.
- A timely second press selects a source follow-up, with an input buffer while the blade is already moving and a short recovery blend. Active hit windows cannot be interrupted by another sword press. Ordinary two-handed/heavy moves are not put on the Kokiri Sword.
- Holding B after the attack uses the source charge start, wait, walking and strafing clips. After 48 nominal 60 Hz charge steps it releases into the original spin clip. A short charge, guard, fall, or canceled touch does not produce an accidental spin.
- A strike emits its own contact profile. Sweeps have wide arcs, a thrust has a narrow long arc, and a spin covers the circle at Link’s elevation. The existing cuttable-bush state, native rewards, hold/throw controls, blocking, and actor equipment are preserved. A bush cut batch rebuilds each affected sector once.
- The jump adds a short animation lift and walks its lunge through existing collision; it is not a new platforming system. Late-game beams, Pegasus dash, and two-handed weapons are not part of this pass.

Automation covers the generated input handlers and 10 distinct source animations, with real clip playback, contact cues, chaining, charge interruption and carry/throw regressions.
