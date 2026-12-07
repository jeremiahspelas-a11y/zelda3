"""Compose the playable 3D sword set from source Ocarina clips and LTTP charge timing."""
from pathlib import Path
here=Path(__file__).resolve().parent

def modify(s, pairs):
    for a,b in pairs:
        assert s.count(a)==1,(a[:112],s.count(a))
        s=s.replace(a,b,1)
    return s

def actor(s):
    if 'const SWORD_CATALOG=' in s:return s
    return modify(s,[
        ("const oot='gPlayerAnim_link_';", (here/'sword-catalog.js').read_text()+"\nconst oot='gPlayerAnim_link_';"),
        ("const actions={", """const sourceSword=Object.fromEntries(Object.entries(SWORD_CATALOG).map(([key,row])=>[
 key,row.slice(0,key==='jumpCut'?3:2).map(x=>oot+x)
]));
const chargeClips={idle:oot+'fighter_power_kiru_wait',walk:oot+'fighter_power_kiru_walk',side:oot+'fighter_power_kiru_side_walk'};
const actions={
 ...sourceSword,
 powerRaise:[oot+'fighter_power_kiru_start'],
 powerLower:[oot+'fighter_power_kiru_wait_end'],"""),
        ("...Object.values(ready),...Object.values(actions).flat()", "...Object.values(ready),...Object.values(chargeClips),...Object.values(actions).flat()"),
        ("let carrying=false,holdPoint=null;", "let carrying=false,holdPoint=null,charging=false;"),
        ("const mark=key==='draw'?", """const row=SWORD_CATALOG[key];
   const activeHit=row?(key==='jumpCut'?i===1:i===0):false;
   const at=key==='jumpCut'?Math.min(.06,duration*.6):row?Math.min(duration-.006,Math.max(.022,(row[2]+row[3])*.02)):.132;
   const mark=activeHit?{at,event:'sword.contact'}:key==='draw'?"""),
        ("  get holdPoint(){return holdPoint;},", """  get holdPoint(){return holdPoint;},
  get swordBusy(){return !!(SWORD_CATALOG[mode]||mode==='swing'||mode==='powerRaise'||mode==='powerLower'||charging);},
  get swordCanLink(){
   const a=sequence?.entries[0];
   return !!(SWORD_CATALOG[mode]&&mode!=='spinCut'&&mode!=='jumpCut'&&a&&!a.mark&&a.time>=.10);
  },
  chargeSword(){
   if(held||sequence||carrying||charging||!grip.drawn)return false;
   charging=true;override='';begin('powerRaise');return true;
  },
  finishCharge(commit){
   if(!charging)return false;charging=false;
   if(held||carrying||!grip.drawn)return false;
   return begin(commit?'spinCut':'powerLower');
  },"""),
        ("setCarrying(on){carrying=!!on;}", "setCarrying(on){carrying=!!on;if(on)charging=false;}"),
        ("grip.drawn&&!held&&!sequence&&!override", "grip.drawn&&!held&&!sequence&&!override&&!charging"),
        ("preview(n){held=false;sequence=null;", "preview(n){held=false;charging=false;sequence=null;"),
        ("if(on&&carrying||on===held)return;held=on;override='';", "if(on&&carrying||on===held)return;held=on;override='';if(on)charging=false;"),
        ("land(){sequence=null;", "land(){charging=false;sequence=null;"),
        ("cancelAction(){held=false;", "cancelAction(){held=false;charging=false;"),
        ("if(held||sequence||!actions[key]", "if(held||sequence&&!(SWORD_CATALOG[key]&&key!=='spinCut'&&key!=='jumpCut'&&this.swordCanLink)||charging||!actions[key]||SWORD_CATALOG[key]&&!grip.drawn"),
        ("if(drop){sequence=null;mode='';}", "if(drop){charging=false;sequence=null;mode='';}"),
        ("moving,running,drop,onEvent})", "moving,running,drop,onEvent,chargeSide=false})"),
        ("(held?actions.guard[0]:locomotion[moving?(running?'run':'walk'):'idle'])",
         "(held?actions.guard[0]:charging?chargeClips[moving?(chargeSide?'side':'walk'):'idle']:locomotion[moving?(running?'run':'walk'):'idle'])"),
        ("if(shotStarted&&mode==='swing'&&shot.n===actions.swing[0])onEvent?.('sword.swish');",
         """if(shotStarted&&((mode==='swing'&&shot.n===actions.swing[0])||
    (SWORD_CATALOG[mode]&&shot.n===actions[mode][0])))onEvent?.('sword.swish');"""),
        ("grip.transfer(event);onEvent?.(event);", "grip.transfer(event);onEvent?.(event,event==='sword.contact'?swordHitSpec(mode):null);"),
        ("override?actions.swing.includes(override)||Object.values(ready).includes(override)", "override?actions.swing.includes(override)||Object.values(sourceSword).some(list=>list.includes(override))||Object.values(ready).includes(override)"),
        ("phase:drop?'fall':mode||'locomotion'", "phase:drop?'fall':mode||(charging?'charge':'locomotion')"),
    ])

def apply(s):
    if 'function swordStickIntent()' in s:return s
    return modify(s,[
        (' let rollingUntil=0,rollStart=0,',(here/'sword-catalog.js').read_text()+'\n'+(here/'sword-input.js').read_text()+'\n let rollingUntil=0,rollStart=0,'),
        ("help.textContent='Move with the stick, drag to look. B draws, then swings. With the sword out, stop and tap A to put it away. Doors and trails take priority; A still rolls while moving. Hold R to guard. Practice against a training dummy. Z centers the camera and C↑ looks around; enemy lock-on and item slots are not in this build.';",
         "help.textContent='B draws, then cuts. Use the stick with B for directional swings, or tap B again for a follow-up. Hold Z for sword stance: forward + B thrusts; Z + A jump-slashes. Hold B until Spin appears, then release. A still uses doors, lifts, and rolls; hold R to guard. Try the sparring yard below.';"),
        ('  cancelProp();\n  rollingUntil=', '  cancelProp();cancelSwordInput();\n  rollingUntil='),
        ("setLabel(bCaption,propHeld?'Throw':touchActor?.swordDrawn?'Swing':'Draw');", "setLabel(bCaption,propHeld?'Throw':swordChargeAt!==null?swordChargeFrom?'Charge':'Spin':touchActor?.swordDrawn?'Swing':'Draw');"),
        ("focusLabel?'Use':moving?'Roll'", "focusLabel?'Use':swordFocused()&&touchActor?.swordDrawn?'Jump cut':moving?'Roll'"),
        (" const [rBtn]=padded", """ zBtn.addEventListener('pointerdown',e=>{
  if(e.button!==0||!allowed()||swordFocusPointer!==null)return;
  e.preventDefault();zBtn.setPointerCapture(e.pointerId);zBtn.onclick(e);swordFocusPointer=e.pointerId;
  if(trainingVisible()){const t=training.target;linkYaw=Math.atan2(t.x-walker.x,t.z-walker.z);yaw=linkYaw-Math.PI;updateGroundCamera();}
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])zBtn.addEventListener(type,e=>{
  if(e.pointerId===swordFocusPointer){swordFocusPointer=null;dirty=true;}
 });
 const [rBtn]=padded"""),
        ("""  if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now()||guardPointer!==null||propPending)return;
  if(propHeld){interactProp();return;}
  const drawn=touchActor.swordDrawn;if(touchActor.action('swing')){dirty=true;msg(drawn?'Sword swing':'Drawing sword');}""",
         """  if(!event?.detail)swordTap();
""".replace('event?.detail','e?.detail')),
        ("const [bBtn,bCaption]=padded('B','B: Swing sword','oot-b','Swing',()=>{",
         "const [bBtn,bCaption]=padded('B','B: Swing sword','oot-b','Swing',e=>{"),
        ("  if(walker.drop||rollingUntil>performance.now())return;",
         "  if(walker.drop||rollingUntil>performance.now())return;\n  if(swordJumpAttack())return;"),
        (" function linkEvent(event){\n  propCue(event);\n  if(event==='sword.contact'&&trainingVisible())training.rules.queue(performance.now(),0);",
         " function linkEvent(event,profile=null){\n  propCue(event,profile);\n  if(event==='sword.contact'&&trainingVisible())training.rules.queue(performance.now(),0,profile);"),
        (" function rollStep(now,dt){\n  if(!rollingUntil)return null;",
         " function rollStep(now,dt){\n  if(!rollingUntil)return swordLunge(now,dt);"),
        (" for(const button of [aBtn,bBtn]){", """ bBtn.addEventListener('pointerdown',e=>{
  if(e.button!==0||swordPointer!==null||!allowed())return;
  e.preventDefault();bBtn.setPointerCapture(e.pointerId);swordPointer=e.pointerId;swordDown();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])bBtn.addEventListener(type,e=>{
  if(e.pointerId!==swordPointer)return;swordPointer=null;swordRelease(type==='pointerup');
 });
 window.addEventListener('keyup',e=>{
  if(e.code==='KeyX'&&swordKey){swordKey=false;swordRelease(true);}
  if(e.code==='KeyZ'&&swordFocusKey){swordFocusKey=false;dirty=true;}
 });
 window.addEventListener('blur',cancelSwordInput);
 for(const button of [aBtn]){"""),
        ("  const button={Space:aBtn,KeyX:bBtn,KeyC:rBtn,KeyZ:zBtn}[e.code];",
         """  if(e.code==='KeyX'){e.preventDefault();swordKey=true;swordDown();return;}
  if(e.code==='KeyZ'){
   e.preventDefault();zBtn.click();swordFocusKey=true;
   if(trainingVisible()){const t=training.target;linkYaw=Math.atan2(t.x-walker.x,t.z-walker.z);yaw=linkYaw-Math.PI;updateGroundCamera();}
   return;
  }
  const button={Space:aBtn,KeyC:rBtn}[e.code];"""),
        ("const m=rolling||houseAssist||cameraMotion(x,z,yaw,dt,speed);",
         "const m=rolling||houseAssist||cameraMotion(x,z,yaw,dt,conn.swordHeadingHeld()?Math.min(speed,1.65):speed);"),
        ("conn.tickPractice(now);if(conn.tickAir(dt))return;",
         "conn.swordUpdate(now);conn.tickPractice(now);if(conn.tickAir(dt))return;"),
        ("  if(linkMoving){\n    const angle=Math.atan2(dx,dz);",
         "  if(linkMoving&&!conn.swordHeadingHeld()){\n    const angle=Math.atan2(dx,dz);"),
        ("x:walker.x,y:visualHeight(walker),z:walker.z,yaw:linkYaw,moving:linkMoving,running:",
         "x:walker.x,y:visualHeight(walker)+conn.swordLift(now),z:walker.z,yaw:linkYaw,moving:linkMoving,running:"),
        ("drop:!!walker.drop,onEvent:conn.linkEvent", "drop:!!walker.drop,chargeSide:Math.abs(joy.x)>Math.abs(joy.z),onEvent:conn.linkEvent"),
        ("tickPractice,renderPractice,renderProps,linkEvent,lookOnly:", "tickPractice,renderPractice,renderProps,linkEvent,swordUpdate,swordHeadingHeld,swordLift,lookOnly:"),
        (" let hits=0,blocks=0,hearts=3,due=0,", " let hitProfile=null;\n let hits=0,blocks=0,hearts=3,due=0,"),
        ("queue(now,delay=132){if(due||done())return false;due=now+delay;return true;}",
         "queue(now,delay=132,profile=null){if(due||done())return false;due=now+delay;hitProfile=profile;return true;}"),
        ("if(facing(p,yaw,1.33,.56)){", "if(hitProfile?swordArcHits(p,yaw,target,hitProfile):facing(p,yaw,1.33,.56)){"),
        ("Math.hypot(x-walker.x,z-walker.z)>1.48", "Math.hypot(x-walker.x,z-walker.z)>1.80"),
        (" function eraseProp(o){", " function eraseProp(o,queuedOwners=null){"),
        ("   invalidatePropOwner(o.screen);", "   if(queuedOwners)queuedOwners.add(o.screen);else invalidatePropOwner(o.screen);"),
        (""" function propCue(event){
  const now=performance.now();
  if(event==='sword.contact'&&!propHeld&&!propPending){
   const o=nearbyProp('cut');if(!o)return;
   if(specialRomReveal(o)||!eraseProp(o))return;spawnOriginalDrop(o,now);propPieces={...o,start:now,until:now+420};dirty=true;msg('Bush cut');refresh();
  }""", """ function propCue(event,profile=null){
  const now=performance.now();
  if(event==='sword.contact'&&!propHeld&&!propPending&&propOutdoors()){
   initProps();
   const models=propInVillage()?[...nativeProps,...propSample]:propWide();
   const cut=profile?models.filter(o=>o.kind==='bush'&&!o.gone&&!removed.has(o.i)&&swordArcHits(walker,linkYaw,o,profile))
      .sort((a,b)=>Math.hypot(a.x-walker.x,a.z-walker.z)-Math.hypot(b.x-walker.x,b.z-walker.z))
      .slice(0,profile.radial?6:3):[nearbyProp('cut')].filter(Boolean);
   const owners=new Set();let n=0;
   for(const o of cut){
    if(specialRomReveal(o)||!eraseProp(o,owners))continue;
    spawnOriginalDrop(o,now);propPieces={...o,start:now,until:now+420};n++;
   }
   for(const id of owners)invalidatePropOwner(id);
   if(n){dirty=true;msg(n===1?'Bush cut':n+' bushes cut');refresh();}
  }"""),
    ])
