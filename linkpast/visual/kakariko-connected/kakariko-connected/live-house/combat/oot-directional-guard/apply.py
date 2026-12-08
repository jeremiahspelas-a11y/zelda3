"""Apply on the shield-contact checkpoint, retaining the existing World runtime."""
import sys
from pathlib import Path
base=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
patch=Path(__file__).parent
def subst(pairs,key,value,expected=1):
 pairs.append((key,value,expected))
def edit(path,pairs):
 file=base/path
 text=file.read_text()
 for old,new,wanted in pairs:
  if not old or text.count(old)!=wanted:
   raise ValueError(f'{path}: expected {wanted} for {old[:130]!r}, found {text.count(old)}')
  text=text.replace(old,new)
 file.write_text(text)
def op(old,new,n=1):return old,new,n

controls=(patch/'guard-input.js').read_text().rstrip()
edit('index.html',[
 op("for(;carry>=STEP;carry-=STEP)frame(now,p,cb);","for(;carry+1e-8>=STEP;carry-=STEP)frame(now,p,cb);"),
 op("const SHIELD_BLOCKED='shield-blocked';",controls+"\n\nconst SHIELD_BLOCKED='shield-blocked';"),
 op("if(conn.knifeUpdate(now))return;conn.swordUpdate(now);conn.tickPractice(now);if(touchActor?.guardPlanted&&cameraMode==='third'){nativeHouse.stopAssist();conn.stopTrail();linkMoving=false;linkMotionTime=0;return;}const has=", "const has="),
 op("const rolling=conn.rollStep(now,dt);if(x||z||rolling)", """const guard=conn.guardDrive(x,z,dt);
if(guard!==null){nativeHouse.stopAssist();conn.stopTrail();dirty=true;}
if(conn.knifeUpdate(now))return;conn.swordUpdate(now);conn.tickPractice(now);
const rolling=guard===null?conn.rollStep(now,dt):null;if(x||z||rolling)"""),
 op("const houseAssist=cameraMode==='third'?", "const houseAssist=guard===null&&cameraMode==='third'?"),
 op("if(!x&&!z&&!houseAssist&&!rolling&&!(up&&cameraMode==='fly'))", "if(guard===0||!x&&!z&&!houseAssist&&!rolling&&!(up&&cameraMode==='fly'))"),
 op("(conn.swordHeadingHeld()?Math.min(speed,1.65):speed)*(touchActor?.actionPace??1)", "guard??(conn.swordHeadingHeld()?Math.min(speed,1.65):speed)*(touchActor?.actionPace??1)"),
 op("cameraMotion(x,z,yaw,dt,guard??", "cameraMotion(guard!==null?x/(Math.hypot(x,z)||1):x,guard!==null?z/(Math.hypot(x,z)||1):z,yaw,dt,guard??"),
 op("shieldContact(walker,linkYaw,m,touchActor?.guardPhase)", "shieldContact(walker,linkYaw+guardAim.yaw,m,touchActor?.guardPhase)"),
 op("let rollingUntil=0,rollStart=0","""let guardAim={yaw:0,pitch:0,locked:false};
 function guardDrive(x,z,dt){
  const braced=cameraMode==='third'&&!!touchActor?.guardPlanted;
  const phase=braced?touchActor.guardPhase:'off';
  guardAim=guardControls(guardAim,{x,z,cameraYaw:yaw,bodyYaw:linkYaw,
    locked:braced&&swordFocused(),phase,dt});
  return braced?guardAim.pace:null;
 }

 let rollingUntil=0,rollStart=0"""),
 op(" function cancelGuardInputs(clearFeedback=true){\n  guardPointer=", " function cancelGuardInputs(clearFeedback=true){\n  guardAim={yaw:0,pitch:0,locked:false};guardPointer="),
 op("Hold R to guard. Tap Z to lock or unlock; double-tap to switch targets.", "Hold R and use the stick to aim the shield. Lock with Z, then hold R and use the stick to strafe. Double-tap Z to switch targets."),
 op("Face the attacker and hold R to brace. Gold means the shield caught the strike. Attacks from the side or behind can still get through.", "Hold R and move the stick to angle the shield without walking. Tap Z to lock on, then hold R and use the stick to circle or back up. You only block in the direction the shield faces."),
 op("phase==='guarding'?'Guarding':'Shield'", "phase==='guarding'?(swordFocused()?'Strafe':'Aim'):'Shield'"),
 op("padded('R','R: Hold shield'", "padded('R','R: Hold shield; use the stick to aim, or strafe with Z lock'"),
 op("tickPractice,knifeUpdate,pauseKnife", "tickPractice,guardDrive,guardPose:()=>guardAim,knifeUpdate,pauseKnife"),
 op("motion=shield-contact1","motion=oot-guard2"),
 op("motion=1')\n   .then(m=>m.importPalaceGuard","motion=oot-guard2')\n   .then(m=>m.importPalaceGuard"),
 op("actor.mjs?pack=1')\n   .then(m=>m.importCastleSoldier","actor.mjs?pack=oot-guard2')\n   .then(m=>m.importCastleSoldier"),
 op("chargeSide:Math.abs(joy.x)>Math.abs(joy.z),onEvent:conn.linkEvent", "chargeSide:Math.abs(joy.x)>Math.abs(joy.z),guardAim:conn.guardPose(),onEvent:conn.linkEvent"),
])
edit('young/actor.js',[
 op("armedRaise:[oot+'fighter_defense_long'],armedGuard:[oot+'fighter_defense_long_wait'],",
    "armedRaise:[oot+'normal_defense'],armedGuard:[oot+'normal_defense_wait'],"),
 op("raise:[oot+'normal_defense_free'],guard:[oot+'normal_defense_wait_free'],", "raise:[oot+'normal_defense_free'],guard:[oot+'normal_defense_wait'],"),
 op("armedBlock:[oot+'fighter_defense_long_hit']", "armedBlock:[oot+'normal_defense_hit']"),
 op(" const origin=skinned[0].skeleton.bones.find", """ const targetGuard=oot+'anchor_waitR_defense_wait';
 const aimBone=skinned[0].skeleton.bones.find(b=>b.name.endsWith('UpperControlLimb'));
 if(!aimBone||!names.has(targetGuard))throw Error('Original shield aim rig incomplete');
 const aimParentQ=new T.Quaternion(),aimBaseQ=new T.Quaternion(),aimQ=new T.Quaternion(),aimEuler=new T.Euler(0,0,0,'YXZ');
 let aimRestored=true;
 const origin=skinned[0].skeleton.bones.find"""),
 op("shieldFace=new T.Vector3();","shieldFace=new T.Vector3(), shieldNormal=new T.Vector3();"),
 op(" let shieldPoint=null;", " let shieldPoint=null,shieldFacing=null;"),
 op("  get shieldPoint(){return shieldPoint;},", "  get shieldPoint(){return shieldPoint;},\n  get shieldFacing(){return shieldFacing;},"),
 op("chargeSide=false,storyPose=null,hasGear=true", "chargeSide=false,guardAim=null,storyPose=null,hasGear=true"),
 op("held?actions[guardAction('guard')][0]:charging?", "held?(guardAim?.locked?targetGuard:actions[guardAction('guard')][0]):charging?"),
 op("if(!shot&&held)return .092;", "if(!shot&&held)return .082;"),
 op("   swordGait.restore();", """   swordGait.restore();
   if(!aimRestored){aimBone.quaternion.copy(aimBaseQ);aimRestored=true;}"""),
 op("""   swordGait.update({x,z,yaw,dt:elapsed,moving,active:!override&&!!shot&&mobileCuts.has(liveMode),
    disabled:!!override||drop||carrying||held||['roll','land','jumpCut','spinCut','propLift','propThrow'].includes(liveMode)});
   root.updateMatrixWorld(true);""","""   const guardWalk=!!guardAim?.locked&&held&&!shot;
   swordGait.update({x,z,yaw,dt:elapsed,moving,active:!override&&(guardWalk||!!shot&&mobileCuts.has(liveMode)),
    disabled:!!override||drop||carrying||held&&!guardWalk||['roll','land','jumpCut','spinCut','propLift','propThrow'].includes(liveMode)});
   if(!override&&!storyPose&&!drop&&guardAim&&(held||guardChain.includes(liveMode))&&Math.hypot(guardAim.yaw,guardAim.pitch)>.001){
    // Rotate the chest and its real arm/gear chain. Legs and root stay untouched.
    aimBone.parent.getWorldQuaternion(aimParentQ);
    aimBaseQ.copy(aimBone.quaternion);
    aimEuler.set(guardAim.pitch,guardAim.yaw,0,'YXZ');
    aimQ.setFromEuler(aimEuler).multiply(aimParentQ);
    aimBone.quaternion.copy(aimParentQ.invert()).multiply(aimQ).multiply(aimBaseQ);
    aimRestored=false;
   }
   root.updateMatrixWorld(true);"""),
 op("""   }else shieldPoint=null;""","""    shieldNormal.set(0,0,-1).transformDirection(shieldBone.matrixWorld);
    shieldFacing={x:shieldNormal.x*cy+shieldNormal.z*sy,y:shieldNormal.y,z:shieldNormal.z*cy-shieldNormal.x*sy};
   }else{shieldPoint=null;shieldFacing=null;}"""),
])
edit('castle-soldier/engine.mjs',[
 op('for(;carry>=STEP;carry-=STEP)frame(now,p,cb);','for(;carry+1e-8>=STEP;carry-=STEP)frame(now,p,cb);'),
])
# Match gait playback to traveled world distance, not a constant every-render clip rate.
for asset in ['castle-knife-guard/knife-guard-actor.js','castle-soldier/actor.mjs']:
 edit(asset,[
  op("export function makeKnifeMotionDirector(){","export function makeKnifeMotionDirector(durations={}){"),
  op("""   s={key,mode,last:now,at:now,clock:{[key]:0},from:null,mix:{[key]:1}};""","""   s={key,mode,last:now,at:now,clock:{[key]:0},from:null,mix:{[key]:1},x:spot.x,z:spot.z};"""),
  op("""  const dt=Math.min(.1,Math.max(0,now-s.last));s.last=now;""","""  const dt=Math.min(.1,Math.max(0,now-s.last));
  const moved=dt&&Math.hypot(spot.x-s.x,spot.z-s.z);
  const traveled=moved>=0&&moved<=.48?moved:0;
  if(dt){s.last=now;s.x=spot.x;s.z=spot.z;}"""),
  op("""   else s.clock[clip]=(s.clock[clip]??0)+dt*(clip===key?speed:1);""","""   else {
    const gait=clip==='Walking'?1.34:clip==='Running'?1.92:0;
    // The original AI still owns world speed; the rig takes one stride per
    // distance traveled and stops stepping when floor collision stops it.
    const step=gait&&durations[clip]?traveled/gait*durations[clip]:dt*(clip===key?speed:1);
    s.clock[clip]=(s.clock[clip]??0)+step;
   }"""),
  op("clips:asset.animations.length};","clips:asset.animations.length,durations:Object.fromEntries(asset.animations.map(a=>[a.name,a.duration]))};"),
  op("const motion=makeKnifeMotionDirector();","const motion=makeKnifeMotionDirector(rig.durations);"),
 ])
