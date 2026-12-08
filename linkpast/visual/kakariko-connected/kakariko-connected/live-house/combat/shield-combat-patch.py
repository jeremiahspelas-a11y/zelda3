#!/usr/bin/env python3
"""Wire original defense animations and real contacts into the existing hybrid client."""
import sys
from pathlib import Path

root=Path(sys.argv[1])
rules=Path(__file__).with_name('shield-rules.js').read_text()
html=root/'index.html'
actor=root/'young/actor.js'
soldier=root/'castle-soldier/engine.mjs'

def rep(s,a,b,count=1):
    if s.count(a)!=count:raise SystemExit(f"Expected {count} anchor(s), found {s.count(a)}: {a[:95]!r}")
    return s.replace(a,b)

start="    const hp=cb.damage?.(4,m);\n    if(Number.isFinite(hp)){"
finish="    const hp=cb.damage?.(4,m);\n    if(hp==='shield-blocked'){m.blockUntil=now+390;if(m.phase!=='chase')change(m,'alert',32);}\n    else if(Number.isFinite(hp)){"
def sword(s):
    s=rep(s,"&&!p.drop;\n   if(same&&(gap", "&&!p.drop;\n   if(same&&now>=(m.blockUntil??0)&&(gap")
    return rep(s,start,finish)
s=sword(html.read_text())
s=rep(s,'<link rel="stylesheet" href="./zelda-hybrid-hud.css">','<link rel="stylesheet" href="./zelda-hybrid-hud.css"><link rel="stylesheet" href="./shield-combat.css">')
s=rep(s,'// Every enemy group shares the same HUD and cooldown.\nconst conn=',
      rules+'\n// Every enemy group shares the same HUD and cooldown.\nconst conn=')
s=rep(s,'if(clock<readyAt||p.drop||!m.hp||m.stun||Math.abs(to.y-m.y)>=.43)continue;',
      'if(clock<readyAt||clock<(m.blockUntilTick??0)||p.drop||!m.hp||m.stun||Math.abs(to.y-m.y)>=.43)continue;')
s=rep(s,"    if(hp===null||hp===undefined)continue;\n    readyAt=clock+58",
      "    if(hp==='shield-blocked'){m.blockUntilTick=clock+24;verdict='blocked';m.contact=10;continue;}\n    if(hp===null||hp===undefined)continue;\n    readyAt=clock+58")
s=rep(s,' function knifeDamage(amount,m,now=performance.now()){',""" let shieldFx=null,shieldSparkBuffer=null,shieldFeedback=null,shieldSoundAt=-Infinity;
 const reduceShieldFlash=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
 function shieldImpact(now){
  // A second enemy may touch in the same frame; do not pile up one-shots.
  if(now-shieldSoundAt>=210&&touchActor?.block()!==false){
   shieldSoundAt=now;shieldFx=reduceShieldFlash?null:{at:now,origin:null};
   shieldFeedback={at:now,kind:'block'};
   dungeonCue('shield.block');dirty=true;
  }
 }
 function drawShieldImpact(gl,attr,restore,now){
  if(!shieldFx)return;
  const age=(now-shieldFx.at)/230;
  if(age<0||age>=1){shieldFx=null;return;}
  const at=shieldFx.origin??=touchActor?.shieldPoint;
  if(!at)return;
  const axis=basis(yaw,pitch),right=axis.right;
  const up=axis.up??[0,1,0],out=[];
  for(let i=0;i<7;i++){
   const az=i*Math.PI*2/7+.18,r=.035+age*(.14+(i%3)*.043),tail=.028*(1-age);
   const u=Math.cos(az),v=Math.sin(az),w=.012*(1-age)+.003;
   const pt=(U,V)=>[at.x+right[0]*U+up[0]*V,at.y+right[1]*U+up[1]*V,at.z+right[2]*U+up[2]*V];
   for(const p of [pt(u*r,v*r),pt(u*(r-tail)-v*w,v*(r-tail)+u*w),pt(u*(r-tail)+v*w,v*(r-tail)-u*w)])
    out.push(...p,1,.84-age*.34,.44-age*.20,0,...axis.back);
  }
  shieldSparkBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,shieldSparkBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
  linkHomeDrawBuffer(gl,attr,shieldSparkBuffer,out.length/10);restore();dirty=true;
 }
 function knifeDamage(amount,m,now=performance.now()){""")
s=rep(s,'  const hp=castleVitals.damage(now,amount);if(hp===null)return null;',
      """  const shield=shieldContact(walker,linkYaw,m,touchActor?.guardPhase);
  if(shield==='block'){shieldImpact(now);return SHIELD_BLOCKED;}
  const hp=castleVitals.damage(now,amount);if(hp===null)return null;
  if(shield==='flanked')shieldFeedback={at:now,kind:'side'};""")
s=rep(s,"  stopGuard();rollingUntil=0;keyboardGuardUntil=0;cancelSwordInput();","  cancelGuardInputs(false);rollingUntil=0;cancelSwordInput();")
s=rep(s,"msg(hp?'Link was hit':'Link is down · tap Retry fight');knifeHudSync();return hp;",
      "msg(hp?(shield==='flanked'?'Shield bypassed':'Link was hit'):'Link is down · tap Retry fight');knifeHudSync();return hp;")
s=rep(s,"if(hp!==null)dungeonCue('player.hurt');return hp;","if(Number.isFinite(hp))dungeonCue('player.hurt');return hp;")
s=rep(s,"if(trainingState&&a.blocks>trainingState.blocks){touchActor?.block();linkEvent('shield.block');}","if(trainingState&&a.blocks>trainingState.blocks)shieldImpact(now);")
s=rep(s,"guardPointer!==null||propPending)return false;","touchActor.guardPlanted||propPending)return false;")
s=rep(s,"guardPointer!==null||touchActor?.guardReady||dungeonCarrying()","touchActor?.guardPlanted||dungeonCarrying()")
before=""" let rollingUntil=0,rollStart=0,rollYaw=0,keyboardGuardUntil=0,guardPointer=null,looking=false,stash=null;
 function stopGuard(){if(guardPointer===null)return;guardPointer=null;if(touchActor)touchActor.guard(false);rBtn.setAttribute('aria-pressed','false');dirty=true;}"""
after=""" let rollingUntil=0,rollStart=0,rollYaw=0,keyboardGuardUntil=0,guardKey=false,guardPointer=null,looking=false,stash=null;
 function readyGuardInput(){
  return allowed()&&storyGearReady()&&!!touchActor&&!walker.drop&&!dungeonCarrying()&&!dungeonPendingPot&&!propPending&&!swordJump&&rollingUntil<=performance.now();
 }
 function turnGuardOn(){
  if(!readyGuardInput()||touchActor.guard(true)===false)return false;
  cancelSwordInput();training?.rules.cancelSwing();dirty=true;return true;
 }
 function releaseGuardIfIdle(){
  if(guardPointer===null&&!guardKey&&!keyboardGuardUntil){touchActor?.guard(false);dirty=true;}
 }
 function stopGuard(){
  guardPointer=null;releaseGuardIfIdle();
 }
 function cancelGuardInputs(clearFeedback=true){
  guardPointer=null;guardKey=false;keyboardGuardUntil=0;releaseGuardIfIdle();
  if(clearFeedback){shieldFx=null;shieldFeedback=null;}
 }"""
s=rep(s,before,after)
s=rep(s,"rollingUntil=0;keyboardGuardUntil=0;stopGuard();touchActor?.cancelAction();",
         "rollingUntil=0;cancelGuardInputs();touchActor?.cancelAction();")
s=rep(s,"  if(keyboardGuardUntil&&performance.now()>=keyboardGuardUntil){keyboardGuardUntil=0;if(guardPointer===null)touchActor?.guard(false);}",
      """  const at=performance.now();
  if(keyboardGuardUntil&&at>=keyboardGuardUntil){keyboardGuardUntil=0;releaseGuardIfIdle();}
  if((guardKey||guardPointer!==null||keyboardGuardUntil)&&(!allowed()||walker.drop))cancelGuardInputs();
  const phase=touchActor?.guardPhase??'off';
  if(rBtn.dataset.guard!==phase)rBtn.dataset.guard=phase;
  const braced=!!touchActor?.guardPlanted;
  if(rBtn.getAttribute('aria-pressed')!==String(braced))rBtn.setAttribute('aria-pressed',String(braced));
  for(const button of [aBtn,bBtn]){
    const v=String(braced);if(button.getAttribute('aria-disabled')!==v)button.setAttribute('aria-disabled',v);
  }
  if(shieldFeedback&&at-shieldFeedback.at>=790)shieldFeedback=null;
  const recent=shieldFeedback?.kind??'',showResult=!!recent&&!hide&&!looking;
  if(shieldStatus.hidden===showResult)shieldStatus.hidden=!showResult;
  if(shieldStatus.dataset.kind!==recent)shieldStatus.dataset.kind=recent;
  setLabel(shieldStatus,recent==='block'?'Blocked!':recent==='side'?'Shield bypassed':'');
  setLabel(rCaption,phase==='raise'?'Raising':phase==='lower'?'Lowering':phase==='impact'?'Blocked':phase==='guarding'?'Guarding':'Shield');""")
s=rep(s,"   const hint=cameraMode==='third'&&!homeOpening", "   const hint=!braced&&cameraMode==='third'&&!homeOpening")
beg=s.index(" const [rBtn]=padded('R'")
end=s.index(" const [cBtn,cCaption]",beg)
s=s[:beg]+""" const [rBtn,rCaption]=padded('R','R: Hold shield','oot-r','Shield',e=>{
  if(e.detail!==0||!turnGuardOn())return;
  // Screen-reader activation cannot hold a physical button.
  keyboardGuardUntil=performance.now()+680;
 });
 rBtn.setAttribute('aria-pressed','false');
 rBtn.addEventListener('pointerdown',e=>{
  if(e.button!==0||guardPointer!==null||!turnGuardOn())return;
  e.preventDefault();rBtn.setPointerCapture(e.pointerId);guardPointer=e.pointerId;
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])rBtn.addEventListener(event,e=>{if(e.pointerId===guardPointer)stopGuard();});
"""+s[end:]
s=rep(s,"  if(walker.drop||rollingUntil>performance.now()||propPending)return;","  if(walker.drop||touchActor?.guardPlanted||rollingUntil>performance.now()||propPending)return;")
s=rep(s,"  if(e.code==='KeyX'&&swordKey){","  if(e.code==='KeyC'&&guardKey){guardKey=false;releaseGuardIfIdle();}\n  if(e.code==='KeyX'&&swordKey){")
s=rep(s,"  const button={Space:aBtn,KeyC:rBtn}[e.code];","  if(e.code==='KeyC'){if(turnGuardOn()){e.preventDefault();guardKey=true;}return;}\n  const button=e.code==='Space'?aBtn:null;")
s=rep(s," playHint.setAttribute('aria-hidden','true');pad.append(statusLine,playHint);",""" const shieldStatus=document.createElement('output');shieldStatus.id='guard-feedback';shieldStatus.hidden=true;shieldStatus.setAttribute('role','status');
 playHint.setAttribute('aria-hidden','true');pad.append(statusLine,playHint,shieldStatus);""")
s=rep(s,"['R · Shield','Hold to stand your ground and guard from the front.'],",
      "['R · Shield','Face the attacker and hold R to brace. Gold means the shield caught the strike. Attacks from the side or behind can still get through.'],")
s=rep(s,'pauseKnife,drawKnifeGuardEncounter,renderPractice,','pauseKnife,drawKnifeGuardEncounter,drawShieldImpact,renderPractice,')
s=rep(s," import('./young/actor.js?motion=cellar-reaction2')"," import('./young/actor.js?motion=shield-contact1')")
a=s.index("  const info=ocarinaActor.draw")
end=s.index('\n',a)
s=s[:end]+"\n  conn.drawShieldImpact(gl,attr,bindMain,now);"+s[end:]

a=actor.read_text()
a=rep(a," const gearStats=mountStarterGear(T,parts,skinned[0].skeleton.bones);",""" const gearStats=mountStarterGear(T,parts,skinned[0].skeleton.bones);
 const shieldBone=parts.find(p=>p.gear==='shield-hand')?.bone,shieldFace=new T.Vector3();
 let shieldPoint=null;""")
a=rep(a," raise:[oot+'normal_defense'],guard:[oot+'normal_defense_wait'],\n lower:[oot+'normal_defense_end'],block:[oot+'normal_defense_hit'],",
""" raise:[oot+'normal_defense_free'],guard:[oot+'normal_defense_wait_free'],
 armedRaise:[oot+'fighter_defense_long'],armedGuard:[oot+'fighter_defense_long_wait'],
 lower:[oot+'normal_defense_end_free'],armedLower:[oot+'normal_defense_end'],
 block:[oot+'normal_defense_hit'],armedBlock:[oot+'fighter_defense_long_hit'],""")
a=rep(a," const grip=swordGrip(),weights=new Map();",""" const grip=swordGrip(),weights=new Map();
 const guardAction=(step)=>grip.drawn?'armed'+step[0].toUpperCase()+step.slice(1):step;
 const guardMode=(step)=>mode===step||mode==='armed'+step[0].toUpperCase()+step.slice(1);
 const guardChain=['raise','guard','block','lower','armedRaise','armedGuard','armedBlock','armedLower'];""")
a=rep(a,"  if(shot?.n===actions.propLift[0]", "  if(shot&&guardChain.includes(mode))return guardMode('block')?.035:.060;\n  if(!shot&&held)return .092;\n  if(shot?.n===actions.propLift[0]")
a=rep(a,"  get guardPlanted(){return held||['raise','block','lower'].includes(mode);},",
"""  get guardPlanted(){return held||guardChain.includes(mode);},
  get shieldPoint(){return shieldPoint;},
  get guardPhase(){return guardMode('block')?(held?'impact':'recover'):guardMode('raise')?'raise':guardMode('lower')?'lower':held?'guarding':'off';},""")
a=rep(a,"  get guardReady(){return held&&(!sequence||mode==='block');},","  get guardReady(){return held&&(!sequence||guardMode('block'));},")
a=rep(a,"   if(on&&(carrying||['draw','stow','roll','land','jumpCut','spinCut','propLift','propThrow'].includes(mode)))return false;\n   held=on;override='';if(on)charging=false;\n   begin(on?'raise':'lower');return true;",
"""   if(on&&(carrying||mode.endsWith('Hurt')||['draw','stow','roll','land','jumpCut','spinCut','propLift','propThrow'].includes(mode)))return false;
   held=on;override='';if(on)charging=false;
   // Let the recoil finish if R is released while a blow is landing.
   if(guardMode('block'))return true;
   begin(guardAction(on?'raise':'lower'));return true;""")
a=rep(a,"  block(){if(held&&!['draw','stow','roll'].includes(mode))begin('block');},",
        "  block(){if(!this.guardReady)return false;begin(guardAction('block'));return true;},")
a=rep(a,"(held?actions.guard[0]:charging?","(held?actions[guardAction('guard')][0]:charging?")
a=rep(a,"if(shotStarted&&mode==='raise')","if(shotStarted&&guardMode('raise'))")
a=rep(a,"if(shotStarted&&mode==='lower')","if(shotStarted&&guardMode('lower'))")
a=rep(a,"   const liveMode=mode;","   const liveMode=mode,liveBlock=guardMode('block');")
a=rep(a,"sequence=null;mode='';finishedStow=liveMode==='stow';",
        "sequence=null;mode='';finishedStow=liveMode==='stow';if(liveBlock&&!held)begin(guardAction('lower'));")
a=rep(a,"['raise','lower','guard','block'].some(k=>actions[k].includes(override)):\n    swordActive||held||shot?.n===actions.lower[0];",
        "guardChain.some(k=>actions[k].includes(override)):\n    swordActive||held||guardChain.includes(liveMode);")
a=rep(a,"   const shift=FLOOR-floor*S;","""   const shift=FLOOR-floor*S;
   if(shieldBone&&hasGear&&!storyPose&&shieldActive&&Number.isFinite(shift)){
    // Center of the existing shield socket, slightly outside its curved face.
    shieldFace.set(-.11,-.044,-.135).applyMatrix4(shieldBone.matrixWorld);
    const sx=(shieldFace.x-cx)*S,sz=(shieldFace.z-cz)*S;
    shieldPoint={x:x+sx*cy+sz*sy,y:y+shieldFace.y*S+shift,z:z+sz*cy-sx*sy};
   }else shieldPoint=null;""")
html.write_text(s)
actor.write_text(a)
soldier.write_text(sword(soldier.read_text()))
