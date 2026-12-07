"""Polish the existing Link rig, combat inputs and prop follow-through."""
from pathlib import Path
from combat.sword_variation_patch import modify
HERE=Path(__file__).resolve().parent

def actor(s):
    if 'function actionFade(' in s:return s
    return modify(s,[
      (" function updateBlend(dt){",""" function actionFade(shot,drop){
  if(drop||mode==='roll'||mode==='land')return .065;
  if(shot?.n===actions.propLift[0]||shot?.n===actions.propThrow[0])return .105;
  if(shot&&SWORD_CATALOG[mode])return shot.recovery?.105:Math.min(.085,Math.max(.040,shot.duration*.33));
  return shot?Math.min(.115,Math.max(.045,shot.duration*.5)):.19;
 }
 function updateBlend(dt){"""),
      ("return {n,time:0,duration,reverse,speed,mark,id:sequenceId++};",
       "return {n,time:0,duration,reverse,speed,mark,recovery:i>0&&!activeHit,id:sequenceId++};"),
      ("  get swordBusy(){return !!(SWORD_CATALOG[mode]", "  get drawingSword(){return mode==='draw';},\n  get swordBusy(){return !!(mode==='draw'||SWORD_CATALOG[mode]"),
      ("  get swordCanLink(){", """  get actionPace(){
   if(mode==='propLift'||mode==='propThrow')return 0;
   const a=sequence?.entries[0];
   if(!a||!SWORD_CATALOG[mode]||mode==='jumpCut')return 1;
   // Keep the base planted through the blade's contact; ease out through
   // the authored recovery instead of sliding at normal walk speed.
   const u=a.recovery?Math.min(1,a.time/.18):0;
   return u*u*(3-2*u);
  },
  get swordCanLink(){"""),
      ("mode!=='spinCut'&&mode!=='jumpCut'&&a&&!a.mark&&a.time>=.10",
       "mode!=='spinCut'&&mode!=='jumpCut'&&a&&(a.recovery||a.markFired&&a.time>=.12)"),
      ("drop||mode==='roll'||mode==='land'?.065:shot?Math.min(.10,Math.max(.045,shot.duration*.5)):.17",
       "actionFade(shot,drop)"),
      ("""   if(shot&&advanceShot(shot,dt,event=>{grip.transfer(event);onEvent?.(event,event==='sword.contact'?swordHitSpec(mode):null);})){
    sequence.entries.shift();if(!sequence.entries.length){sequence=null;mode='';}
   }""", """   const liveMode=mode;
   let marker=null,finishedStow=false;
   if(shot&&advanceShot(shot,dt,event=>{
    // Sample the throw's actual source pose at the crossing, not the last
    // rendered frame. Carry remains attached until this marker is delivered.
    const remainder=Math.min(dt,Math.max(0,shot.time-shot.mark.at));
    marker={event,remainder,dt:dt-remainder};grip.transfer(event);
   })){
    sequence.entries.shift();if(!sequence.entries.length){sequence=null;mode='';finishedStow=liveMode==='stow';}
   }"""),
      ("   mix.update(dt);root.updateMatrixWorld(true);","   mix.update(marker?.event==='prop.throw'?marker.dt:dt);root.updateMatrixWorld(true);"),
      ("   if(carrying){\n    hands[0].getWorldPosition(holdL);", "   if(carrying||marker?.event==='prop.lift'){\n    hands[0].getWorldPosition(holdL);"),
      ("   }else holdPoint=null;for(let k=1;k<data.length;k+=12)data[k]+=shift;",
       """   }else holdPoint=null;
   if(marker){
    if(marker.event==='prop.throw'&&marker.remainder){mix.update(marker.remainder);root.updateMatrixWorld(true);}
    onEvent?.(marker.event,marker.event==='prop.throw'?holdPoint:
     marker.event==='sword.contact'?swordHitSpec(liveMode):null);
   }
   if(finishedStow)onEvent?.('sword.stow.complete');
   for(let k=1;k<data.length;k+=12)data[k]+=shift;"""),
    ])

def apply(s):
    if 'function enqueueSwordIntent(' in s:return s
    return modify(s,[
      ("import('./young/actor.js')","import('./young/actor.js?motion=1')"),
      ('let swordPointer=null,',(HERE/'action-motion.js').read_text()+'\nlet swordPointer=null,'),
      ("  if(touchActor.action('draw')){dirty=true;msg('Drawing sword');}\n  return false;",
       "  if(touchActor.drawingSword){enqueueSwordIntent(swordQueued,swordStickIntent(),now);return true;}\n  if(touchActor.action('draw')){dirty=true;msg('Drawing sword');}\n  return false;"),
      ("swordChargeFrom=0,swordQueued=null","swordChargeFrom=0,swordQueued=[]"),
      (""" const next=swordChain(swordStickIntent(),swordLast,now-swordLastAt);
 if(touchActor.action(next)){swordLast=next;swordLastAt=now;msg(swordHitSpec(next).label);dirty=true;}
 else if(touchActor.swordBusy&&!swordJump)swordQueued={key:next,until:now+480};
 return true;
}""", """ const intent=swordStickIntent();
 if(swordQueued.length||!startChainedSword(intent,now)){
  if(touchActor.swordBusy&&!swordJump)enqueueSwordIntent(swordQueued,intent,now);
 }
 return true;
}
function startChainedSword(intent,now){
 const next=swordChain(intent,swordLast,now-swordLastAt);
 if(!touchActor?.action(next))return false;
 swordLast=next;swordLastAt=now;msg(swordHitSpec(next).label);dirty=true;return true;
}"""),
      (" swordQueued=null;swordJump=null;swordLast=", " swordQueued.length=0;swordJump=null;swordLast="),
      ("swordRelease(false);swordQueued=null;swordJump=null;return;","swordRelease(false);swordQueued.length=0;swordJump=null;return;"),
      (""" if(swordQueued){
  const q=swordQueued;
  if(q.until<now)swordQueued=null;
  else if((!touchActor?.swordBusy||touchActor.swordCanLink)&&touchActor?.action(q.key)){
   swordQueued=null;swordLast=q.key;swordLastAt=now;dirty=true;msg(swordHitSpec(q.key).label);
  }
 }""", """ consumeSwordIntent(swordQueued,now,!touchActor?.swordBusy||touchActor.swordCanLink,
  intent=>startChainedSword(intent,now));"""),
      ("&&!touchActor?.swordBusy&&touchActor?.chargeSword()", "&&!swordQueued.length&&!touchActor?.swordBusy&&touchActor?.chargeSword()"),
      ("conn.swordHeadingHeld()?Math.min(speed,1.65):speed", "(conn.swordHeadingHeld()?Math.min(speed,1.65):speed)*(touchActor?.actionPace??1)"),
      ("propFlight=null,propPieces=null,propBuffer=null","propFlight=null,propPieces=[],propBuffer=null"),
      ("propHeld=propPending=propFlight=propPieces=null;", "propHeld=propPending=propFlight=null;propPieces.length=0;"),
      ("propPending=propFlight=propPieces=null;", "propPending=propFlight=null;propPieces.length=0;"),
      ("if(touchActor.swordDrawn){if(touchActor.action('stow'))msg('Sword away first · tap A again');return true;}",
       """if(touchActor.swordDrawn){
   if(touchActor.action('stow')){propPending={mode:'stowLift',o};dirty=true;msg('Stowing sword to lift');}
   return true;
  }"""),
      ("  if(event==='prop.lift'&&propPending?.mode==='lift'){", """  if(event==='sword.stow.complete'&&propPending?.mode==='stowLift'){
   const {o}=propPending;propPending=null;
   if(propOutdoors()&&propFacing(walker,linkYaw,o)&&touchActor?.action('propLift'))propPending={mode:'lift',o};
  }
  if(event==='prop.lift'&&propPending?.mode==='lift'){"""),
      ("spawnOriginalDrop(o,now);propPieces={...o,start:now,until:now+420};n++;",
       "spawnOriginalDrop(o,now);addPropBreak(o,linkYaw,now,470);n++;"),
      ("   const o=propHeld,p=touchActor?.holdPoint;", "   const o=propHeld,p=profile??touchActor?.holdPoint;"),
      ("""   const step=walkWide(walker,Math.sin(linkYaw)*2.6,Math.cos(linkYaw)*2.6);
   const landing=step.drop?walker:step;
   propFlight={o,from:p??{x:walker.x,y:walker.y+1.3,z:walker.z},to:landing,start:now,until:now+490};""",
       """   const reach=o.kind==='boulder'?1.95:o.kind==='stone'?2.24:2.74;
   const from=p??{x:walker.x,y:walker.y+1.02,z:walker.z};
   // Sweep the existing blockers; a release against a wall must not jump
   // back through Link or tunnel ahead of the collision mesh.
   const pass=walkWide(walker,Math.sin(linkYaw)*reach,Math.cos(linkYaw)*reach);
   const grounded=pass.drop?(wideLight?.isWide(pass.x,pass.z)?wideLight.height(pass.x,pass.z):
     areaAt(pass.x,pass.z)?areaHeight(areaAt(pass.x,pass.z),pass.x,pass.z):walkWorld.height(pass.x,pass.z)):pass.y;
   const to={x:pass.x,y:Number.isFinite(grounded)?grounded:walker.y,z:pass.z};
   const dist=Math.hypot(to.x-from.x,to.z-from.z),duration=220+Math.min(310,dist*118);
   propFlight={o,from,to,yaw:linkYaw,start:now,until:now+duration,arc:Math.min(.43,dist*.14)};"""),
      (" function cancelProp(){", """ function addPropBreak(o,yaw,now,duration){
  propPieces.push({...o,yaw,start:now,until:now+duration});
  if(propPieces.length>18)propPieces.shift();
 }
 function cancelProp(){"""),
      ("return propPending?.mode==='lift'||propPending?.mode==='throw'||", "return !!propPending||"),
      ("!propFlight&&!propPieces", "!propFlight&&!propPieces.length"),
      ("""   const {o,from,to,start,until}=propFlight,t=Math.min(1,(now-start)/(until-start));
   emit(o,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t+2*t*(1-t),from.z+(to.z-from.z)*t,.93);
   if(t===1){propPieces={...o,x:to.x,y:to.y,z:to.z,v:null,start:now,until:now+290};propFlight=null;}""",
       """   const {o,from,to,start,until,arc,yaw}=propFlight,t=Math.max(0,Math.min(1,(now-start)/(until-start)));
   const p=flightPosition(from,to,t,arc);
   if(t<1){
    const base=out.length;emit(o,p.x,p.y,p.z,o.kind==='boulder'?.90:.92);
    // Twist around the real release anchor, including each face normal.
    const spin=t*(o.kind==='bush'?3.1:o.kind==='stone'?2.0:1.4),C=Math.cos(spin),S=Math.sin(spin);
    for(let n=base;n<out.length;n+=10){
     const a=out[n]-p.x,b=out[n+2]-p.z,u=out[n+7],v=out[n+9];
     out[n]=p.x+a*C-b*S;out[n+2]=p.z+a*S+b*C;
     out[n+7]=u*C-v*S;out[n+9]=u*S+v*C;
    }
   }
   if(t===1){addPropBreak({...o,...to,v:null},yaw,now,345);propFlight=null;}"""),
      ("""  if(propPieces){
   const o=propPieces,t=Math.min(1,(now-o.start)/(o.until-o.start)),c=o.kind==='bush'?[.18,.55,.27]:[.53,.48,.41];
   for(let i=0;i<8;i++){const a=i*Math.PI/4,x=o.x+Math.sin(a)*t*.64,z=o.z+Math.cos(a)*t*.64,y=o.y+.12+(i%3+1)*.48*t*(1-t),r=.09*(1-t);put([x-r,y,z],[x+r,y,z+.05],[x,y+.12*(1-t),z-.08],c);}
   if(t===1)propPieces=null;
  }""", """  propPieces=propPieces.filter(o=>now<o.until);
  for(const o of propPieces){
   const t=Math.max(0,(now-o.start)/(o.until-o.start)),leaf=o.kind==='bush';
   for(let i=0;i<(leaf?8:6);i++){
    const {x,y,z,angle,size:r}=propBreakMotion(o,o.yaw,t,i);
    const shade=(i%3)*.047,c=leaf?[.15+shade,.43+shade,.19+shade*.6]:[.45+shade,.40+shade,.34+shade];
    const ax=Math.cos(angle)*r,az=Math.sin(angle)*r,bx=-az*.59,bz=ax*.59;
    const tip=[x+ax,y+r*.30,z+az],tail=[x-ax,y-r*.25,z-az],ridge=[x,y+r*.30,z];
    put(tip,[x+bx,y,z+bz],ridge,c);put([x+bx,y,z+bz],tail,ridge,c);
    put(tip,ridge,[x-bx,y,z-bz],c.map(k=>k*.83));put([x-bx,y,z-bz],ridge,tail,c.map(k=>k*.83));
   }
  }"""),
    ])

if __name__=='__main__':
    import sys
    root=Path(sys.argv[1])
    for f,patch in [(root/'index.html',apply),(root/'young/actor.js',actor)]:
        old=f.read_text()
        result=patch(old)
        if result!=old:f.write_text(result)
