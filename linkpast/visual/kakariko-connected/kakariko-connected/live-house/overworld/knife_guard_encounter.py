"""Room $55 Knife Guard encounter. Does not alter ROM, terrain or the active site."""
from pathlib import Path
HERE=Path(__file__).parent
def apply(s):
 if 'const KNIFE_ANCHORS=' in s:return s
 def add(old,new):
  nonlocal s
  if s.count(old)!=1:raise ValueError((old[:125],s.count(old)))
  s=s.replace(old,new,1)
 add('const conn=(()=>{',(HERE/'knife-guard-encounter.js').read_text()+'\nconst conn=(()=>{')
 add(' function drawDungeonObjects(gl,attr,restore,now){',''' let knifeRoom=null,knifeState=null,knifeActor=null,knifeActorLoad=null,knifeDrawn=0,knifeMarkBuffer=null;
 function drawKnifeMark(gl,attr,restore,m,now){
  if(!m?.hp)return;
  const b=basis(yaw,0),y=m.y+2.16+.035*Math.sin(now*.009),p=(a,v)=>[m.x+b.right[0]*a,y+v,m.z+b.right[2]*a];
  const q=[p(-.14,.077),p(0,-.049),p(.14,.077),p(-.14,.077),p(.14,.077),p(0,.128)],data=[];
  for(const v of q)data.push(...v,1,.78,.24,0,...b.back);
  knifeMarkBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,knifeMarkBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
  linkHomeDrawBuffer(gl,attr,knifeMarkBuffer,6);restore();
 }
 const knifeTargeting=makeKnifeTargeting();
 function knifeTargets(){
  if(!knifeActive()||knifeState.loss||cameraMode!=='third'||!allowed())return [];
  return knifeState.mobs.filter(m=>m?.hp&&Math.abs(m.y-walker.y)<.62&&
   Math.hypot(m.x-walker.x,m.z-walker.z)<8&&knifeLine(walker,m,(x,z,r)=>free(scene,x,z,r)))
   .sort((a,b)=>Math.hypot(a.x-walker.x,a.z-walker.z)-Math.hypot(b.x-walker.x,b.z-walker.z)||a.index-b.index);
 }
 function knifeTargetTap(){
  if(!knifeActor||!knifeTargeting.tap(performance.now(),knifeTargets()))return false;
  zBtn.setAttribute('aria-pressed','true');setLabel(zBtn.lastElementChild,'Locked '+(knifeTargeting.target.index+1));
  dirty=true;return true;
 }
 function knifeAim(now){
  if(!knifeTargeting.target)return;
  const mark=knifeTargeting.tick(now,knifeTargets());
  if(!mark){zBtn.setAttribute('aria-pressed','false');setLabel(zBtn.lastElementChild,'Target');dirty=true;return;}
  linkYaw=Math.atan2(mark.x-walker.x,mark.z-walker.z);
  const desire=linkYaw-Math.PI;
  yaw+=Math.atan2(Math.sin(desire-yaw),Math.cos(desire-yaw))*.15;
  updateGroundCamera();dirty=true;
 }
 const knifeQA=new URLSearchParams(location.search).get('placements')==='1';
 function knifeActive(){
  if(!indoors()||scene?.id!==85){knifeState?.pause();if(knifeRoom){knifeTargeting.clear();zBtn.setAttribute('aria-pressed','false');setLabel(zBtn.lastElementChild,'Center');}knifeRoom=null;knifeState=null;return false;}
  if(knifeRoom!==scene){
   setLabel(zBtn.lastElementChild,'Target');
   knifeRoom=scene;
   knifeState=makeKnifeEncounter(scene,castleCellar85.projectZ,(x,z,r)=>free(scene,x,z,r));
  }
  return true;
 }
 function knifeDamage(amount){
  const data=lightSave.get();
  if(data.error)return null;
  // The initial encounter normally subtracts half a heart. The current web
  // playtest has no game-over flow: keep a half-heart floor, then ask to leave.
  const hp=Math.max(0,(data.data.life8??24)-amount);
  try{writeAdventure({...data.data,life8:Math.max(4,hp)});}catch{return null;}
  dirty=true;msg(hp?'Knife Guard hit Link':'Link is down · leave and re-enter the cellar to retry');
  return hp;
 }
 function knifeUpdate(now){
  if(!knifeActive())return;
  knifeAim(now);
  if(!knifeActor||!allowed()||walker.drop||passageTalk?.open||padMenu.open){knifeState.pause();return;}
  knifeState.tick(now,walker,knifeDamage,dungeonCue);dirty=true;
 }
 function knifeContact(event,profile){
  if(event!=='sword.contact'||!knifeActor||!knifeActive())return;
  const near=knifeState.mobs.some(m=>m?.hp&&Math.hypot(m.x-walker.x,m.z-walker.z)<2);
  const hit=knifeState.strike(walker,linkYaw,profile,swordArcHits,dungeonCue);
  if(hit)msg(knifeState.mobs.some(m=>m?.hp)?'Knife Guard hit':'Knife Guards defeated');
  else if(near)msg('Sword missed');
 }
 function drawKnifeGuardEncounter(gl,program,attr,restore,now){
  if(!knifeActive())return;
  knifeActorLoad??=import('./castle-knife-guard/knife-guard-actor.js')
   .then(m=>m.importPalaceGuard(gl,program,attr,restore))
   .then(a=>{knifeActor=a;dirty=true;}).catch(e=>{console.warn('Knife Guard rig could not load',e);dirty=true;});
  knifeDrawn=0;
  if(knifeActor&&cameraMode!=='map')for(const m of knifeState.mobs){
   if(!m||!m.hp&&(!m.death||(m.death&4)))continue;
   const clip=m.hp&&m.phase==='walk'&&!m.stun?'Walking':'Idle';
   knifeActor.draw(m.age/60,{...m,clip});knifeDrawn++;
   if(m===knifeTargeting.target)drawKnifeMark(gl,attr,restore,m,now);
  }
  if(knifeQA)window.knifeGuardAudit={
   room:85,loaded:!!knifeActor,drawn:knifeDrawn,target:knifeTargeting.target?.index??null,verdict:knifeState.verdict,life8:lightSave.get().data.life8??24,
   mobs:knifeState.mobs.map((m,i)=>m?{...m,source:KNIFE_ANCHORS[i]}:{skipped:true,source:KNIFE_ANCHORS[i]})};
 }
 function drawDungeonObjects(gl,attr,restore,now){''')
 add("const swordFocused=()=>allowed()&&(swordFocusPointer!==null||swordFocusKey);","const swordFocused=()=>allowed()&&(knifeTargeting.target!==null||swordFocusPointer!==null||swordFocusKey);")
 add('''  if(!allowed())return;yaw=linkYaw-Math.PI;pitch=activeFollow().pitch;updateGroundCamera();dirty=true;syncExplore(true);msg('Camera centered');
 });
 zBtn.addEventListener('pointerdown',e=>{
  if(e.button!==0||!allowed()||swordFocusPointer!==null)return;
  e.preventDefault();zBtn.setPointerCapture(e.pointerId);zBtn.onclick(e);swordFocusPointer=e.pointerId;
  if(trainingVisible()){const t=training.target;linkYaw=Math.atan2(t.x-walker.x,t.z-walker.z);yaw=linkYaw-Math.PI;updateGroundCamera();}
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])zBtn.addEventListener(type,e=>{
  if(e.pointerId===swordFocusPointer){swordFocusPointer=null;dirty=true;}
 });''','''  if(!allowed()||knifeTargetTap())return;
  if(trainingVisible()){const t=training.target;linkYaw=Math.atan2(t.x-walker.x,t.z-walker.z);}
  yaw=linkYaw-Math.PI;pitch=activeFollow().pitch;updateGroundCamera();dirty=true;syncExplore(true);msg('Camera centered');
 });
 // Use the single native click event. Calling the handler on pointerdown
 // as well would count a single phone tap as two during synthesized click.
 zBtn.style.touchAction='manipulation';''')
 add(" const [zBtn]=padded('Z'", " const [zBtn,zCaption]=padded('Z'")
 add("  for(const b of [aBtn,zBtn])b.hidden=looking;", """  const locked=knifeTargeting.target!==null;
  zBtn.setAttribute('aria-pressed',String(locked));
  setLabel(zCaption,locked?'Locked':scene?.id===85?'Target':'Center');
  for(const b of [aBtn,zBtn])b.hidden=looking;""")
 add(" const [rBtn]=padded('R'","  zBtn.setAttribute('aria-label','Z: Tap to lock or unlock a target; double-tap to switch');\n const [rBtn]=padded('R'")
 add('conn.drawDungeonObjects(gl,attr,bindMain,now);','conn.drawDungeonObjects(gl,attr,bindMain,now);conn.drawKnifeGuardEncounter(gl,p,attr,bindMain,now);')
 add('conn.tickPractice(now);','conn.tickPractice(now);conn.knifeUpdate(now);')
 add('tickPractice,renderPractice,renderProps,linkEvent,','tickPractice,knifeUpdate,drawKnifeGuardEncounter,renderPractice,renderProps,linkEvent,')
 add('  dungeonActionCue(event,profile);propCue(event,profile);','  dungeonActionCue(event,profile);propCue(event,profile);knifeContact(event,profile);')
 return s

def stage(dist):
 """Build the reusable upload shim; share the existing private studio knife GLB."""
 source=(dist/'connected-village/palace-guards/palace-guard-actor.js').read_text()
 render=source[source.index('export async function importPalaceGuard'):].replace(
  "'golden-sentinel-mobile.glb'", "'../../castle-guard-studio/knife-guard.glb'").replace(
  'rigSentinel(asset)','rigSentinel(asset,()=>{const gear=buildStudioGear("knife-guard");return gear;})').replace(
  'if(!mesh.isMesh)return;', 'if(!mesh.isMesh||!mesh.visible||mesh.parent?.visible===false)return;').replace(
  "const poseKey=spot.alert?'alert':'idle';","const poseKey=spot.clip??'Idle';").replace(
  'rig.pose(tick/15,spot.alert);','rig.pose(tick/15,false,poseKey);')
 # Use the approved full-size studio body and dual-loop shield. The shield
 # is presentation only: the native $4B has no parry mechanic.
 studio=(dist/'castle-guard-studio/studio-actor.js').read_text().replace(
  "'../connected-village/young/shield-surfaces.js'","'../young/shield-surfaces.js'")
 assert 'from' in studio and 'rigSentinel(asset,gearBuilder)' in studio
 dest=dist/'connected-village/castle-knife-guard';dest.mkdir(exist_ok=True)
 (dest/'knife-guard-actor.js').write_text(studio+"\nimport {GLTFLoader} from '../young/vendor/GLTFLoader.js';\n"+render)

if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('html',type=Path);p.add_argument('--stage-dist',type=Path)
 o=p.parse_args()
 if o.stage_dist:stage(o.stage_dist)
 o.html.write_text(apply(o.html.read_text()))
