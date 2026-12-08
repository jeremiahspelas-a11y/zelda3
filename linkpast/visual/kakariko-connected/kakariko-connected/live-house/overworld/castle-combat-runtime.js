 // Every enemy group shares Link's vitals, defeat and targeting.
 const knifeTargeting=makeKnifeTargeting();
 const knifeHallRoster=Object.freeze([[208,288],[288,288]]);
 let knifeRecoil=null,knifeCameraAt=null,soldierArmy=null,soldierActor=null,soldierLoad=null;
 const knifeHud=document.createElement('aside');knifeHud.id='knife-fight-hud';knifeHud.hidden=true;
 const knifeHearts=document.createElement('span'),knifeRetry=document.createElement('button');
 knifeHearts.className='castle-hearts';knifeHearts.setAttribute('role','img');
 knifeRetry.type='button';knifeRetry.textContent='Retry fight';knifeRetry.hidden=true;
 knifeHud.append(knifeHearts,knifeRetry);document.body.append(knifeHud);
 let heartPaint=null;
 function knifeHudSync(){
  const show=worldReady&&(cameraMode==='third'||cameraMode==='fps')&&!homeOpening?.active&&!tableau;
  knifeHud.hidden=!show;
  if(!show)return;
  const hp=castleVitals.hp,max=castleVitals.max,key=hp+':'+max;
  if(heartPaint!==key){
   if(knifeHearts.children.length!==max/8){
    knifeHearts.replaceChildren(...Array.from({length:max/8},()=>{const i=document.createElement('i');i.setAttribute('aria-hidden','true');return i;}));
   }
   castleVitals.segments().forEach((units,i)=>knifeHearts.children[i].style.setProperty('--health-cap',(100-units*12.5)+'%'));
   knifeHearts.setAttribute('aria-label',hp/8+' of '+max/8+' hearts');
   heartPaint=key;
  }
  knifeRetry.hidden=!castleVitals.defeated;
 }
 function knifeResetFocus(label='Center'){
  knifeTargeting.clear();knifeCameraAt=null;
  zBtn.setAttribute('aria-pressed','false');setLabel(zBtn.lastElementChild,label);
 }
 function safeFightRestart(s){
  if(s.id===85)return (storyGearReady()?free(s,-1.30,-7.55,.20):null)??doorInside(s,PALACE_HOLE.portal);
  if(s.id===97)return doorInside(s,CASTLE_ROOM_DATA.portals.find(p=>p.id===4));
  return null;
 }
 knifeRetry.onclick=()=>{
  if(!castleVitals.defeated)return;
  const active=knifeActive(),p=active?safeFightRestart(scene):null;
  const saved=lightSave.get();
  if(!saved.error)try{writeAdventure(castleVitals.refilled(saved.data));}catch{}
  castleVitals.retry(performance.now());
  knifeRoom=null;knifeRecoil=null;knifeResetFocus('Target');
  if(p&&set(scene,p,Math.PI/2)){knifeActive();knifeHudSync();msg('Ready · try the fight again');}
  else{knifeHudSync();msg('Hearts restored');}
 };
 function knifeAllMobs(){
  return [...(knifeState?.mobs??[]),...(soldierArmy?.mobs??[])].filter(Boolean);
 }
 function readySoldierArmy(){return !!(soldierActor&&soldierArmy?.mobs.length&&soldierArmy.mobs.every(m=>soldierActor.ready(m.variant)));}
 function guardReady(m){return m.variant?soldierActor?.ready(m.variant):!!knifeActor;}
 function castleBodyMove(a,b){
  return !!(knifeActor&&knifeState?.bodyMove(a,b))||(readySoldierArmy()?soldierArmy.bodyMove(a,b)!==b:false);
 }
 function knifeTargets(){
  if(!knifeActive()||castleVitals.defeated||cameraMode!=='third'||!allowed())return [];
  return knifeAllMobs().filter(m=>m.hp&&guardReady(m)&&Math.abs(m.y-walker.y)<.43&&
   Math.hypot(m.x-walker.x,m.z-walker.z)<8&&knifeLine(walker,m,(x,z,r)=>free(scene,x,z,r)))
   .sort((a,b)=>Math.hypot(a.x-walker.x,a.z-walker.z)-Math.hypot(b.x-walker.x,b.z-walker.z)||a.index-b.index);
 }
 function knifeTargetTap(){
  if(!knifeTargeting.tap(performance.now(),knifeTargets()))return false;
  zBtn.setAttribute('aria-pressed','true');setLabel(zBtn.lastElementChild,'Locked');
  dirty=true;return true;
 }
 function knifeAim(now){
  if(!knifeTargeting.target){knifeCameraAt=null;return;}
  const dt=knifeCameraAt===null?16.667:Math.min(50,Math.max(0,now-knifeCameraAt));knifeCameraAt=now;
  const mark=knifeTargeting.tick(now,knifeTargets());
  if(!mark){knifeResetFocus('Target');dirty=true;return;}
  linkYaw=Math.atan2(mark.x-walker.x,mark.z-walker.z);
  const desire=linkYaw-Math.PI;
  yaw+=Math.atan2(Math.sin(desire-yaw),Math.cos(desire-yaw))*(1-Math.exp(-dt/103));
  updateGroundCamera();dirty=true;
 }
 const knifeQA=new URLSearchParams(location.search).get('placements')==='1';
 function knifeActive(){
  if(!indoors()||![85,97].includes(scene?.id)){
   if(knifeRoom){knifeState?.pause();soldierArmy?.pause?.();knifeResetFocus('Center');}
   knifeRoom=null;knifeState=null;soldierArmy=null;knifeRecoil=null;return false;
  }
  if(knifeRoom!==scene){
   knifeResetFocus('Target');
   knifeRoom=scene;knifeRecoil=null;
   const room=scene,base=(x,z,r)=>free(room,x,z,r);
   const occupied=(m,x,z,q)=>m?.hp&&Math.abs(m.y-q.y)<.44&&Math.hypot(m.x-x,m.z-z)<.52;
   const bySword=(x,z,r)=>{const q=base(x,z,r);return q&&r>=.20&&soldierArmy?.mobs.some(m=>occupied(m,x,z,q))?null:q;};
   const byKnife=(x,z,r)=>{const q=base(x,z,r);return q&&r>=.20&&knifeState?.mobs.some(m=>occupied(m,x,z,q))?null:q;};
   knifeState=null;soldierArmy=null;
   knifeState=makeKnifeEncounter(room,room.id===85?castleCellar85.projectZ:(_,z)=>z,bySword,Math.random,
    room.id===85?KNIFE_ANCHORS:knifeHallRoster);
   if(room.id===97){
    const spawns=castleSoldierSpawns(room,CASTLE_WING_PLAN,base);
    soldierArmy=makeCastleSoldiers(spawns,{floor:byKnife});
   }
  }
  return true;
 }
 function knifeDamage(amount,m,now=performance.now()){
  if(!m||walker.drop)return null;
  const hp=castleVitals.damage(now,amount);if(hp===null)return null;
  const data=lightSave.get();if(!data.error)try{writeAdventure(castleVitals.floorSave(data.data));}catch{}
  const dx=walker.x-m.x,dz=walker.z-m.z,d=Math.hypot(dx,dz);
  knifeRecoil={start:now,progress:0,x:d>.003?dx/d:-Math.sin(linkYaw),z:d>.003?dz/d:-Math.cos(linkYaw)};
  stopGuard();rollingUntil=0;keyboardGuardUntil=0;cancelSwordInput();cancelProp();dungeonPendingPot=null;touchActor?.hurt?.();
  dirty=true;msg(hp?'Link was hit':'Link is down · tap Retry fight');knifeHudSync();return hp;
 }
 function guardWeaponTink(){
  // Native sword contact rejects this strike without granting guard damage.
  swordQueued.length=0;swordJump=null;dirty=true;
 }
 function knifeUpdate(now){
  const active=knifeActive();knifeHudSync();
  if(!active)return false;
  if(document.hidden||!knifeActor&&!readySoldierArmy()||!castleVitals.defeated&&!allowed()||walker.drop||passageTalk?.open||padMenu.open){
   knifeState.pause();soldierArmy?.pause?.();knifeCameraAt=null;return false;
  }
  knifeAim(now);
  if(!castleVitals.defeated){
   const damage=(amount,m)=>knifeDamage(amount,m,now);
   if(knifeActor)knifeState.tick(now,walker,damage,dungeonCue);
   if(readySoldierArmy()&&!castleVitals.defeated){
    const soldierDamage=(amount,m)=>{const hp=damage(amount,m);if(hp!==null)dungeonCue('player.hurt');return hp;};
    soldierArmy.tick(now,walker,{damage:soldierDamage,cue:dungeonCue,active:true});
   }
  }
  knifeHudSync();dirty=true;
  if(knifeRecoil){
   const t=knifeBound((now-knifeRecoil.start)/185,0,1),ease=t*(2-t);
   const d=.28*Math.max(0,ease-knifeRecoil.progress);knifeRecoil.progress=ease;
   const q=free(scene,walker.x+knifeRecoil.x*d,walker.z+knifeRecoil.z*d,.16);
   if(q&&Math.abs(q.y-walker.y)<.16&&!castleBodyMove(walker,q)){walker=q;updateGroundCamera();}
   linkMoving=false;if(t>=1)knifeRecoil=null;return true;
  }
  return castleVitals.defeated;
 }
 function pauseKnife(){
  knifeState?.pause();soldierArmy?.pause?.();knifeCameraAt=null;knifeHudSync();
 }
 function knifeContact(event,profile){
  if(event!=='sword.contact'||!knifeActive()||castleVitals.defeated)return;
  const allies=knifeAllMobs(),near=allies.some(m=>m.hp&&Math.hypot(m.x-walker.x,m.z-walker.z)<2);
  const hit=knifeActor?knifeState.strike(walker,linkYaw,profile,swordArcHits,dungeonCue):0;
  const s=readySoldierArmy()?soldierArmy.strike(walker,linkYaw,profile,swordArcHits,{cue:dungeonCue,parry:guardWeaponTink}):null;
  if(hit||s?.hits)msg(allies.some(m=>m.hp)?'Guard hit':'Castle guards defeated');
  else if(s?.parries)msg('The guard parried');
  else if(near)msg('Sword missed');
 }
 function drawKnifeGuardEncounter(gl,program,attr,restore,now){
  if(!knifeActive())return;
  knifeActorLoad??=import('./castle-knife-guard/knife-guard-actor.js?motion=1')
   .then(m=>m.importPalaceGuard(gl,program,attr,restore))
   .then(a=>{knifeActor=a;dirty=true;}).catch(e=>{console.warn('Knife Guard rig could not load',e);dirty=true;});
  if(soldierArmy?.mobs.length)soldierLoad??=import('./castle-soldier/actor.mjs?pack=1')
   .then(m=>m.importCastleSoldier(gl,program,attr,restore,()=>{dirty=true;}))
   .then(a=>{soldierActor=a;dirty=true;}).catch(e=>{console.warn('Castle Soldier rig could not load',e);dirty=true;});
  if(soldierActor)for(const m of soldierArmy?.mobs??[])soldierActor.preload(m.variant);
  knifeDrawn=0;
  if(cameraMode!=='map'&&cameraMode!=='fly'){
   if(knifeActor)for(const m of knifeState.mobs){
    if(!m||!m.hp&&!m.death)continue;
    knifeActor.draw(now*.001,{...m,motion:knifeMotion(m)});knifeDrawn++;
    if(m===knifeTargeting.target)drawKnifeMark(gl,attr,restore,m,now);
   }
   if(soldierActor)for(const m of soldierArmy?.mobs??[]){
    if(!m||!m.hp&&!m.death)continue;
    soldierActor.draw(now*.001,{...m,motion:castleSoldierMotion(m)});
    if(m===knifeTargeting.target)drawKnifeMark(gl,attr,restore,m,now);
   }
  }
  if(knifeQA)window.castleCombatAudit={room:scene.id,ready:{knives:!!knifeActor,soldiers:!!soldierActor},
   health:[castleVitals.hp,castleVitals.max],guards:knifeAllMobs().map(m=>({...m}))};
 }
