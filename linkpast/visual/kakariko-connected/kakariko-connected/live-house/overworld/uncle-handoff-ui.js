 const openingGear=openingEquipment(lightSave.get,writeAdventure);
 const storyGearReady=()=>!openingPlaythrough||openingGear.has();
 let passageTalk=null,nativePassage=null,passageLoad=null,passageStart=0,passageFrame=null,passageCopy=null;
 function passageUncle(){
  if(!openingPlaythrough||scene?.id!==85)return null;
  return handoffActorAnchor(scene,castleCellar85);
 }
 function originalPassageText(){
  return passageLoad??=fetch('./world/link-home-story-reference.json').then(r=>{
   if(!r.ok)throw Error('The original dialogue did not load');return r.json();
  }).then(r=>{
   if(r.rom_sha1!=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'||!Array.isArray(r.messages?.['0e']))
    throw Error('The castle passage dialogue is unavailable');
   return r;
  }).catch(e=>{passageLoad=null;throw e;});
 }
 function renderPassageText(t){
  if(!passageTalk?.open||!nativePassage||!passageCopy)return false;
  const f=nativePassage.read(Math.max(0,t-passageStart));passageFrame=f;
  if(passageCopy.text.textContent!==f.text)passageCopy.text.textContent=f.text;
  if(f.glyph)stormCue('glyph');
  passageCopy.next.textContent=f.done?'Take sword and shield':f.waiting?'Continue':'Show text';
  return true;
 }
 function advancePassage(){
  if(!nativePassage)return;
  if(!passageFrame?.waiting&&!passageFrame?.done){
   passageFrame=nativePassage.read(performance.now()-passageStart,true);
   passageCopy.text.textContent=passageFrame.text;
   return;
  }
  if(passageFrame.waiting){nativePassage.proceed();passageFrame=null;stormCue('message');return;}
  const q=openingGear.accept();
  if(!q.ok){passageCopy.status.textContent=q.error;return;}
  if(!q.duplicate)dungeonCue('dungeon.treasure.receipt');
  // Native uncle keeps his location; equipment is now always on Link.
  passageTalk.close();touchActor?.cancelAction();dirty=true;refresh();
  msg('Received the Fighter’s Sword and Fighter’s Shield');
 }
 function beginPassageTalk(){
  if(passageTalk?.open||storyGearReady()||scene?.id!==85||dungeonCarrying())return false;
  const here=scene;
  void originalPassageText().then(r=>{
   if(scene!==here||storyGearReady()||passageTalk?.open)return;
   if(!passageTalk){
    passageTalk=document.createElement('dialog');passageTalk.className='conn-guide passage-uncle-talk';
    passageTalk.setAttribute('aria-label','Link’s Uncle');
    const h=document.createElement('h2'),p=document.createElement('p'),status=document.createElement('p'),next=document.createElement('button');
    h.textContent='Uncle';p.style.whiteSpace='pre-line';status.setAttribute('role','status');
    next.type='button';next.textContent='Continue';next.onclick=advancePassage;
    passageTalk.append(h,p,status,next);document.body.append(passageTalk);passageCopy={text:p,next,status};
    passageTalk.addEventListener('close',()=>{nativePassage=null;passageFrame=null;clearCameraInput();dirty=true;refresh();});
   }
   const at=passageUncle();
   if(!at||!handoffReach(walker,at,linkYaw))return;
   passageCopy.status.textContent='';clearCameraInput();
   nativePassage=romTextPlayback(r.messages['0e'],r.text_wait_frames_by_argument);
   passageStart=performance.now();passageFrame=null;passageTalk.showModal();renderPassageText(passageStart);
  }).catch(e=>msg(e.message));
  return true;
 }
 function drawPassageUncle(gl,program,attr,restore,now){
  const at=passageUncle();if(!at)return;
  warmStoryUncle(gl,program,attr,restore);
  uncleActor?.draw(now*.001,{...at,fallen:true,equipped:!storyGearReady()});
 }
