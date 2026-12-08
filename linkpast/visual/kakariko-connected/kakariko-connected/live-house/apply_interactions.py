"""Apply only this release's append-only transforms to a recovered private Site checkout."""
import argparse
from pathlib import Path
from overworld.cottage_shell_patch import apply as apply_cottages
from overworld.shore_render_patch import apply as apply_shore
from overworld.cottage_rom import extract as check_cottages
from prop_interaction_patch import apply as apply_props,apply_actor
from rom_drop_patch import apply as apply_drops
from play.world_culling_patch import apply as apply_culling
from combat.moving_sword_patch import apply as move_sword,actor as move_sword_actor
from overworld.yard_one_way_drop_patch import apply as yard_one_way_drop
from overworld.yard_approach_patch import apply as yard_approach
from overworld.yard_geometry_only_patch import apply as yard_geometry_only
from overworld.link_hill_contact_patch import apply as hill_contact
from overworld.ledge_rocks_patch import apply as fit_ledge_rocks
from overworld.layered_cliffs_patch import apply as layered_cliffs
from overworld.yard_strata_patch import apply as yard_strata
from overworld.yard_fidelity_patch import apply as yard_fidelity
from overworld.link_house_door_patch import apply as link_house_door
from overworld.link_home_furnish_patch import apply as link_home_furnish
from overworld.link_home_hearth_patch import apply as link_home_hearth
from overworld.link_home_roof_patch import apply as link_home_roof
from overworld.link_home_roof_fit_patch import apply as link_home_roof_fit
from overworld.cottage_door_rollout_patch import apply as cottage_door_rollout
from overworld.link_home_final_patch import apply as link_home_final
from overworld.link_home_walkthrough_patch import apply as link_home_walkthrough
from overworld.link_home_opening_patch import apply as link_home_opening, apply_actor as opening_actor
from overworld.link_home_entry_patch import apply as inside_start
from overworld.link_home_play_patch import apply as house_play
from overworld.uncle_tableau_patch import apply as uncle_tableau, apply_actor as sleeping_eyes
from overworld.normal_opening_patch import apply as normal_opening, update_native_frames, apply_actor as intro_transitions
from overworld.play_controller_patch import apply as play_controller
from overworld.cinematic_opening_patch import apply as cinematic_opening
from overworld.palace_approach_patch import apply as palace_approach, install_guard
from overworld.castle_central_room_patch import apply as central_castle_room
from overworld.castle_cellar_room_patch import apply as cellar_castle_room
from rom_music.opening_audio_patch import apply as native_opening_audio, install as install_opening_audio
from overworld.castle_cellar_ceiling_patch import apply as cellar_vault
from overworld.castle_joined_shell_patch import apply as joined_castle
from overworld.castle_running_bond_patch import apply as castle_mortar
from overworld.dungeon_objects_patch import apply as dungeon_treasure, install as install_dungeon_sounds
from overworld.rainy_opening_patch import apply as rainy_opening
from overworld.rainy_opening_patch import install_assets as install_rainy_assets
from overworld.link_home_opening_rom import extract as extract_opening
from overworld.link_home_floorboards import extract as link_home_floorboards
from overworld.recessed_mounds_patch import apply as recessed_mounds
from overworld.rounded_cliffs_patch import apply as round_cliffs
from overworld.nearby_mesas_patch import apply as nearby_mesas
from overworld.link_south_mesa_patch import apply as high_starting_mesa
from overworld.link_home_banks_patch import apply as link_home_banks
from combat.action_motion_patch import apply as polish_motion,actor as polish_actor
from combat.sword_variation_patch import apply as apply_sword,actor as apply_sword_actor
import json

def apply(site,rom):
    top=Path(__file__).resolve().parent
    assert check_cottages(rom)==json.loads((top/'overworld/cottage-rom.json').read_text())
    html=site/'index.html'
    actor=site/'young/actor.js'
    after=apply_culling(apply_sword(apply_drops(apply_props(apply_cottages(html.read_text())),rom)))
    after=yard_one_way_drop(yard_approach(yard_geometry_only(hill_contact(fit_ledge_rocks(layered_cliffs(recessed_mounds(round_cliffs(nearby_mesas(high_starting_mesa(link_home_banks(move_sword(polish_motion(apply_shore(after,site/'world'))))))))))))))
    after=link_home_walkthrough(link_home_final(cottage_door_rollout(link_home_roof_fit(link_home_roof(link_home_hearth(link_home_furnish(link_house_door(yard_fidelity(yard_strata(after))))))))))
    link_home_floorboards(site/'world/r260-link-home.png',site/'world/link-home-floorboards.png')
    new_actor=move_sword_actor(polish_actor(apply_sword_actor(apply_actor(actor.read_text()))))
    after=palace_approach(cinematic_opening(play_controller(normal_opening(rainy_opening(uncle_tableau(house_play(inside_start(link_home_opening(after)))))))))
    install_guard(site)
    extract_opening(rom,site/'world/link-home-prologue.json')
    install_rainy_assets(site,rom)
    after=castle_mortar(joined_castle(cellar_vault(native_opening_audio(cellar_castle_room(central_castle_room(after))))))
    install_opening_audio(site,rom)
    install_dungeon_sounds(site,rom)
    after=dungeon_treasure(after,rom,site)
    update_native_frames(site/'world/link-home-story-reference.json')
    new_actor=intro_transitions(sleeping_eyes(opening_actor(new_actor)))
    if after!=html.read_text():html.write_text(after)
    if new_actor!=actor.read_text():actor.write_text(new_actor)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('site',type=Path)
    p.add_argument('rom',type=Path)
    a=p.parse_args()
    apply(a.site,a.rom)
