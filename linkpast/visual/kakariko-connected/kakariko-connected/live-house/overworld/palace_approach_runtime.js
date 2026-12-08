 // This is part of the rainy opening, not a permanent wall in exploration mode.
 let palaceGuardActor=null,palaceGuardLoad=null,palacePostCache=null,palaceTalk=null,palaceTalkUntil=0,palaceTalkNode=null;
 const palaceReview=new URLSearchParams(location.search).get('start');
 const palaceChapter=()=>storyRoute||palaceReview==='castle-secret-approach'||palaceReview==='opening-guard-post';
 const palacePosts=()=>wideLight?(palacePostCache??=palacePostsAt(wideLight.height,wideLight.canStand)):[];
 function warmPalaceGuards(gl,program,attr,restore){
  if(!palaceChapter()||palaceGuardLoad)return;
  palaceGuardLoad=import('./palace-guards/palace-guard-actor.js?rev=1').then(m=>m.importPalaceGuard(gl,program,attr,restore))
   .then(a=>{palaceGuardActor=a;dirty=true;}).catch(e=>console.warn('Palace guards could not load',e));
 }
 function drawPalaceGuardPosts(gl,program,attr,restore,view,now){
  if(!palaceChapter()||!wideLight)return;
  // Warm the model in the background while the house dialogue is playing.
  warmPalaceGuards(gl,program,attr,restore);
  if(!palaceGuardActor||shellInside()||indoors()||cameraMode==='map')return;
  const q=cameraMode==='fly'?eye:walker;
  for(const post of palacePosts()){
   if(!post.ready)continue;
   for(const g of post.guards){
    const dist=Math.hypot(q.x-g.x,q.z-g.z);
    if(dist>30||!worldBoxVisible([[g.x-.85,g.y-.12,g.z-.85],[g.x+.85,g.y+2.25,g.z+.85]],view))continue;
    const near=Math.hypot(walker.x-g.x,walker.z-g.z)<5.7&&Math.abs(walker.y-g.y)<.85;
    const yaw=near?Math.atan2(walker.x-g.x,walker.z-g.z):post.id==='estate-east'?-.5*Math.PI:post.id==='west-castle'?Math.PI*.5:post.id.startsWith('estate')?Math.PI:0;
    palaceGuardActor.draw(now*.001+g.i*.41,{...g,yaw,alert:near});
   }
  }
 }
 function palaceWarning(post){
  if(palaceTalk?.open||performance.now()<palaceTalkUntil)return;
  const npc=post.message===0xb2?'Ever since Agahnim took over, people here have been acting strangely.':post.message===0xb3?
   'The castle gate is closed. You can’t come in this way.':'You shouldn’t be out this late. Turn back, kid.';
  palaceTalk??=document.createElement('dialog');
  if(!palaceTalkNode){
   palaceTalk.className='conn-guide palace-guard-dialog';
   palaceTalk.setAttribute('aria-label','Palace Guard');
   const h=document.createElement('h2');h.textContent='Palace Guard';
   palaceTalkNode=document.createElement('p');
   const close=document.createElement('button');close.type='button';close.textContent='Continue';
   close.onclick=()=>palaceTalk.close();
   palaceTalk.onclose=()=>{palaceTalkUntil=performance.now()+1450;clearCameraInput();refresh();};
   palaceTalk.append(h,palaceTalkNode,close);document.body.append(palaceTalk);
  }
  palaceTalkNode.textContent=npc;clearCameraInput();palaceTalk.showModal();dirty=true;
 }
 const palaceBushRecord=romPropRecords(ROM_PROP,PALACE_HOLE.screen).find(r=>isPalaceBush({rec:r}));
 const isPalaceShaftOpen=()=>!!palaceBushRecord&&!!wideLight?.propRemoved(palaceBushRecord);
 function palaceShaftReady(p){
  return isPalaceShaftOpen()&&Math.hypot(p.x-PALACE_HOLE.x,p.z-PALACE_HOLE.z)<.48&&
   Math.abs(p.y-wideLight.height(PALACE_HOLE.x,PALACE_HOLE.z))<.35;
 }
 function startPalaceDescent(next){
  if(walker.drop||indoors()||!isPalaceShaftOpen())return false;
  const s=getScene('room',85,PALACE_HOLE.portal),landing=doorInside(s,PALACE_HOLE.portal);
  if(!landing)return false;
  walker={...walker,drop:{palace:true,x:next.x,z:next.z,y:walker.y,age:0,duration:.43,landing}};
  linkMoving=false;rollingUntil=0;touchActor?.cancelAction();dirty=true;return true;
 }
 function tickPalaceDescent(f,dt){
  const q=palaceDropFrame(f,dt);
  if(q.done){
   const s=getScene('room',85,PALACE_HOLE.portal);
   set(s,f.landing,Math.PI/2);touchActor?.land();
   $('status').textContent='Hyrule Castle · Secret Cellar (B1)';
  }else{
   walker={x:q.x,z:q.z,y:q.y,drop:q.flight};updateGroundCamera();dirty=true;
  }
  return true;
 }

