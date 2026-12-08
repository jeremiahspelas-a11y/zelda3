"""Wire the original sword-and-shield handoff into the private 3D prologue."""
from pathlib import Path
HERE=Path(__file__).resolve().parent
def apply(s):
 if 'function openingEquipment(' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:140],s.count(a))
  s=s.replace(a,b,1)
 one('const conn=(()=>{',(HERE/'uncle-handoff.js').read_text()+'\nconst conn=(()=>{')
 one(" const lightSave=makeLightSave({getItem:k=>globalThis.localStorage?.getItem(k)??null,setItem:(k,v)=>{if(!globalThis.localStorage)throw Error('disabled');globalThis.localStorage.setItem(k,v);}});",
  """ const openingQuery=new URLSearchParams(location.search);
 const openingPlaythrough=romWorldLaunch(openingQuery).start==='prologue'||openingQuery.get('story')==='1';
 const adventureKey=openingPlaythrough?OPENING_SAVE_KEY:LIGHT_SAVE_KEY;
 const writeAdventure=d=>globalThis.localStorage.setItem(adventureKey,JSON.stringify(d));
 const lightSave=makeLightSave({getItem:()=>globalThis.localStorage?.getItem(adventureKey)??null,setItem:(_,v)=>globalThis.localStorage.setItem(adventureKey,v)});""")
 one("makeDungeonTreasureStore(lightSave.get,d=>localStorage.setItem(LIGHT_SAVE_KEY,JSON.stringify(d)),ROM_DUNGEON_OBJECTS)","makeDungeonTreasureStore(lightSave.get,writeAdventure,ROM_DUNGEON_OBJECTS)")
 one("try{localStorage.setItem(LIGHT_SAVE_KEY,JSON.stringify(next));return true;}catch{return false;}","try{writeAdventure(next);return true;}catch{return false;}")
 one(" function loadHouseUncle(room,gl,program,attr,restore){", (HERE/'uncle-handoff-ui.js').read_text()+"\n function loadHouseUncle(room,gl,program,attr,restore){")
 one("""  unclePending=import('./uncle-equipment/uncle_actor.js?stage=3')""","""  warmStoryUncle(gl,program,attr,restore);
 }
 function warmStoryUncle(gl,program,attr,restore){
  if(uncleActor||unclePending)return;
  unclePending=import('./uncle-equipment/uncle_actor.js?stage=4')""")
 one("function referenceOpen(){return !!(palaceTalk?.open", "function referenceOpen(){return !!(passageTalk?.open||palaceTalk?.open")
 one(" function updateLinkOpening(t){\n  if(tableauTick(t))return true;", " function updateLinkOpening(t){\n  if(renderPassageText(t))return true;\n  if(tableauTick(t))return true;")
 one("  const treasure=dungeonObjectAction();if(treasure)return treasure;","""  const treasure=dungeonObjectAction();if(treasure)return treasure;
  const uncle=passageUncle();
  if(uncle&&!storyGearReady()&&handoffReach(walker,uncle,linkYaw))return {label:'Talk to Uncle',call:beginPassageTalk};""")
 one("  drawChunk(gl,program,attr,restore,scene);\n  if(scene.id===85", "  drawChunk(gl,program,attr,restore,scene);\n  drawPassageUncle(gl,program,attr,restore,performance.now());\n  if(scene.id===85")
 one(" if(propHeld){interactProp();return false;}\n if(!touchActor.swordDrawn)", " if(propHeld){interactProp();return false;}\n if(!storyGearReady())return false;\n if(!touchActor.swordDrawn)")
 one("if(walker.drop||dungeonCarrying()||swordJump||rollingUntil>performance.now()||touchActor.guard(true)===false)", "if(!storyGearReady()||walker.drop||dungeonCarrying()||swordJump||rollingUntil>performance.now()||touchActor.guard(true)===false)")
 one("if(guardPointer!==null||!allowed()||!touchActor||walker.drop||dungeonCarrying()", "if(guardPointer!==null||!allowed()||!storyGearReady()||!touchActor||walker.drop||dungeonCarrying()")
 one("  for(const b of [aBtn,bBtn,zBtn,rBtn])b.hidden=looking;","""  for(const b of [aBtn,zBtn])b.hidden=looking;
  bBtn.hidden=looking||!storyGearReady()&&!dungeonCarrying();
  rBtn.hidden=looking||!storyGearReady();""")
 one("if(!swordFocused()||!touchActor?.swordDrawn", "if(!storyGearReady()||!swordFocused()||!touchActor?.swordDrawn")
 one("lookOnly:()=>dungeonLock()", "storyGearReady,lookOnly:()=>dungeonLock()")
 one("ocarinaActor.draw(clock,{storyPose:pose,", "ocarinaActor.draw(clock,{hasGear:conn.storyGearReady(),storyPose:pose,")
 one("young/actor.js?motion=starter1","young/actor.js?motion=starter-uncle2")
 one("""   if(start==='prologue'){
    const home=""","""   if(start==='prologue'){
    if(openingGear.has()){
     const p=PALACE_HOLE.portal,r=getScene('room',85,p);
     const q=r&&free(r,-1.30,-7.55);
     if(q&&set(r,q,-2.57)){
      window.romWorldFinish?.(true);
      return;
     }
    }
    const home=""")
 one("if(p.id===4&&activeCastleFront()){","if(p.id===4&&activeCastleFront()){")
 one("   if(label.startsWith('Lift'))return 'Lift';", "   if(label.startsWith('Lift'))return 'Lift';\n   if(label.startsWith('Talk'))return 'Talk';")
 # Preserve original replay collectibles while allowing a fresh story save
 # separate from previously published one-off demos.
 return s

def link_actor(s):
 if 'hasGear=true' in s:return s
 a='chargeSide=false,storyPose=null})';b='chargeSide=false,storyPose=null,hasGear=true})'
 assert s.count(a)==1 and s.count('(!storyPose||!a.gear)')==1
 return s.replace(a,b,1).replace('(!storyPose||!a.gear)','(!a.gear||hasGear&&!storyPose)',1)

def uncle_actor(s):
 if 'fallen=false' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b,1)
 one(" walk.play();",""" walk.play();
 const collapse=asset.animations.find(x=>x.name==='dying_backwards');
 const down=collapse?mix.clipAction(collapse).play():null;""")
 one("function pose(t,moving=false,weight=1,walkTime=t){","function pose(t,moving=false,weight=1,walkTime=t,fallen=false){")
 one("""  idle.setEffectiveWeight(1-blend);walk.setEffectiveWeight(blend);
  idle.time=t%clip.duration;walk.time=walkTime%walk.getClip().duration;mix.update(0);root.updateMatrixWorld(true);
  aim""","""  idle.setEffectiveWeight(fallen&&down?0:1-blend);walk.setEffectiveWeight(fallen&&down?0:blend);
  if(down){down.setEffectiveWeight(fallen?1:0);down.time=Math.max(.01,collapse.duration-.035);}
  idle.time=t%clip.duration;walk.time=walkTime%walk.getClip().duration;mix.update(0);root.updateMatrixWorld(true);
  if(fallen&&down)return;
  aim""")
 one("parts.push({mesh,p,n,uv,index,src,begin:", """let node=mesh,gear=false;
   while(node){if(node===rig.sword||node===rig.shield){gear=true;break;}node=node.parent;}
   parts.push({mesh,p,n,uv,index,src,gear,begin:""")
 one("spot.x,spot.y,spot.z,spot.yaw].join(':')","spot.x,spot.y,spot.z,spot.yaw,!!spot.fallen,spot.equipped!==false].join(':')")
 one("spot.walkMix??1,spot.walkTime??time);","spot.walkMix??1,spot.walkTime??time,!!spot.fallen);")
 one("   for(const a of parts){\n    gl.bindTexture","   for(const a of parts){\n    if(a.gear&&spot.equipped===false)continue;\n    gl.bindTexture")
 return s
if __name__=='__main__':
 import sys
 d=Path(sys.argv[1])
 for f,fn in [(d/'index.html',apply),(d/'young/actor.js',link_actor),(d/'uncle-equipment/uncle_actor.js',uncle_actor)]:
  f.write_text(fn(f.read_text()))
