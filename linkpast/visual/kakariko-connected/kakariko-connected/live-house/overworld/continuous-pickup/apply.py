from pathlib import Path
import sys,shutil
root=Path(__file__).parent
site=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
ip=site/'index.html';act=site/'young/actor.js'
def edit(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:170])
    return s.replace(a,b)
def scene(s):
    def one(a,b,n=1):
        nonlocal s
        s=edit(s,a,b,n)
    one('<script src="./guard-tactics.js?v=1"></script>', '<script src="./guard-tactics.js?v=1"></script><script src="./pickup-mechanics.js?v=1"></script>')
    one("if(conn.knifeUpdate(now))return;conn.swordUpdate(now);conn.tickPractice(now);","if(conn.knifeUpdate(now))return;conn.swordUpdate(now);conn.tickPractice(now);if(conn.pickupTick(dt))return;")
    one('walker=next;if(next.reason)conn.stopTrail();','walker=next;if(!rolling&&!houseAssist&&guard===null)conn.pickupFace(x,z,dt);if(next.reason)conn.stopTrail();')
    one("const limit=d<.68?.97:.86;", "const limit=d<.68?.97:.86;")
    one(' function potLiftIntent(range=.98){',' function potLiftIntent(range=1.15){')
    one(' function confirmPotLift(p,range=.98){',' function confirmPotLift(p,range=1.15,heading=linkYaw){')
    one('return liftIntent(walker,linkYaw,p,potLiftIntent(range));','return liftIntent(walker,heading,p,potLiftIntent(range));')
    one(" function nearDungeonPot(range=.98){"," function nearDungeonPot(range=1.15,heading=pickupHeading()){")
    one('return chooseLiftIntent(walker,linkYaw,props,potLiftIntent(range))?.prop??null;',
        'return chooseLiftIntent(walker,heading,props,potLiftIntent(range))?.prop??null;')
    one(" function faceLift(aim){",""" const pickup=globalThis.LinkPickup;
 let pickupApproach=null;
 function pickupHeading(){
  if(cameraMode!=='third'||knifeTargeting.target||touchActor?.guardPlanted||conn.swordHeadingHeld())return linkYaw;
  const has=(a,b)=>Number(cameraKeys.has(a)||cameraKeys.has(b));
  const q=cameraMotion(joy.x+has('d','arrowright')-has('a','arrowleft'),joy.z+has('s','arrowdown')-has('w','arrowup'),yaw,1,1);
  return pickup?.aimHeading(q.dx,q.dz)??linkYaw;
 }
 function pickupFace(x,z,dt){
  if(!pickup||!allowed()||Math.hypot(x,z)<.31||propPending||dungeonPendingPot||pickupApproach||
     propHeld||dungeonHeld||knifeTargeting.target||touchActor?.guardPlanted||conn.swordHeadingHeld()||walker.drop)return;
  const v=cameraMotion(x,z,yaw,1,1),heading=pickup.aimHeading(v.dx,v.dz);
  if(heading===null)return;
  const room=syncIndoorObjects(),o=room?nearDungeonPot(1.10,heading):nearbyProp('lift',heading);
  if(!o)return;
  const check=room?potLiftIntent(1.10):outdoorLiftIntent(1.23);
  const aim=liftIntent(walker,heading,o,check);
  // Face the center without turning the stick's movement vector, or
  // looking at a pot while running past it at a grazing angle.
  if(aim&&Math.abs(aim.offset)<.51&&aim.distance<1.24){
   linkYaw=pickup.turnToward(linkYaw,aim.heading,dt);
   dirty=true;
  }
 }
 function startPickupApproach(o,kind,aim,stationary){
  if(!pickup||stationary||aim.distance<=(kind==='pot'?.71:.76))return false;
  pickupApproach={o,kind,room:indoorObjectRoom(),scene,left:.53,budget:.37};
  faceLift(aim);dirty=true;refresh();return true;
 }
 function pickupTick(dt){
  const a=pickupApproach;
  if(!a)return false;
  if(!allowed()||walker.drop||a.scene!==scene||a.room!==indoorObjectRoom()||touchActor?.guardPlanted){pickupApproach=null;return false;}
  const bearing=Math.atan2(a.o.x-walker.x,a.o.z-walker.z);
  const valid=a.kind==='pot'?confirmPotLift(a.o,1.15,bearing):confirmOutdoorLift(a.o,1.27,bearing);
  if(!valid){pickupApproach=null;refresh();return true;}
  faceLift(valid);
  const step=pickup.approach(walker,{...a.o,kind:a.kind},dt,a.left);
  let blocked=false;
  if(!step.done){
   const q=walk(walker,step.dx,step.dz);
   const travel=Math.hypot(q.x-walker.x,q.z-walker.z);
   blocked=!!(q.reason||q.drop||q.castleCross||q.palaceShaft||q.smithyPortal||travel<.001);
   if(!blocked){
    moveLinkDraft(walker,q,dt);walker=q;a.left-=travel;linkYaw=bearing;dirty=true;updateGroundCamera();
   }
  }
  a.budget-=dt;
  if(step.done||blocked||a.budget<=0){
   pickupApproach=null;linkMoving=false;
   const reach=a.kind==='pot'?.90:1.03;
   if(Math.hypot(a.o.x-walker.x,a.o.z-walker.z)<=reach){
    if(a.kind==='pot')liftDungeonPot(a.o,true);
    else interactProp(a.o,true);
   }else msg('Step closer to lift');
  }
  refresh();return true;
 }
 function potScale(room){return room===260?.70:room===47?.85:1;}
 function pickupGrip(o,scale=1){
  const isPot=!o.kind||o.kind==='pot',h=isPot?.39*scale:o.kind==='bush'?.33:.23;
  const span=isPot?.20*scale:o.kind==='bush'?.22:.17,depth=isPot?.22*scale:o.kind==='bush'?.28:.20;
  return {x:o.x-Math.sin(linkYaw)*depth,y:o.y+h,z:o.z-Math.cos(linkYaw)*depth,spread:span,height:h};
 }
 function pickupVisual(){
  const a=propPending?.mode==='lift'?propPending.o:dungeonPendingPot?.mode==='lift'?dungeonPendingPot.p:propHeld??dungeonHeld;
  return a?pickupGrip(a,a.scale??(a.kind?1:potScale(indoorObjectRoom()))):null;
 }
 function carriedAt(o,socket){
  const p=socket??touchActor?.holdPoint;
  return p&&[p.x,p.y,p.z].every(Number.isFinite)&&o.lift?pickup.follow(o.lift,p,touchActor?.liftProgress??1):
   o.lift?.origin??{x:o.x,y:o.y,z:o.z};
 }
 function faceLift(aim){""")
    one(" function liftDungeonPot(p){"," function liftDungeonPot(p,stationary=false){")
    one("  const aim=confirmPotLift(p);if(!aim)return false;","  const aim=confirmPotLift(p,1.15,stationary?linkYaw:pickupHeading());if(!aim)return false;")
    one("  if(!touchActor)return removeDungeonPot(p,true);","  if(!touchActor)return false;\n  if(startPickupApproach(p,'pot',aim,stationary))return true;")
    one("if(confirmPotLift(a.p,1.04))removeDungeonPot(a.p,true);","if(confirmPotLift(a.p,1.04))removeDungeonPot(a.p,true,profile??touchActor?.holdPoint);")
    one("function removeDungeonPot(p,lift){","function removeDungeonPot(p,lift,socket=null){")
    one("if(lift){dungeonHeld={...p,at};touchActor?.setCarrying(true);",
        "if(lift){const scale=potScale(dungeonContext),g=pickupGrip(p,scale);dungeonHeld={...p,at,scale,lift:pickup.latch(p,socket??g,g.height),skipDraw:true};touchActor?.setCarrying(true);")
    one(""" function releaseDungeonPot(){
  if(!dungeonHeld||!dungeonContext)return false;
  const dx=Math.sin(linkYaw),dz=Math.cos(linkYaw),x=walker.x+dx*.16,z=walker.z+dz*.16;
  dungeonCue('dungeon.pot.throw');dungeonFlight={x,z,y:walker.y+1.28,dx,dz,t:0,px:x,pz:z,py:walker.y+1.28,last:dungeonNow()};""",
""" function releaseDungeonPot(socket=null){
  if(!dungeonHeld||!dungeonContext)return false;
  const {x,y,z}=carriedAt(dungeonHeld,socket),scale=dungeonHeld.scale;
  const dx=Math.sin(linkYaw),dz=Math.cos(linkYaw);
  dungeonCue('dungeon.pot.throw');dungeonFlight={x,z,y,dx,dz,t:0,px:x,pz:z,py:y,scale,last:dungeonNow()};""")
    one("dungeonPendingPot=null;releaseDungeonPot();","dungeonPendingPot=null;releaseDungeonPot(profile);")
    one("   if(dungeonHeld){const hp=touchActor?.holdPoint??{x:walker.x+Math.sin(linkYaw)*.11,y:walker.y+1.27,z:walker.z+Math.cos(linkYaw)*.11};mesh.pottery({...hp,y:hp.y-.14},.80);}\n","")
    one("mesh.pottery({x:n.px,y:n.py,z:n.pz},.80);","mesh.pottery({x:n.px,y:n.py,z:n.pz},f.scale??.80);")
    one("/* Area 34 authored prop overlay.",""" function drawLiftedPot(gl,attr,restore){
  const o=dungeonHeld;if(!o)return;
  // The static pot was already submitted earlier in the grasp frame.
  // On the next frame only this same-size, same-material pot exists.
  if(o.skipDraw){o.skipDraw=false;dirty=true;return;}
  const out=[],p=carriedAt(o),put=(q,n,c,k)=>{
   for(const i of [0,1,2,0,2,3])out.push(...q[i],...c,k,...n);
  };
  dungeonObjMesh(put).pottery(p,o.scale);
  dungeonMeshBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,dungeonMeshBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
  linkHomeDrawBuffer(gl,attr,dungeonMeshBuffer,out.length/10);restore();
 }
/* Area 34 authored prop overlay.""")
    one("""  const id=wideLight.idAt(walker.x,walker.z);
  return romPropRecords(ROM_PROP,id).flatMap(rec=>{
""","""  // Lift across sector seams using the same world-space target.
  const ids=new Set();
  for(const x of [-1.35,0,1.35])for(const z of [-1.35,0,1.35]){
   if(wideLight.isWide(walker.x+x,walker.z+z))ids.add(wideLight.idAt(walker.x+x,walker.z+z));
  }
  return [...ids].flatMap(id=>romPropRecords(ROM_PROP,id).flatMap(rec=>{
""")
    one("return Number.isFinite(y)?[{x,y,z,kind,rec,screen:id,model}]:[];\n  });",
        "return Number.isFinite(y)?[{x,y,z,kind,rec,screen:id,model}]:[];\n  }));")
    one(" function confirmOutdoorLift(o,range=1.27){"," function confirmOutdoorLift(o,range=1.27,heading=linkYaw){")
    one("return liftIntent(walker,linkYaw,o,outdoorLiftIntent(range));","return liftIntent(walker,heading,o,outdoorLiftIntent(range));")
    one(" function nearbyProp(mode){"," function nearbyProp(mode,heading=mode==='lift'?pickupHeading():linkYaw){")
    one("return chooseLiftIntent(walker,linkYaw,candidates,outdoorLiftIntent())?.prop??null;",
        "return chooseLiftIntent(walker,heading,candidates,outdoorLiftIntent())?.prop??null;")
    one(" function interactProp(selected=null){"," function interactProp(selected=null,stationary=false){")
    one("const o=selected??nearbyProp('lift'),aim=confirmOutdoorLift(o);", 
        "const o=selected??nearbyProp('lift'),aim=confirmOutdoorLift(o,1.27,stationary?linkYaw:pickupHeading());")
    one("  if(touchActor.swordDrawn){\n   if(touchActor.action('stow')){propPending=", 
        "  if(startPickupApproach(o,o.kind,aim,stationary))return true;\n  if(touchActor.swordDrawn){\n   faceLift(aim);if(touchActor.action('stow')){propPending=")
    one("   dungeonPendingPot={mode:'stow',p};","   faceLift(aim);dungeonPendingPot={mode:'stow',p};")
    one("""   if(!isPalaceBush(o))spawnOriginalDrop(o,now);
   dungeonCue('outdoor.lift');propHeld=o;touchActor?.setCarrying(true);dirty=true;""",
"""   const g=pickupGrip(o);
   if(!isPalaceBush(o)){spawnOriginalDrop(o,now);dungeonCue('outdoor.lift');}
   // The secret cue, removal and collider unlock above happen together at grasp.
   // Avoid burying the ROM's melody under the ordinary lift sound.
   propHeld={...o,lift:pickup.latch(o,profile??touchActor?.holdPoint??g,g.height),skipDraw:true};
   touchActor?.setCarrying(true);dirty=true;""")
    one("const o=propHeld,p=profile??touchActor?.holdPoint;","const o=propHeld,p=carriedAt(propHeld,profile);")
    one("function cancelProp(){propPending=null;}","function cancelProp(){propPending=null;pickupApproach=null;}")
    one("return !!propPending||propInVillage()", "return !!propPending||!!dungeonPendingPot||!!touchActor?.pickupPlant||propInVillage()")
    one("""  if(propHeld){
   const p=touchActor?.holdPoint??{x:walker.x,y:walker.y+1.3,z:walker.z};
   emit(propHeld,p.x,p.y,p.z,propHeld.kind==='boulder'?.90:.92);
  }""","""  if(propHeld){
   if(propHeld.skipDraw){propHeld.skipDraw=false;dirty=true;}
   else {const p=carriedAt(propHeld);emit(propHeld,p.x,p.y,p.z);}
  }""")
    one("emit(o,p.x,p.y,p.z,o.kind==='boulder'?.90:.92);","emit(o,p.x,p.y,p.z);")
    one("||propPending||castleDodge)return;","||propPending||dungeonPendingPot||pickupApproach||touchActor?.pickupPlant||castleDodge)return;")
    one("  if(cameraMode==='fly'||walker.drop)return null;\n  if(propOutdoors()", 
        "  if(cameraMode==='fly'||walker.drop)return null;\n  if(pickupApproach)return {label:pickupApproach.kind==='pot'?'Lifting pot':'Lifting',call:()=>false};\n  if(propOutdoors()")
    one("  if(!p)return false;\n  if(cameraMode!=='third')setCameraMode('third');",
        "  if(!p)return false;\n  pickupApproach=null;\n  if(cameraMode!=='third')setCameraMode('third');")
    one("renderPractice,renderProps,linkEvent","renderPractice,renderProps,linkEvent,pickupFace,pickupTick,pickupVisual,drawLiftedPot")
    one("'./young/actor.js?motion=readable-duel1'","'./young/actor.js?motion=continuous-pickup1'")
    one("guardAim:conn.guardPose(),onEvent:conn.linkEvent", "guardAim:conn.guardPose(),pickupTarget:conn.pickupVisual(),onEvent:conn.linkEvent")
    one("  conn.renderProps(gl,attr,bindMain,now);","  conn.renderProps(gl,attr,bindMain,now);\n  conn.drawLiftedPot(gl,attr,bindMain);")
    return s
def actor(s):
    def one(a,b,n=1):
        nonlocal s
        s=edit(s,a,b,n)
    one("import * as T from 'three';","import * as T from 'three';\nimport {pickupReach} from '../pickup-reach.mjs';\nimport '../pickup-mechanics.js';")
    one(" const holdL=new T.Vector3(),holdR=new T.Vector3();",
        " const holdL=new T.Vector3(),holdR=new T.Vector3(),gripAt=new T.Vector3();\n const armPickup=pickupReach(T,root,skinned[0].skeleton.bones);\n const grasp=globalThis.LinkPickup.liftPose.grasp;\n let liftProgress=null,pickupFloor=null;")
    one("key==='propLift'?{at:.50,event:'prop.lift'}","key==='propLift'?{at:grasp,event:'prop.lift'}")
    one("  get holdPoint(){return holdPoint;},","  get holdPoint(){return holdPoint;},\n  get liftProgress(){return liftProgress;},\n  get pickupPlant(){return mode==='propLift';},")
    one("guardAim=null,storyPose=null,hasGear=true})","guardAim=null,storyPose=null,pickupTarget=null,hasGear=true})")
    one("   swordGait.restore();","   swordGait.restore();armPickup.restore();")
    one("   mix.update(marker?.event==='prop.throw'?marker.dt:dt);",
        "   mix.update(marker?.event==='prop.throw'||marker?.event==='prop.lift'?marker.dt:dt);")
    one("""   const cx=B.x-startX,cz=B.z-startZ;
   const sy=Math.sin(yaw),cy=Math.cos(yaw);floor=Infinity;""",
"""   const cx=B.x-startX,cz=B.z-startZ;
   const sy=Math.sin(yaw),cy=Math.cos(yaw);
   liftProgress=liveMode==='propLift'&&shot?Math.min(1,shot.time/shot.duration):null;
   if(liftProgress===null)pickupFloor=null;
   else if(pickupFloor===null&&Number.isFinite(floor))pickupFloor=floor;
   if(liftProgress!==null&&pickupTarget&&pickupFloor!==null){
    const at=marker?.event==='prop.lift'?grasp:shot.time;
    const weight=Math.min(1,Math.max(0,(at-.035)/.062),Math.max(0,(.25-at)/.13));
    const dx=pickupTarget.x-x,dz=pickupTarget.z-z;
    gripAt.set((dx*cy-dz*sy)/S+cx,(pickupTarget.y-y-FLOOR)/S+pickupFloor,(dx*sy+dz*cy)/S+cz);
    armPickup.fit(gripAt,pickupTarget.spread/S,weight);
   }
   floor=Infinity;""")
    one("if(carrying||marker?.event==='prop.lift'){","if(carrying||liveMode==='propLift'||marker?.event==='prop.lift'){")
    one("    if(marker.event==='prop.throw'&&marker.remainder){mix.update(marker.remainder);root.updateMatrixWorld(true);}",
        "    if((marker.event==='prop.throw'||marker.event==='prop.lift')&&marker.remainder){armPickup.restore();mix.update(marker.remainder);root.updateMatrixWorld(true);}")
    one("marker.event==='prop.throw'?holdPoint:","marker.event==='prop.throw'||marker.event==='prop.lift'?holdPoint:")
    return s
html=scene(ip.read_text());code=actor(act.read_text())
ip.write_text(html);act.write_text(code)
for f in ['pickup-mechanics.js','pickup-reach.mjs']:shutil.copyfile(root/f,site/f)
