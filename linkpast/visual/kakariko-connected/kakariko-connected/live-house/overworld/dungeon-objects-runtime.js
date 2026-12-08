 const dungeonLoot=makeDungeonTreasureStore(lightSave.get,d=>localStorage.setItem(LIGHT_SAVE_KEY,JSON.stringify(d)),ROM_DUNGEON_OBJECTS);
 let dungeonContext=0, treasureReceipt=null, dungeonHeld=null, dungeonPendingPot=null, dungeonFlight=null, dungeonPotsGone=new Set(), dungeonDrops=[], dungeonShards=[], dungeonMeshBuffer=null;
 const dungeonNow=()=>performance.now(), dungeonLock=()=>!!treasureReceipt&&dungeonNow()-treasureReceipt.at<DUNGEON_RECEIPT_MS;
 const dungeonCarrying=()=>!!dungeonHeld||!!propHeld;
 function redrawDungeon(s){
  if(s){const b=chunks.get(s.base.image);if(b&&gl)gl.deleteBuffer(b[0]);chunks.delete(s.base.image);geometry.delete(s.base.image);}
  dirty=true;
 }
 function resetDungeonObjects(){
  if(!dungeonPotsGone.size&&!dungeonHeld&&!dungeonPendingPot&&!dungeonDrops.length&&!dungeonFlight&&!dungeonShards.length)return;
  if(scene?.id===85||scene?.id===47)redrawDungeon(scene);
  dungeonPotsGone.clear();dungeonDrops=[];dungeonShards=[];dungeonFlight=null;dungeonHeld=null;dungeonPendingPot=null;
  touchActor?.setCarrying(false);
 }
 function dungeonActiveChests(){
  if(scene?.id===85){
   const x=scene.ox+24+.5,z=castleCellar85.projectZ(scene.oz,scene.oz+22);
   return [{room:85,index:0,x,y:.39,z:z+.46,front:z+.81,width:.88,depth:.70}];
  }
  const h=shellInside();
  if(h?.model.id==='link-home'){
   const c=linkHomePlan(h).sources.find(p=>p.kind==='chest');
   if(c)return [{room:260,index:0,x:(c.l+c.r)*.5,y:h.y+.006,z:(c.n+c.f)*.5,front:c.f,width:c.r-c.l,depth:c.f-c.n}];
  }
  return [];
 }
 function takeDungeonChest(c){
  if(dungeonLock()||dungeonHeld||propHeld)return false;
  const r=dungeonLoot.claim(c.room,c.index);
  if(!r.ok){msg(r.reason);return false;}
  if(c.room===47)redrawDungeon(scene);
  treasureReceipt={...r,c,at:dungeonNow()};
  clearCameraInput();touchActor?.cancelAction();linkMoving=false;
  msg(r.amount===0&&(r.received===0x28||[0x35,0x36].includes(r.received))?[0x28].includes(r.received)?'Bomb bag full':'Wallet full':'Found '+r.label);
  document.dispatchEvent(new CustomEvent('link-action-cue',{detail:'dungeon.chest'}));
  dirty=true;refresh();syncExplore(true);return true;
 }
 const potKey=p=>p.source.join(':');
 function indoorObjectRoom(){return [47,85].includes(scene?.id)?scene.id:shellInside()?.model.id==='link-home'?260:0;}
 function syncIndoorObjects(){
  const next=indoorObjectRoom();
  if(next!==dungeonContext){resetDungeonObjects();dungeonContext=next;}
  return next;
 }
 function indoorPotFloor(x,z){
  return dungeonContext===85?castleCellar85.floorAt(scene,x,z):dungeonContext===47?westWell.height(x,z):findLinkHome()?.y??0;
 }
 function indoorPotFits(x,z){
  if(dungeonContext===260){const h=findLinkHome();return h&&x>h.x0+.25&&x<h.x1-.25&&z>h.back+.26&&z<h.door-.07&&!linkHomeFloorBlocked(h,x,z,.07,(p,i)=>housePotRemoved(p,i));}
  return !!free(scene,x,z,.08);
 }
 function indoorPots(room){
  if(room===85)return castleCellar85.pots(scene);
  if(room===47)return westWell.facts.pots.map(([x,z])=>({x,z,y:westWell.rim,source:[Math.round((x+16)*2-1),Math.round((z+16)*2-1)],radius:.26}));
  if(room===260){const h=findLinkHome();return h?linkHomePlan(h).sources.filter(p=>p.kind==='pot').map((p,i)=>({x:(p.l+p.r)*.5,z:(p.n+p.f)*.5,y:h.y,source:[37,43+i*2],radius:.21})):[];}
  return [];
 }
 function housePotRemoved(p,i){return dungeonContext===260&&p.kind==='pot'&&dungeonPotsGone.has('37:'+(41+2*i));}
 function nearDungeonPot(range=.89){
  return indoorPots(syncIndoorObjects()).filter(p=>!dungeonPotsGone.has(potKey(p))&&dungeonPotReach(walker,p,linkYaw,range))
   .sort((a,b)=>Math.hypot(a.x-walker.x,a.z-walker.z)-Math.hypot(b.x-walker.x,b.z-walker.z))[0]??null;
 }
 function dungeonPotWalkOverride(s,x,z,k){
  if(s.id!==85||k!==0x70&&k!==0x71)return false;
  const i=Math.floor((x-s.ox)*2),j=Math.floor((z-s.oz)*2);
  return castleCellar85.pots(s).some(p=>dungeonPotsGone.has(potKey(p))&&i>=p.source[0]&&i<p.source[0]+2&&j>=p.source[1]-16&&j<p.source[1]-14);
 }
 function dungeonCue(event){document.dispatchEvent(new CustomEvent('link-action-cue',{detail:event}));}
 function breakDungeonPotAt(x,y,z,now){
  dungeonShards.push({x,y,z,at:now});dungeonCue('dungeon.pot.shatter');dirty=true;
 }
 function removeDungeonPot(p,lift){
  if(!p||!syncIndoorObjects()||dungeonPotsGone.has(potKey(p)))return false;
  const at=dungeonNow();dungeonPotsGone.add(potKey(p));redrawDungeon(scene);
  const id=({7:0xda,11:0xd8,12:0xdf})[ROM_DUNGEON_OBJECTS.potSecrets[dungeonContext]?.[potKey(p)]];
  if(id)dungeonDrops.push({...p,at,id,y:indoorPotFloor(p.x,p.z)});
  if(lift){dungeonHeld={...p,at};touchActor?.setCarrying(true);dungeonCue('dungeon.pot.lift');msg('Carrying pot · tap A or B to throw');}
  else{breakDungeonPotAt(p.x,indoorPotFloor(p.x,p.z),p.z,at);msg('Pot broken');}
  refresh();syncExplore(true);return true;
 }
 function releaseDungeonPot(){
  if(!dungeonHeld||!dungeonContext)return false;
  const dx=Math.sin(linkYaw),dz=Math.cos(linkYaw),x=walker.x+dx*.16,z=walker.z+dz*.16;
  dungeonCue('dungeon.pot.throw');dungeonFlight={x,z,y:walker.y+1.28,dx,dz,t:0,px:x,pz:z,py:walker.y+1.28,last:dungeonNow()};
  dungeonHeld=null;touchActor?.setCarrying(false);
  msg('Pot thrown');dirty=true;refresh();syncExplore(true);return true;
 }
 function liftDungeonPot(p){
  if(dungeonPendingPot||dungeonHeld||dungeonFlight)return false;
  if(!touchActor)return removeDungeonPot(p,true);
  if(touchActor.swordDrawn){
   if(!touchActor.action('stow'))return false;
   dungeonPendingPot={mode:'stow',p};
  }else{
   if(!touchActor.action('propLift'))return false;
   dungeonPendingPot={mode:'lift',p};
  }
  dirty=true;return true;
 }
 function throwDungeonPot(){
  if(!dungeonHeld||dungeonPendingPot)return false;
  if(!touchActor)return releaseDungeonPot();
  if(!touchActor.action('propThrow'))return false;
  dungeonPendingPot={mode:'throw'};dirty=true;return true;
 }
 function dungeonActionCue(event,profile){
  if(!syncIndoorObjects())return;
  const a=dungeonPendingPot;
  if(a?.mode==='stow'&&event==='sword.stow.complete'){
   dungeonPendingPot=null;
   if(dungeonPotReach(walker,a.p,linkYaw,1.02)&&touchActor?.action('propLift'))dungeonPendingPot={mode:'lift',p:a.p};
  }
  if(event==='prop.lift'&&a?.mode==='lift'){
   dungeonPendingPot=null;
   if(dungeonPotReach(walker,a.p,linkYaw,1.05))removeDungeonPot(a.p,true);
  }
  if(event==='prop.throw'&&a?.mode==='throw'){dungeonPendingPot=null;releaseDungeonPot();}
  if(event==='sword.contact'&&!dungeonHeld&&!dungeonPendingPot){
   const pot=indoorPots(dungeonContext).find(p=>!dungeonPotsGone.has(potKey(p))&&
    (profile?swordArcHits(walker,linkYaw,{...p,y:p.y??0},profile):dungeonPotReach(walker,p,linkYaw,1.06)));
   if(pot)removeDungeonPot(pot,false);
  }
 }
 function dungeonObjectAction(){
  if(dungeonLock())return {label:'Found '+treasureReceipt.label,call:()=>false};
  if(dungeonPendingPot)return {label:dungeonPendingPot.mode==='throw'?'Throwing pot':'Lifting pot',call:()=>false};
  if(dungeonHeld)return {label:'Throw pot',call:throwDungeonPot};
  const chest=dungeonActiveChests().find(c=>!dungeonLoot.open(c.room,c.index)&&dungeonChestReach(walker,c,linkYaw));
  if(chest)return {label:'Open chest',call:()=>takeDungeonChest(chest)};
  const pot=nearDungeonPot();
  if(pot)return {label:'Lift pot',call:()=>liftDungeonPot(pot)};
  return null;
 }
 function drawDungeonObjects(gl,attr,restore,now){
  if(cameraMode==='map'||cameraMode==='fly')return;
  const out=[],put=(q,n,c,k)=>{for(const i of [0,1,2,0,2,3])out.push(...q[i],...c,k,...n);};
  const mesh=dungeonObjMesh(put);
  for(const c of dungeonActiveChests()){
   let a=dungeonLoot.open(c.room,c.index)?1:0;
   if(treasureReceipt?.room===c.room&&treasureReceipt.index===c.index)
    a=Math.min(1,(now-treasureReceipt.at)/360);
   mesh.chest(c,a);
  }
  if(treasureReceipt&&now-treasureReceipt.at<=DUNGEON_RECEIPT_MS){
   const {c,at,received}=treasureReceipt,t=Math.min(1,(now-at)/DUNGEON_RECEIPT_MS);
   mesh.prize({x:c.x,y:c.y+.42+.69*Math.sin(t*Math.PI*.63),z:c.z+.09},received);dirty=true;
  }else if(treasureReceipt){
   treasureReceipt=null;refresh();syncExplore(true);
  }
  const room=syncIndoorObjects();
  if(room){
   for(const p of indoorPots(room))if(!dungeonPotsGone.has(potKey(p)))mesh.pottery(p,room===260?.70:room===47?.85:1);
   if(dungeonHeld){const hp=touchActor?.holdPoint??{x:walker.x+Math.sin(linkYaw)*.11,y:walker.y+1.27,z:walker.z+Math.cos(linkYaw)*.11};mesh.pottery({...hp,y:hp.y-.14},.80);}
   if(dungeonFlight){
    const f=dungeonFlight,n=dungeonThrowStep(f,Math.max(0,Math.min(.05,(now-f.last)*.001)),indoorPotFits,indoorPotFloor);
    if(n.done){breakDungeonPotAt(n.px,indoorPotFloor(n.px,n.pz),n.pz,now);dungeonFlight=null;}
    else{dungeonFlight={...n,last:now};mesh.pottery({x:n.px,y:n.py,z:n.pz},.80);}
    dirty=true;
   }
   dungeonShards=dungeonShards.filter(o=>now-o.at<550);
   for(const o of dungeonShards){
    const t=(now-o.at)*.001;for(let i=0;i<7;i++){
     const a=i*Math.PI*2/7,x=o.x+Math.cos(a)*t*.9,z=o.z+Math.sin(a)*t*.9;
     const y=o.y+.02+Math.max(0,t*1.6-t*t*3.7);
     mesh.box(x-.043,x+.045,z-.023,z+.033,y,.027,[.61,.33,.18]);
    }dirty=true;
   }
   for(let i=dungeonDrops.length-1;i>=0;i--){
    const p=dungeonDrops[i],age=(now-p.at)*.001;
    if(age>.28&&Math.hypot(walker.x-p.x,walker.z-p.z)<.47&&Math.abs(walker.y-p.y)<.33){
     const r=dungeonLoot.collect(room,p.source);if(r){dungeonDrops.splice(i,1);dungeonCue(p.id===0xda?'dungeon.rupee.pickup':'dungeon.magic.pickup');msg(r.label+' collected');refresh();syncExplore(true);continue;}
    }
    mesh.prize({...p,y:p.y+.04+Math.max(0,age*1.85-age*age*4.8)},p.id);
    if(age<.5)dirty=true;
   }
  }
  if(!out.length)return;
  dungeonMeshBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,dungeonMeshBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
  linkHomeDrawBuffer(gl,attr,dungeonMeshBuffer,out.length/10);restore();
 }
