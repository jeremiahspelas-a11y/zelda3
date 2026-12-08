"""Physical cottage thresholds, low opening coverage, and native interaction audio."""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parent
def apply(s,manifest):
 if 'function openingUnderRoof(' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:125],s.count(a))
  s=s.replace(a,b,1)
 one('function openingShot(', (ROOT/'seamless-door-storm.js').read_text()+'\nfunction openingShot(')
 start=s.index(' // Start above the cottage as in the SNES composition.')
 end=s.index(' const talk=',start)
 s=s[:start]+''' const two=openingUnderRoof(room,layout,uncle);
 const dolly=n=>mix(two,view([two.eye[0]+.07,two.eye[1]-.13,two.eye[2]-.18],two.target,1.12),reduced?0:ease(n/3800));
'''+s[end:]
 one("   const filmCut=storyRoute&&homeOpening?.active&&eye.y>home.y+1.97;\n   const cut=filmCut?'south':linkHomeRoofCut", "   const cut=storyRoute&&homeOpening?.active?null:linkHomeRoofCut")
 one("  const localRoom=directHouse&&shellInside();\n  if(!localRoom)drawWideLight", "  drawWideLight")
 one("for(const s of localRoom?[]:areaScenes)","for(const s of areaScenes)")
 # Select the neighboring room from the same modular door placement used by
 # collision. Draw with opaque walls on both sides; no cut, warp, or screenshot.
 one("  for(const door of cottageDoors)if(worldBoxVisible(",'''  const otherRoom=shellInside();
  if(otherRoom&&otherRoom.model.id!=='link-home')drawCottageRoom(gl,attr,restore,otherRoom,true);
  for(const door of cottageDoors)if(worldBoxVisible(''')
 one("[door.x+1.25,door.y+2.1,door.front+.16]],view))drawLinkHomeDoor(gl,attr,restore,door);",'''[door.x+1.25,door.y+2.1,door.front+.16]],view)){
    if(door!==otherRoom&&door.model.id!=='link-home'&&
       linkHomeDoor.doorFor(door.model.id).state(now)>.02)drawCottageRoom(gl,attr,restore,door,true);
    drawLinkHomeDoor(gl,attr,restore,door);
  }''')
 one("function drawCottageRoom(gl,attr,restore,room){","function drawCottageRoom(gl,attr,restore,room,solid=false){")
 one("skip=cottageCutWall(mesh,[eye.x,eye.y,eye.z]);","skip=solid?null:cottageCutWall(mesh,[eye.x,eye.y,eye.z]);")
 one("  if(shell&&shell.model.id!=='link-home'){drawCottageRoom(gl,attr,restore,shell);drawLinkHomeDoor(gl,attr,restore,shell);return true;}","  // Cottage shells share the outdoor render pass on both sides of the threshold.")
 # No separate render pass or dark clear for connected cottage shells.
 one("cottageCutaway=(!!conn.shellInside()&&conn.shellInside().model.id!=='link-home')||!conn.active()", "cottageCutaway=!conn.active()")
 one("conn.bindAtlasOverlay(gl,p,!cottageCutaway&&!interior&&!walker.tunnel&&!conn.indoors());","conn.bindAtlasOverlay(gl,p,!cottageCutaway&&!interior&&!walker.tunnel&&!conn.indoors()&&!conn.shellInside());")
 one("  if(cameraMode==='fps')return true;\n  return scene.id===85?castleCellar85.showCeiling(scene,eye):eye.y<2.65&&pitch>-.60;","  return true;")
 one(" function cottageFollow(outdoor,p,yaw,pitch){\n  roofPitch=null;",''' function cottageFollow(outdoor,p,yaw,pitch){
  roofPitch=null;
  if(indoors()&&[85,97].includes(scene.id)&&castleRoofMode!=='cut')return capVaultCamera(outdoor,p,2.28);
  const shell=shellInside();
  if(shell&&shell.model.id!=='link-home')return capVaultCamera(outdoor,p,shell.y+1.44);''')
 one("door.toggle(performance.now());dirty=true;refresh();return true;", "door.toggle(performance.now());dungeonCue('cottage.door');dirty=true;refresh();return true;")
 one("   if(n){dirty=true;msg(n===1?'Bush cut'", "   if(n){dungeonCue('bush.cut');dirty=true;msg(n===1?'Bush cut'")
 one("   propHeld=o;touchActor?.setCarrying(true);", "   dungeonCue('outdoor.lift');propHeld=o;touchActor?.setCarrying(true);")
 one("   msg('Thrown');dirty=true;refresh();", "   dungeonCue('dungeon.pot.throw');msg('Thrown');dirty=true;refresh();")
 # One source-driven wreck cue for every landed throw, not for every frame.
 one(" function addPropBreak(o,yaw,now,duration){", " function addPropBreak(o,yaw,now,duration,landed=false){\n  if(landed)dungeonCue(o.kind==='bush'?'bush.break':'dungeon.pot.shatter');")
 one("addPropBreak({...o,...to,v:null},yaw,now,345)","addPropBreak({...o,...to,v:null},yaw,now,345,true)")
 # Render the same persistent state through an open door; don't activate
 # collision or grant pickups until Link actually enters.
 one(" function dungeonActiveChests(){"," function dungeonActiveChests(visibleHome=null){")
 one("  const h=shellInside();\n  if(h?.model.id==='link-home'){","  const h=shellInside()??visibleHome;\n  if(h?.model.id==='link-home'){")
 one("  for(const c of dungeonActiveChests()){","""  const h=!indoors()&&findLinkHome();
  const visibleHome=h&&Math.hypot(walker.x-h.x,walker.z-h.door)<10&&linkHomeDoor.state(now)>.02?h:null;
  for(const c of dungeonActiveChests(visibleHome)){""")
 one("  const room=syncIndoorObjects();\n  if(room){\n   for(const p of indoorPots(room))","""  const room=syncIndoorObjects();
  if(!room&&visibleHome)for(const p of indoorPots(260))mesh.pottery(p,.70);
  if(room){
   for(const p of indoorPots(room))""")
 one("const GAME_EFFECTS=", "const NATIVE_THRESHOLD_EFFECTS="+json.dumps(manifest['cues'],separators=(',',':'))+";\nconst GAME_EFFECTS=")
 one("makeRomEffects(audio,GAME_EFFECTS,bytes)", "makeRomEffects(audio,{...GAME_EFFECTS,...NATIVE_THRESHOLD_EFFECTS},bytes)")
 one("function makeRomStorm(ctx,loadBytes){","function makeRomStorm(ctx,loadBytes,onRainStarted=()=>{}){")
 one("loops.set(next,{src,gain});src.start(t);fade(gain.gain,1,t,.18);","loops.set(next,{src,gain});src.start(t);fade(gain.gain,1,t,.18);onRainStarted();")
 one("let stormPath=null,stormStart=0,", "let introRainAt=0,rainAudibleAt=0,stormPath=null,stormStart=0,")
 one("  if(!homeOpening?.active||!openingRevealed||now-openingPressAt<95)return false;","  if(!homeOpening?.active||!openingRevealed||homeOpening.stage==='begin'||now-openingPressAt<95)return false;")
 one("  const {pose,stage,speaker,body,label,glyph,elapsed}=homeOpening.frame(t);",'''  // Give the first decoded rain loop a head start. If Android requires a
  // gesture, don't block the game; its first tap unlocks the same loop.
  if(homeOpening.stage==='begin'&&openingRevealed&&
     (rainAudibleAt?t-rainAudibleAt>=580:t-introRainAt>=1100))homeOpening.advance(t);
  const {pose,stage,speaker,body,label,glyph,elapsed}=homeOpening.frame(t);''')
 one("  stormStart=performance.now();homeOpening.advance(stormStart);updateLinkOpening(stormStart);","  stormStart=introRainAt=performance.now();updateLinkOpening(stormStart);")
 one("    stormAudioState,openingPress,startPalaceDescent,filmLens:","    stormAudioState,openingPress,rainAudible:()=>{rainAudibleAt=performance.now();},startPalaceDescent,filmLens:")
 one("storm=makeRomStorm(audio,bytes);","storm=makeRomStorm(audio,bytes,conn.rainAudible);")
 one("   if(!player)player=makeRomPlayer(audio,SNES_MUSIC.tracks,bytes,label);\n   markCue(true);","   storm?.update({...conn.stormAudioState(),enabled:fxEnabled});\n   if(!player)player=makeRomPlayer(audio,SNES_MUSIC.tracks,bytes,label);\n   markCue(true);")
 one("  else if(audio?.state!=='running')void audioReady().catch(()=>{});", "  else if(audio?.state!=='running')void audioReady().then(()=>storm?.update({...conn.stormAudioState(),enabled:fxEnabled})).catch(()=>{});")
 one(" const timer=setInterval(()=>{markCue();", " if(document.documentElement.dataset.romOpening)void audioReady(false).catch(()=>{});\n const timer=setInterval(()=>{markCue();")
 return s
if __name__=='__main__':
 import sys
 p=Path(sys.argv[1]);m=json.loads(Path(sys.argv[2]).read_text());p.write_text(apply(p.read_text(),m))
