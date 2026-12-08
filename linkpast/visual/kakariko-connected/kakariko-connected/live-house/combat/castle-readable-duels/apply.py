"""Live Castle duel on top of the Ocarina directional guard checkpoint."""
from pathlib import Path
import sys
root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
pack=Path(__file__).parent
rules=(pack/'duel-rules.mjs').read_text()
(root/'duel-rules.mjs').write_text(rules)
(root/'duel-hud.css').write_text((pack/'duel-hud.css').read_text())

def edit(rel, rows):
 p=root/rel;s=p.read_text()
 for old,new,*count in rows:
  if s.count(old)!=(count[0] if count else 1):raise ValueError(f'{rel}: expected exactly one match: {old[:100]} ({s.count(old)})')
  s=s.replace(old,new)
 p.write_text(s)

soldier_engine=[
 ("   const same=onPitch(m,p)&&!p.drop;", "   if(m.duel)continue;\n   const same=onPitch(m,p)&&!p.drop;"),
 ("   if(same&&now>=(m.blockUntil", "   if(!cb.staged&&same&&now>=(m.blockUntil"),
 ("m.stun?'hurt':m.phase==='chase'?'rush':", "m.stun?'hurt':m.duelAware?(m.duelAdvance?'rush':'stance'):m.phase==='chase'?'rush':"),
 ("   if(m.phase==='idle'){\n    if(m.timer--<=0){", """   if(cb.staged&&m.duelAware&&same){
    const delta=gap(m,p),heading=Math.atan2(p.x-m.x,p.z-m.z);
    m.yaw+=Math.atan2(Math.sin(heading-m.yaw),Math.cos(heading-m.yaw))*.24;
    m.dir=facing(m,p);
    m.duelAdvance=delta>1.12&&slide(m,m.x+(p.x-m.x)/delta*16/256,m.z+(p.z-m.z)/delta*16/256,p);
    if(m.duelAdvance)m.anim+=2;
    continue;
   }
   m.duelAdvance=false;
   if(m.phase==='idle'){
    if(m.timer--<=0){"""),
 ("if(profile.key!=='spinCut'&&profile.key!=='jumpCut'&&!profile.radial&&\n      inArc(p,yaw,tip,profile)&&castleSoldierLine(p,tip,floor)){",
  """if(cb.staged?cb.defend?.(m)&&inArc(p,yaw,m,profile):
      profile.key!=='spinCut'&&profile.key!=='jumpCut'&&!profile.radial&&
      inArc(p,yaw,tip,profile)&&castleSoldierLine(p,tip,floor)){"""),
]
edit('castle-soldier/engine.mjs',soldier_engine)
edit('index.html',soldier_engine+[
 ('<link rel="stylesheet" href="./shield-combat.css">','<link rel="stylesheet" href="./shield-combat.css">\n<link rel="stylesheet" href="./duel-hud.css">'),
 ("const guardBound=", "const {makeCastleDuels,duelGuardParry,duelDodgeInput,makeDodge,dodgeMotion,dodgeLift,dodgeProtected,duelWalk}=(()=>{\n"+rules.replace('export ','')+"""
 return {makeCastleDuels,duelGuardParry,duelDodgeInput,makeDodge,dodgeMotion,dodgeLift,dodgeProtected,duelWalk};
})();
const guardBound="""),
 (" function tick(now,p,damage,cue){"," function tick(now,p,damage,cue,staged=false){"),
 ("  if(m.phase==='idle')m.charge", """  if(m.duel||m.duelParry>0)return;
  if(m.duelAware&&p&&!p.drop){
   const d=Math.hypot(m.x-p.x,m.z-p.z),yaw=Math.atan2(p.x-m.x,p.z-m.z);
   m.yaw+=knifeBound(Math.atan2(Math.sin(yaw-m.yaw),Math.cos(yaw-m.yaw)),-.19,.19);
   const step=18/256;
   m.duelAdvance=d>.87&&!slide(m,(p.x-m.x)/d*step,(p.z-m.z)/d*step,p);
   return;
  }
  m.duelAdvance=false;
  if(m.phase==='idle')m.charge"""),
 ("    if(clock<readyAt||clock<", "    if(staged||clock<readyAt||clock<"),
 (" function strike(p,yaw,profile,arc,cue){"," function strike(p,yaw,profile,arc,cue,defend){"),
 ("   m.hp=Math.max(0,m.hp-(profile.key==='spinCut'?4:2));hits++;","   if(m.duelParry>0||defend?.(m))continue;\n   m.hp=Math.max(0,m.hp-(profile.key==='spinCut'?4:2));hits++;"),
 ("  if(m.contact)m.contact--;","  if(m.contact)m.contact--;\n  if(m.duelParry>0)m.duelParry--;"),
 ("return !m.hp?'defeat':m.stun?'hurt':m.contact?'contact':", "return !m.hp?'defeat':m.stun?'hurt':m.duelParry?'parry':m.duelAware?(m.duelAdvance?'rush':'stance'):m.contact?'contact':"),
 (" const knifeTargeting=makeKnifeTargeting();"," const knifeTargeting=makeKnifeTargeting(),castleDuels=makeCastleDuels();"),
 ("  knifeRoom=null;knifeRecoil=null;knifeResetFocus('Target');","  knifeRoom=null;knifeRecoil=null;castleDuels.clear();knifeResetFocus('Target');"),
 ("if(knifeRoom){knifeState?.pause();soldierArmy?.pause?.();knifeResetFocus('Center');}","if(knifeRoom){knifeState?.pause();soldierArmy?.pause?.();castleDuels.clear();if(castleDodge){castleDodge=null;touchActor?.cancelAction();}knifeResetFocus('Center');}"),
 ("  if(knifeRoom!==scene){\n   knifeResetFocus('Target');","  if(knifeRoom!==scene){\n   castleDuels.clear();knifeResetFocus('Target');"),
 ("  cancelGuardInputs(false);rollingUntil=0;cancelSwordInput();","  cancelGuardInputs(false);rollingUntil=0;castleDodge=null;cancelSwordInput();"),
 ("   knifeState.pause();soldierArmy?.pause?.();knifeCameraAt=null;return false;", "   knifeState.pause();soldierArmy?.pause?.();castleDuels.pause();knifeCameraAt=null;return false;"),
 ("""   const damage=(amount,m)=>knifeDamage(amount,m,now);
   if(knifeActor)knifeState.tick(now,walker,damage,dungeonCue);
   if(readySoldierArmy()&&!castleVitals.defeated){
    const soldierDamage=(amount,m)=>{const hp=damage(amount,m);if(Number.isFinite(hp))dungeonCue('player.hurt');return hp;};
    soldierArmy.tick(now,walker,{damage:soldierDamage,cue:dungeonCue,active:true});
   }""","""   if(knifeActor)knifeState.tick(now,walker,null,dungeonCue,true);
   if(readySoldierArmy())soldierArmy.tick(now,walker,{cue:dungeonCue,active:true,staged:true});
   castleDuels.step(now,walker,knifeAllMobs().filter(guardReady),{
    path:m=>m.variant?soldierActor?.blade(m.variant):knifeActor?.attackPath,
    clear:(m,p)=>knifeLine(m,p,(x,z,r)=>free(scene,x,z,r)),
    hit:(m,at)=>{
     if(dodgeProtected(castleDodge,at)){
      shieldFeedback={at,kind:'evade'};dirty=true;return 'dodge';
     }
     const hp=knifeDamage(4,m,at);
     if(Number.isFinite(hp))dungeonCue('player.hurt');
     return hp;
    },
    notice:(what,m)=>{
     if(what==='swing')dungeonCue('sword.swish');
     if((what==='miss'||what==='dodged')&&knifeTargeting.target===m&&shieldFeedback?.kind!=='evade'){
      shieldFeedback={at:now,kind:'open'};dirty=true;
     }
    },
   });"""),
 ("  knifeState?.pause();soldierArmy?.pause?.();knifeCameraAt=null;knifeHudSync();", "  knifeState?.pause();soldierArmy?.pause?.();castleDuels.pause();knifeCameraAt=null;knifeHudSync();"),
 ("""  const hit=knifeActor?knifeState.strike(walker,linkYaw,profile,swordArcHits,dungeonCue):0;
  const s=readySoldierArmy()?soldierArmy.strike(walker,linkYaw,profile,swordArcHits,{cue:dungeonCue,parry:guardWeaponTink}):null;""","""  let knifeParries=0;
  const defend=m=>duelGuardParry(m,walker,profile);
  const hit=knifeActor?knifeState.strike(walker,linkYaw,profile,swordArcHits,dungeonCue,m=>{
   if(!defend(m))return false;
   knifeParries++;m.duelParry=12;dungeonCue('enemy.soldier.parry');guardWeaponTink();return true;
  }):0;
  const s=readySoldierArmy()?soldierArmy.strike(walker,linkYaw,profile,swordArcHits,{cue:dungeonCue,parry:guardWeaponTink,staged:true,defend}):null;"""),
 ("else if(s?.parries)msg('The guard parried');","else if(knifeParries||s?.parries)msg('The guard parried · circle or wait for the opening');"),
 ("if(m===knifeTargeting.target)drawKnifeMark(gl,attr,restore,m,now);","if(m===knifeTargeting.target||m.duel?.stage==='tell')drawKnifeMark(gl,attr,restore,m,now);",2),
 ("  for(const v of q)data.push(...v,1,.78,.24,0,...b.back);","  const tag=m.duel?.stage==='tell'?[1,.40,.16]:[1,.78,.24];\n  for(const v of q)data.push(...v,...tag,0,...b.back);"),
 ("motion=oot-guard2","motion=readable-duel1",2),
 ("pack=oot-guard2","pack=readable-duel1"),
 ("function swordTap(now=performance.now()){\n if(!allowed()", "function swordTap(now=performance.now()){\n if(castleDodge||!allowed()"),
 (" if(!allowed()||walker.drop||touchActor?.guardPlanted||dungeonCarrying()", " if(castleDodge||!allowed()||walker.drop||touchActor?.guardPlanted||dungeonCarrying()"),
 ("  if(!readyGuardInput()||touchActor.guard(true)===false)return false;", "  if(castleDodge||!readyGuardInput()||touchActor.guard(true)===false)return false;"),
 ("const swordHeadingHeld=()=>propPending", "const swordHeadingHeld=()=>!!castleDodge||propPending"),
 (" let rollingUntil=0,rollStart=0,",""" let castleDodge=null;
 function castleDodgeIntent(){
  if(!knifeTargeting.target||castleDodge||touchActor?.guardPlanted||dungeonCarrying()||dungeonPendingPot||propHeld||propPending)return null;
  const k=(...names)=>names.some(n=>cameraKeys.has(n))?1:0;
  const input=cameraMotion(joy.x+k('d','arrowright')-k('a','arrowleft'),
    joy.z+k('s','arrowdown')-k('w','arrowup'),yaw,1,1);
  return duelDodgeInput(input.dx,input.dz,linkYaw);
 }
 function startCastleDodge(kind,now=performance.now()){
  if(!kind||!touchActor||rollingUntil>now||swordJump||walker.drop)return false;
  const duration=touchActor.action(kind);
  if(!duration)return false;
  cancelSwordInput();nativeHouse.stopAssist();trailWalk=null;
  castleDodge=makeDodge(kind,now,linkYaw,duration*1000);
  dirty=true;msg(kind==='dodgeBack'?'Backflip':'Side hop');return true;
 }
 let rollingUntil=0,rollStart=0,"""),
 ("  rollingUntil=0;cancelGuardInputs();", "  rollingUntil=0;castleDodge=null;cancelGuardInputs();"),
 ("  setLabel(shieldStatus,recent==='block'?'Blocked!':recent==='side'?'Shield bypassed':'');",
  """  setLabel(shieldStatus,recent==='block'?'Blocked!':recent==='side'?'Shield bypassed':
   recent==='evade'?'Dodged!':recent==='open'?'Counter now':'');"""),
 ("  const caption=controllerAction(focusLabel,moving,touchActor?.canStow,swordFocused()&&touchActor?.swordDrawn);",
  """  const evasion=castleDodgeIntent();
  const caption=evasion?'Dodge':controllerAction(focusLabel,moving,touchActor?.canStow,swordFocused()&&touchActor?.swordDrawn);
  if((aBtn.dataset.fight??'')!==(evasion?'dodge':''))aBtn.dataset.fight=evasion?'dodge':'';"""),
 ("  const actionName='A: '+(focusLabel||caption);","  const actionName='A: '+(evasion?caption:focusLabel||caption);"),
 ("  if(walker.drop||touchActor?.guardPlanted||rollingUntil>performance.now()||propPending)return;",
  """  if(walker.drop||touchActor?.guardPlanted||rollingUntil>performance.now()||propPending||castleDodge)return;
  const evasion=castleDodgeIntent();
  if(evasion){startCastleDodge(evasion);return;}"""),
 ("let next=conn.walk(walker,m.dx,m.dz);if(next.castleCross", "let next=m.dodge?duelWalk(conn.walk,walker,m.dx,m.dz):conn.walk(walker,m.dx,m.dz);if(next.castleCross"),
 ("if(next.reason&&m.dx&&m.dz){", "if(next.reason&&!m.dodge&&m.dx&&m.dz){"),
 (" function rollStep(now,dt){\n  if(!rollingUntil)", """ function rollStep(now,dt){
  if(castleDodge){
   if(!allowed()||walker.drop||now>=castleDodge.until){castleDodge=null;return null;}
   dirty=true;return {...dodgeMotion(castleDodge,now),dodge:true};
  }
  if(!rollingUntil)"""),
 (" if(!swordJump)return 0;\n const t=", " if(!swordJump)return dodgeLift(castleDodge,now);\n const t="),
 ("Hold R and use the stick to aim the shield.", "Lock with Z, then lean sideways or back and tap A to dodge. Hold R and use the stick to aim the shield."),
 ("['R · Shield','Hold R", "['Dodge','Lock with Z. Hold the stick left, right or back and tap A. Dodge as the weapon swings, then counter during recovery.'],\n   ['R · Shield','Hold R"),
])

edit('young/actor.js',[
 (" land:[oot+'normal_short_landing_free'],",""" land:[oot+'normal_short_landing_free'],
 dodgeLeft:[oot+'fighter_Lside_jump',oot+'fighter_Lside_jump_end'],
 dodgeRight:[oot+'fighter_Rside_jump',oot+'fighter_Rside_jump_end'],
 dodgeBack:[oot+'fighter_backturn_jump',oot+'fighter_backturn_jump_end'],"""),
 ("  if(drop||mode==='roll'||mode==='land'||mode.endsWith('Hurt'))return .065;",
  "  if(drop||mode==='roll'||mode==='land'||mode.endsWith('Hurt')||mode.startsWith('dodge'))return .065;"),
 ("['roll','land','jumpCut','spinCut','propLift','propThrow'].includes(liveMode)",
  "(liveMode.startsWith('dodge')||['roll','land','jumpCut','spinCut','propLift','propThrow'].includes(liveMode))"),
])
for rel in ['castle-knife-guard/knife-guard-actor.js','castle-soldier/actor.mjs']:
 extras=[]
 if 'soldier/' in rel:
  extras=[("  ready(variant){return actors.has(variant);},","  ready(variant){return actors.has(variant);},\n  blade(variant){return actors.get(variant)?.attackPath;},")]
 edit(rel,extras+[
  ("import * as T from 'three';","import * as T from 'three';\nimport {DUEL_CLIP,DUEL_PATH} from '../duel-rules.mjs';"),
  (" idle:['Idle',1], patrol:", " duel:[DUEL_CLIP,1], stance:['Combat_Stance',1], idle:['Idle',1], patrol:"),
  ("const KNIFE_BLEND={idle:", "const KNIFE_BLEND={duel:.10,stance:.16,idle:"),
  ("const id=spot.index??0, mode=Object.hasOwn(KNIFE_POSES,spot.motion)?spot.motion:'idle';",
   "const id=spot.index??0, mode=spot.duel&&!['hurt','parry','defeat'].includes(spot.motion)?'duel':Object.hasOwn(KNIFE_POSES,spot.motion)?spot.motion:'idle';"),
  ("else {\n    const gait=", "else if(clip===DUEL_CLIP&&mode==='duel'){s.clock[clip]=spot.duel.time;}\n   else {\n    const gait="),
  (" const motion=makeKnifeMotionDirector(rig.durations);",
   """ if(!rig.durations[DUEL_CLIP])throw Error('Castle guard attack clip missing');
 const attackPath=[];
 const bladeBase=new T.Vector3(),bladeTip=new T.Vector3(),hips=new T.Vector3();
 // Socket coordinates are the same as the equipped blade mesh. Sample the
 // pose once and keep combat independent of requestAnimationFrame's draw rate.
 const edge=(mystery)?[.056,.336]:[.085,.664];
 for(let n=0;n<=DUEL_PATH.steps;n++){
  const u=n/DUEL_PATH.steps,t=DUEL_PATH.start+(DUEL_PATH.end-DUEL_PATH.start)*u;
  rig.pose(0,false,[{name:DUEL_CLIP,time:t,weight:1}]);
  rig.hip.getWorldPosition(hips);
  bladeBase.set(0,edge[0],0).applyMatrix4(rig.sword.matrixWorld).sub(hips).multiplyScalar(rig.scale);
  bladeTip.set(0,edge[1],0).applyMatrix4(rig.sword.matrixWorld).sub(hips).multiplyScalar(rig.scale);
  attackPath.push([bladeBase.x,bladeBase.z,bladeTip.x,bladeTip.z]);
 }
 const motion=makeKnifeMotionDirector(rig.durations);""".replace("mystery", "true" if "knife-guard/" in rel else "variant==='knife-guard'")),
  ("  rig,bodyTriangles,triangles:total/3,","  rig,bodyTriangles,triangles:total/3,attackPath,"),
 ])
