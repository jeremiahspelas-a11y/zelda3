// N64-inspired input adapter: one scene, one player position and one collision path.
 const pad=document.createElement('div');pad.id='oot-pad';pad.hidden=true;pad.setAttribute('aria-label','N64-style touch controls');
 const statusLine=document.createElement('output');statusLine.id='oot-pad-status';statusLine.setAttribute('role','status');
 const padMenu=document.createElement('dialog');padMenu.className='conn-guide';padMenu.setAttribute('aria-label','Pause and controls');
 const ph=document.createElement('h2');ph.textContent='Paused · Touch controls';
 const help=document.createElement('p');help.textContent='Left stick: tip to walk, push to run. Drag the scene to look. A: use the nearby door or trail, or roll while moving. Z: center behind Link. C↑: look around without moving. B and R play the sword and guard poses; combat, enemy lock-on and C-button items are not in this build.';
 padMenu.append(ph,help,btn('Resume','Resume game',()=>padMenu.close()),btn('Animation library','Open Young Link’s animation library',()=>{padMenu.close();$('oot-menu')?.click();}));document.body.append(padMenu);
 const allowed=()=>cameraMode==='third'&&!referenceOpen();
 let rollingUntil=0,rollStart=0,rollYaw=0,guardPointer=null,looking=false,stash=null;
 function stopGuard(){if(guardPointer===null)return;guardPointer=null;if(touchActor)touchActor.guard(false);rBtn.setAttribute('aria-pressed','false');dirty=true;}
 function cancelPad(){
  rollingUntil=0;stopGuard();touchActor?.cancelAction();dirty=true;
 }
 function syncPad(){
  const hide=!handset||cameraMode==='map'||cameraMode==='fly';
  if(pad.hidden!==hide)pad.hidden=hide;
  if(hide)return;
  if(looking&&cameraMode!=='fps'){looking=false;stash=null;}
  const moving=linkMoving||Math.hypot(joy.x,joy.z)>.2;
  const focusLabel=focus?.label;
  setLabel(aCaption,focusLabel?'Use':moving?'Roll':'Action');
  aBtn.setAttribute('aria-label',focusLabel?'A: '+focusLabel:'A: Action or roll');
  for(const b of [aBtn,bBtn,zBtn,rBtn])b.hidden=looking;
  cBtn.setAttribute('aria-pressed',String(looking));
  setLabel(cCaption,looking?'Return':'Look');
  pad.classList.toggle('looking',looking);
 }
 function setLabel(e,v){if(e.textContent!==v)e.textContent=v;}
 function msg(v){setLabel(statusLine,v);}
 function padded(label,description,css,caption,run){
  const b=btn(label,description,run);b.className=css;
  const c=document.createElement('small');c.textContent=caption;b.append(c);pad.append(b);
  return [b,c];
 }
 const [startBtn]=padded('Start','Start: Pause','oot-start','',()=>{
  if(pad.hidden||referenceOpen())return;clearCameraInput();padMenu.showModal();
 });
 const [zBtn]=padded('Z','Z: Center camera behind Link','oot-z','Center',()=>{
  if(!allowed())return;yaw=linkYaw-Math.PI;pitch=-.31;updateGroundCamera();dirty=true;syncExplore(true);msg('Camera centered');
 });
 const [rBtn]=padded('R','R: Hold guard pose','oot-r','Hold guard',e=>{
  if(e.detail!==0||!allowed()||!touchActor)return;
  touchActor.action('guard',true);dirty=true;msg('Guard pose · no damage blocking');
 });
 rBtn.setAttribute('aria-pressed','false');
 rBtn.addEventListener('pointerdown',e=>{
  if(guardPointer!==null||!allowed()||!touchActor||walker.drop)return;
  e.preventDefault();rBtn.setPointerCapture(e.pointerId);guardPointer=e.pointerId;
  touchActor.guard(true);dirty=true;rBtn.setAttribute('aria-pressed','true');msg('Guard held · pose only');
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])rBtn.addEventListener(event,e=>{if(e.pointerId===guardPointer)stopGuard();});
 const [cBtn,cCaption]=padded('C↑','C-up: Look around or return','oot-c','Look',()=>{
  if(referenceOpen()||cameraMode==='fly'||cameraMode==='map')return;
  if(!looking){
   stash={yaw,pitch};looking=true;setCameraMode('fps',true);pitch=0;msg('Drag to look · C↑ to return');
  }else{
   const prior=stash;looking=false;stash=null;setCameraMode('third');yaw=prior.yaw;pitch=prior.pitch;msg('Back with Link');
  }
  updateGroundCamera();syncExplore(true);dirty=true;
 });
 const [bBtn]=padded('B','B: Sword swing preview','oot-b','Swing',()=>{
  if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now())return;
  touchActor.action('swing',true);dirty=true;msg('Sword swing · no combat damage');
 });
 const [aBtn,aCaption]=padded('A','A: Action or roll','oot-a','Action',()=>{
  if(!allowed())return;
  if(focus){const name=focus.label;if(act()){msg(name);return;}}
  if(walker.drop||rollingUntil>performance.now())return;
  if(!touchActor||!linkMoving&&Math.hypot(joy.x,joy.z)<=.2){msg('Move and tap A to roll');return;}
  const requested=Math.hypot(joy.x,joy.z)>.2?cameraMotion(joy.x,joy.z,yaw,1,1):null;
  rollYaw=requested?Math.atan2(-requested.dx,-requested.dz):linkYaw-Math.PI;
  const duration=touchActor.action('roll',true);
  if(duration){rollStart=performance.now();rollingUntil=rollStart+duration*1000;linkYaw=rollYaw+Math.PI;dirty=true;msg('Roll');}
 });
 function rollStep(now,dt){
  if(!rollingUntil)return null;
  if(now>=rollingUntil||!allowed()||walker.drop){rollingUntil=0;return null;}
  const t=(now-rollStart)/(rollingUntil-rollStart);
  return cameraMotion(0,-1,rollYaw,dt,5.3-3.2*t);
 }
 // Pointer-down consumes the second thumb directly (a native click may never fire
 // for a non-primary touch while the stick pointer is still held).
 for(const button of [aBtn,bBtn]){
  const eventAction=button.onclick;
  button.onclick=e=>{if(e.detail===0)eventAction(e);};
  button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();eventAction(e);});
 }
 window.addEventListener('keydown',e=>{
  if(e.repeat||!allowed()||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(e.target?.tagName??''))return;
  const button={Space:aBtn,KeyX:bBtn,KeyC:rBtn,KeyZ:zBtn}[e.code];
  if(button){e.preventDefault();button.click();}
 });
 pad.append(statusLine);
 if(handset){$('fpsControls').append(pad);document.body.classList.add('oot-touch');}
