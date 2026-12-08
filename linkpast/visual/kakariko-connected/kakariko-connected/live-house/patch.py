from pathlib import Path
import json
from pixel_fit import apply as fit_pixels
here=Path(__file__).resolve().parent
site=here.parent.parent/'kakariko-reference/private-site/dist'
base=here/'baseline.html'
out=site/'connected-village/index.html'
s=base.read_text()
def one(a,b):
 global s
 assert s.count(a)==1,(a[:150],s.count(a))
 s=s.replace(a,b,1)
fit=fit_pixels(json.loads((site/'house-fit/fit-data.js').read_text()[16:-2])['sweeper'],out.parent)
one('const conn=(()=>{','const SWEEPER_FIT='+json.dumps(fit,separators=(',',':'))+';\n'+(here/'house.js').read_text()+'\nconst conn=(()=>{')
one("const n=data.parts[id][0];return n.startsWith('Interior ')===interior","const n=data.parts[id][0];return (interior||nativeHouse.visible(n))&&n.startsWith('Interior ')===interior")
one("function doorOutside(p){\n  if(doorCache","function doorOutside(p){\n  if(p.id===75)return nativeHouse.anchor();\n  if(doorCache")
one("function enter(p){const s=getScene('room',p.room,p);","function enter(p){if(p.id===75){const ok=nativeHouse.begin(walker);if(ok){clearCameraInput();$('cameraHint').textContent='Walking through the front door';}return ok;}const s=getScene('room',p.room,p);")
one("function select(){\n  if(indoors()){","function select(){\n  if(!scene&&nativeHouse.inside(walker)){\n   if(!nativeHouse.opened()&&nativeHouse.nearSecret(walker))return {label:'Open cracked wall',call:()=>{nativeHouse.toggle();dirty=true;refresh();return true;}};\n   return null;\n  }\n  if(indoors()){")
one("label:(p.hole?'Drop into ':'Enter ')+p.pretty","label:p.id===75?'Walk through the front door':(p.hole?'Drop into ':'Enter ')+p.pretty")
one("function refresh(){if(!worldReady)return;focus=select();","function refresh(){if(!worldReady)return;if(!scene){const inHouse=nativeHouse.insideCheck(walker);const title=inHouse===1?'Sweeper Lady’s house':inHouse===2?'Hidden annex':names[0];if(sceneBadge.textContent!==title){sceneBadge.textContent=title;$('cameraHint').textContent=title+' · left stick moves · drag to orbit';}}focus=select();")
one("if(!scene)return walkWorld.step(p,dx,dz);","if(!scene)return nativeHouse.step(p,dx,dz,walkWorld.step);")
one("if(performance.now()-lastEnter<700||cameraMode==='fly'||indoors())return false;","if(performance.now()-lastEnter<700||cameraMode==='fly'||indoors()||!scene&&nativeHouse.inside(walker))return false;")
one("function reset(){zoom=1;tx=tz=0;", "function reset(){zoom=1;tx=tz=0;")
one("scene=null;sceneBadge.textContent=names[0];refresh();","scene=null;nativeHouse.stopAssist();nativeHouse.insideCheck({x:99,z:99});sceneBadge.textContent=names[0];playBtn.hidden=true;")
one('   let radius=3.9;', '   const release=conn.active()?0:nativeHouse.cameraRelease(walker);\n   const boom=3.25;let radius=boom;')
one('for(let d=.45;d<=3.9;d+=.23){','for(let d=.45;release<1&&d<=boom;d+=.23){')
one('   eye={x:walker.x+b.back[0]*radius','   radius+=(boom-radius)*release;\n   eye={x:walker.x+b.back[0]*radius')
one("else if(cameraMode==='fps')eye={x:walker.x,y:visualHeight(walker)+1.25,z:walker.z};","else if(cameraMode==='fps')eye={x:walker.x,y:visualHeight(walker)+.966,z:walker.z};")
one("if(cameraMode==='map'||!dt)return;const has=","if(cameraMode==='map'||!dt)return;const has=")
one("(fastMode||has('shift')?4.4:2.6);if(!x&&!z&&!(up&&cameraMode==='fly')){","(fastMode||has('shift')?4.4:2.6);if(x||z)nativeHouse.stopAssist();const houseAssist=(cameraMode==='third'&&!conn.active())?nativeHouse.assistStep(walker,dt):null;if(!x&&!z&&!houseAssist&&!(up&&cameraMode==='fly')){")
one("}const m=cameraMotion(x,z,yaw,dt,speed);if(cameraMode==='fly')","}const m=houseAssist||cameraMotion(x,z,yaw,dt,speed);if(cameraMode==='fly')")
one("if(!conn.render(gl,p,attr,bindMain))drawVisible();","if(!conn.render(gl,p,attr,bindMain)){if(!cottageCutaway)drawVisible();if(!interior)nativeHouse.render(gl,p,attr,bindMain,cottageCutaway,yaw);}")
one("window.connectedVillage=conn.debug;","window.connectedVillage=conn.debug;\nwindow.playableCottage=()=>({room:nativeHouse.inside(walker),scene:conn.debug().scene??null,camera:{yaw,pitch,mode:cameraMode},opened:nativeHouse.opened(),player:{x:walker.x,y:walker.y,z:walker.z},assistComplete:nativeHouse.done()});")
one("</title>","</title><style>#inside,#secret{display:none!important}</style>")
# Link sets the player's approach in the same scene (no routing away on entry).
one("window.playableCottage=()=>",'''if(new URLSearchParams(location.search).get('house')==='sweeper'&&gl)requestAnimationFrame(()=>{
 setCameraMode('third');walker=nativeHouse.anchor();yaw=0;linkYaw=Math.PI;pitch=-.31;updateGroundCamera();conn.refresh();dirty=true;
});
window.playableCottage=()=>''')
# Only visibility changes on the very same third-person camera and character path.
one("const now=performance.now(),clock=now*.001;if(document", "const now=performance.now(),clock=now*.001,cottageCutaway=!conn.active()&&cameraMode!=='map'&&cameraMode!=='fly'&&!!nativeHouse.inside(walker);if(document")
one("if(!interior&&weatherPreset>0&&now-lastCloudFrame", "if(!interior&&!cottageCutaway&&weatherPreset>0&&now-lastCloudFrame")
one("if(sm&&shadowsOn&&shadowKey!==key)", "if(!cottageCutaway&&sm&&shadowsOn&&shadowKey!==key)")
one("interior||conn.indoors()?0:weatherPreset", "interior||conn.indoors()||cottageCutaway?0:weatherPreset")
one("if(!conn.indoors())drawSky(sun,skyTop,fog,w,h,clock);else{gl.clearColor(.105,.070,.049,1);", "if(!conn.indoors()&&!cottageCutaway)drawSky(sun,skyTop,fog,w,h,clock);else{if(cottageCutaway)cv.style.background='';gl.clearColor(.105,.070,.049,1);")
s=s.replace(";ref.style.display=show?'block':'none';ref.style.width", ";ref.style.display=show&&!cottageCutaway?'block':'none';ref.style.width",1)
one("uniform float linkSkin;uniform vec4 linkRoot;", "uniform float linkSkin;uniform float linkWorldScale;uniform vec4 linkRoot;")
one("p=actorYaw((a*vec4(p,1.)).xyz)+linkRoot.xyz;", "p=actorYaw((a*vec4(p,1.)).xyz*linkWorldScale)+linkRoot.xyz;")
one("const linkSkinLoc=gl.getUniformLocation(p,'linkSkin'),", "const linkScaleLoc=gl.getUniformLocation(p,'linkWorldScale'),linkSkinLoc=gl.getUniformLocation(p,'linkSkin'),")
one("gl.uniform1f(linkSkinLoc,1);gl.uniform4f(linkRootLoc,walker.x,visualHeight(walker)+.014+Math.min(.19,-low),walker.z,linkYaw);", "gl.uniform1f(linkSkinLoc,1);gl.uniform1f(linkScaleLoc,LINK_PROFILE.scale);gl.uniform4f(linkRootLoc,walker.x,visualHeight(walker)+LINK_PROFILE.scale*(.014+Math.min(.19,-low)),walker.z,linkYaw);")
one("1.50 m (4 ft 11 in) to the cap tip. A scale choice, not an official height.", "1.087 m to the cap tip in this game, a scene scale choice rather than canon. The cottage door clears 2.08 m at the arch peak.")
one("player:{x:walker.x,y:walker.y,z:walker.z},assistComplete", "player:{x:walker.x,y:walker.y,z:walker.z},door:nativeHouse.measure(),assistComplete")
one("else if(kind>28.5){gl_FragColor=vec4(texture2D(connSampler,(world.xz-connRect.xy)/connRect.zw).rgb,1.);return;}", "else if(kind>28.5){vec3 original=texture2D(connSampler,(world.xz-connRect.xy)/connRect.zw).rgb;gl_FragColor=vec4(original,1.);return;}")
one("const escapeBtn=document.createElement('button');", '''const pixBtn=document.createElement('button'), outlineBtn=document.createElement('button');pixBtn.id='cottage-pixel';outlineBtn.id='cottage-outline';pixBtn.hidden=outlineBtn.hidden=true;
 function syncPixels(inHouse){pixBtn.hidden=!inHouse||cameraMode==='map';outlineBtn.hidden=!inHouse||cameraMode!=='third';const px=nativeHouse.pixels(),ol=nativeHouse.outlines();const p=px?'Pixel floor: on':'Pixel floor: off',o=ol?'Base outlines: on':'Base outlines: off';if(pixBtn.textContent!==p){pixBtn.textContent=p;pixBtn.setAttribute('aria-pressed',String(px));}if(outlineBtn.textContent!==o){outlineBtn.textContent=o;outlineBtn.setAttribute('aria-pressed',String(ol));}if(ol&&inHouse){const p=nativeHouse.nearestProp(walker);$('cameraHint').textContent=p?p.label+' · '+p.dims.map(x=>x.toFixed(2)).join(' × ')+' m (W × D × H)':'Base outlines · orange: floor pivot · gold: contact points';}}
 pixBtn.onclick=()=>{nativeHouse.flipPixels();syncPixels(!scene&&nativeHouse.inside(walker));dirty=true;};
 outlineBtn.onclick=()=>{const on=nativeHouse.flipOutlines();syncPixels(!scene&&nativeHouse.inside(walker));if(!on)$('cameraHint').textContent='Sweeper Lady’s house · left stick moves · drag to orbit';dirty=true;};
 $('fpsControls').append(pixBtn,outlineBtn);
 const escapeBtn=document.createElement('button');''')
one("focus=select();const label=focus?.label", "syncPixels(!scene&&nativeHouse.inside(walker));focus=select();const label=focus?.label")
one("sceneBadge.textContent=names[0];playBtn.hidden=true;", "sceneBadge.textContent=names[0];playBtn.hidden=true;pixBtn.hidden=outlineBtn.hidden=true;")
one("#inside,#secret{display:none!important}", "#inside,#secret{display:none!important}#cottage-pixel,#cottage-outline{position:absolute;left:12px;top:104px;pointer-events:auto;min-height:42px;background:#253e31;color:#fbebcb;border:1px solid #909978}#cottage-outline{left:134px}#cottage-pixel[aria-pressed=true],#cottage-outline[aria-pressed=true]{border-color:#e8c76f;background:#41583c}")
one("door:nativeHouse.measure(),assistComplete", "door:nativeHouse.measure(),pixels:nativeHouse.pixels(),assistComplete")
from expand_east import prepare_east,place_east
s,east=prepare_east(s,out)
from grove_patch import prepare_grove,finish_grove
s,grove=prepare_grove(s,out)
from terrace_patch import prepare_terrace,finish_terrace
s,terrace=prepare_terrace(s,out)
from edges_patch import stitch
s=stitch(s,out.parent/'world')
from modular_patch import install
s=install(s,out)
from annex_patch import install_annex
s=install_annex(s,out)
from smithy_patch import install_smithy
s=install_smithy(s,out)
from atlas_patch import register_atlas
s=register_atlas(s,out)
from world_atlas_patch import add_world
s=add_world(s)
from tree_patch import reuse_trees
s=reuse_trees(s,out)
s=place_east(s,east)
from hydro_patch import stitch_surfaces
s=stitch_surfaces(s)
from kakariko_recipe_patch import apply_recipe
s=apply_recipe(s,out,base.read_text())
from quarry import apply_quarry
s=apply_quarry(s,out)
from explore_patch import explore
s=explore(s)
from young_patch import young_link
s=young_link(s,out)
from combat_patch import patch as add_combat
s=add_combat(s,out)
from rom_music_patch import add_rom_music
s=add_rom_music(s,out)
from collision.patch import register_collision
s=register_collision(s,out)
s=finish_grove(s,grove)
s=finish_terrace(s,terrace)
from well.patch import install_well
s=install_well(s,out)
from overworld.patch import install_overworld
s=install_overworld(s,out)
from underlay.patch import apply as underlay
s=underlay(s,out)
from environment.rom_prop_patch import install as install_rom_props
s=install_rom_props(s,out)
from underlay.terrain_patch import apply as terrain_base
s=terrain_base(s)
from environment.approved_asset_patch import apply as shared_assets
s=shared_assets(s)
from play.follow_camera_patch import apply as close_camera
s=close_camera(s)
from map_editor_patch import install as install_editor
s=install_editor(s,out)
from overworld.castle_rooms_patch import apply as castle_rooms
s=castle_rooms(s,out)
from overworld.world_entry_patch import apply as world_entry
s=world_entry(s,site)
from overworld.link_yard_fence_patch import install as link_yard_fence
s=link_yard_fence(s)
from play.flight_patch import apply as whole_world_flight
s=whole_world_flight(s)
from play.residency_patch import apply as whole_world_residency
s=whole_world_residency(s)
from overworld.world_buildings_patch import apply as world_buildings
s=world_buildings(s)
from overworld.ornament_patch import apply as registered_ornaments
s=registered_ornaments(s)
from overworld.cottage_shell_patch import apply as cottage_shells
s=cottage_shells(s)
from prop_interaction_patch import apply as prop_interaction, apply_actor as native_carry_tracks
s=prop_interaction(s)
actor=out.parent/'young/actor.js'
actor.write_text(native_carry_tracks(actor.read_text()))
from rom_drop_patch import apply as rom_drops
rom,=here.parent.parent.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
s=rom_drops(s,rom)
from combat.sword_variation_patch import apply as sword_variation,actor as sword_actor
s=sword_variation(s)
actor.write_text(sword_actor(actor.read_text()))
from play.world_culling_patch import apply as layered_culling
s=layered_culling(s)
from overworld.shore_render_patch import apply as fit_quarry_atlas
s=fit_quarry_atlas(s,out.parent/'world')
from combat.action_motion_patch import apply as action_motion,actor as action_actor
s=action_motion(s)
actor.write_text(action_actor(actor.read_text()))
from combat.moving_sword_patch import apply as allow_moving_sword,actor as moving_sword_actor
from overworld.link_home_banks_patch import apply as link_home_banks
from overworld.link_south_mesa_patch import apply as high_starting_mesa
from overworld.nearby_mesas_patch import apply as nearby_mesas
from overworld.rounded_cliffs_patch import apply as rounded_cliffs
from overworld.recessed_mounds_patch import apply as recessed_mounds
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
from overworld.ledge_rocks_patch import apply as fit_ledge_rocks
from overworld.link_hill_contact_patch import apply as hill_contact
from overworld.yard_geometry_only_patch import apply as yard_geometry_only
from overworld.yard_approach_patch import apply as yard_approach
from overworld.yard_one_way_drop_patch import apply as yard_one_way_drop
s=yard_one_way_drop(yard_approach(yard_geometry_only(hill_contact(fit_ledge_rocks(layered_cliffs(recessed_mounds(rounded_cliffs(nearby_mesas(high_starting_mesa(link_home_banks(allow_moving_sword(s))))))))))))
s=link_home_walkthrough(link_home_final(cottage_door_rollout(link_home_roof_fit(link_home_roof(link_home_hearth(link_home_furnish(link_house_door(yard_fidelity(yard_strata(s))))))))))
link_home_floorboards(out.parent/'world/r260-link-home.png',out.parent/'world/link-home-floorboards.png')
s=palace_approach(cinematic_opening(play_controller(normal_opening(rainy_opening(uncle_tableau(house_play(inside_start(link_home_opening(s)))))))))
install_guard(out.parent)
extract_opening(rom,out.parent/'world/link-home-prologue.json')
install_rainy_assets(out.parent,rom)
s=castle_mortar(joined_castle(cellar_vault(native_opening_audio(cellar_castle_room(central_castle_room(s))))))
install_opening_audio(out.parent,rom)
install_dungeon_sounds(out.parent,rom)
s=dungeon_treasure(s,rom,out.parent)
update_native_frames(out.parent/'world/link-home-story-reference.json')
actor.write_text(intro_transitions(sleeping_eyes(opening_actor(moving_sword_actor(actor.read_text())))))
out.write_text(s)
print('Patched',out)
