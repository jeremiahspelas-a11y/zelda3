# Shared Castle hearts and hostile guards

Link's health uses the existing eighth-heart save field throughout the connected world. The HUD starts at three hearts and displays the actual maximum, including heart containers already earned. Existing healing works above the old three-heart cap. All castle damage shares one 58-tick grace period and native half-heart contact damage; receiving two enemies' hits at the same moment never takes two payments. The room retry heals to the existing capacity and preserves inventory, rupees, and chest/story flags, including from a changed camera view.

| Space | Active native hostiles |
| --- | --- |
| Secret Cellar $55 | Two $4B Knife Guards at the already verified source positions |
| Central Hall $61 | $42 Green Soldier: record $89E0C7 at (-3.5, 0, -1.65625). Two $4B Knife Guards: $89E0CA and $89E0CD at (-2.5, 0, 2.34375) and (2.5, 0, 2.34375). |
| West and East wings | Two upper $41 Blue Soldiers require their original floor beneath the anchors. Two East lower $42 Green Soldiers require lower-plane geometry. They remain disabled instead of being relocated. |
| Outdoor opening posts | Original story interaction/blocking behavior remains. These NPCs are not the hostile dungeon soldiers. |

The sword soldier patrols, detects Link with collision-limited probes, reacts, pursues, and parries on actual blade contact. Spins bypass the standard parry. Foot collision stops both bodies from phasing through each other, and every guard must be on a supported floor. Z targeting includes every active visible hostile guard. Knife Guards retain the approved size and equipment, but not the sword soldier's parry logic.

Sound: original $05 weapon clash and $04 pursuit cue added; the original previously verified hit, defeat and Link-hurt recordings are shared. No made-up separate guard swing cue. See the soldier and knife audio notes. Random enemy rewards and any later rooms are outside this checkpoint.

## Rebuild

Use the private compiled release after the room-$55 movement/refinement pass. Apply `castle-combat-runtime-patch.py INDEX castle-soldier-engine.mjs`, run `castle-soldier-stage.py DIST` and apply the original-audio installer and patch. No ROM or extracted media belongs in this source-only branch.

Checks: active portal/floor and three central spawns; all four gated wing spawns; shared HUD damage/cooldown; enlarged health healing; retry preserving inventory; both guard state machines, source audio, rig samples, uncle handoff and shaft regressions. The independent browser navigation timed out; this is not an Android end-to-end claim.
