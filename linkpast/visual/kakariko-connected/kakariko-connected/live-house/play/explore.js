 /* The world atlas is a live reference, not another gameplay scene. */
 const handset=new URLSearchParams(location.search).get('play')!==null;
 const romPixel=(x,z)=>[(x+32)*16,(z+128)*16];
 const mobileHUD=document.createElement('div');mobileHUD.id='explore-controls';mobileHUD.hidden=true;
 const phoneHelp=document.createElement('div');phoneHelp.id='explore-help';phoneHelp.textContent='Left stick to move · drag the view to look';mobileHUD.append(phoneHelp);
 const btn=(label,name,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',name);b.onclick=fn;return b;
 };
 const phoneButtons=document.createElement('div');phoneButtons.id='explore-actions';mobileHUD.append(phoneButtons);
 const travelToggle=btn('Fly','Switch between walking and flying',toggleExploreMotion);
 const miniToggle=btn('Mini-map','Show or hide the live ROM mini-map',()=>{mini.hidden=!mini.hidden;syncExplore(true);});
 const tilesToggle=btn('ROM tiles','Show or hide the original sprites on the terrain',()=>{changeAtlas(!atlasOn);syncExplore(true);});
 const worldToggle=btn('World map','Open the full original world map',()=>openFullAtlas('light'));
 phoneButtons.append(travelToggle,miniToggle,tilesToggle,worldToggle);
 const assist=document.createElement('div');assist.id='explore-tap';mobileHUD.append(assist);
 assist.append(btn('↶','Turn left',()=>exploreTurn(.34)),
  btn('↑','Step forward',()=>exploreStep(.60)),
  btn('↷','Turn right',()=>exploreTurn(-.34)));
 const mini=btn('','Open the original Kakariko sprite map',openAtlas);mini.id='explore-mini';
 const miniCanvas=document.createElement('canvas');miniCanvas.width=144;miniCanvas.height=144;miniCanvas.setAttribute('aria-hidden','true');
 const miniCaption=document.createElement('span');miniCaption.id='explore-bearing';mini.append(miniCanvas,miniCaption);mobileHUD.append(mini);
 const miniCtx=miniCanvas.getContext?.('2d');const miniImage=handset?new Image():null;
 let miniKey='',miniCaptionKey='';
 function syncExplore(force=false){
  if(!handset)return;
  syncPad();
  mobileHUD.hidden=cameraMode==='map';
  if(btnThird.hidden===mobileHUD.hidden)btnThird.hidden=!mobileHUD.hidden;
  if(mobileHUD.hidden)return;
  travelToggle.hidden=indoors()||!!nativeHouse.inside(walker);
  const flying=cameraMode==='fly';
  const label=flying?'Walk':'Fly';
  if(travelToggle.textContent!==label)travelToggle.textContent=label;
  tilesToggle.setAttribute('aria-pressed',String(atlasOn));
  miniToggle.setAttribute('aria-pressed',String(!mini.hidden));
  if(mini.hidden||!miniCtx||!miniImage?.complete||!miniImage.naturalWidth)return;
  const room=indoors()||!!nativeHouse.inside(walker),p=flying?eye:walker,[X,Z]=romPixel(p.x,p.z);
  const cx=Math.floor(X*.5),cz=Math.floor(Z*.5),heading=Math.atan2(-Math.sin(yaw),-Math.cos(yaw)),deg=(Math.round(heading*180/Math.PI)+360)%360;
  const key=[cx,cz,deg,room].join(':');
  if(!force&&key===miniKey)return;
  miniKey=key;
  const b=miniCtx;b.clearRect(0,0,144,144);b.fillStyle='#203327';b.fillRect(0,0,144,144);
  b.imageSmoothingEnabled=false;
  const sx=Math.max(0,cx-72),sy=Math.max(0,cz-72),ex=Math.min(2048,cx+72),ez=Math.min(2048,cz+72);
  if(ex>sx&&ez>sy)b.drawImage(miniImage,sx,sy,ex-sx,ez-sy,sx-cx+72,sy-cz+72,ex-sx,ez-sy);
  b.save();b.translate(72,72);b.rotate(-yaw);b.beginPath();b.moveTo(0,-12);b.lineTo(7,7);b.lineTo(0,4);b.lineTo(-7,7);b.closePath();b.fillStyle='#ffc654';b.strokeStyle='#203027';b.lineWidth=2;b.fill();b.stroke();b.restore();
  const facing=['N','NE','E','SE','S','SW','W','NW'][Math.round(((-yaw*180/Math.PI)%360+360)%360/45)%8];
  const caption=room?'Outside reference':(flying?'Camera ':'Link ')+p.x.toFixed(1)+', '+p.z.toFixed(1)+' · '+facing;
  if(caption!==miniCaptionKey){miniCaption.textContent=caption;miniCaptionKey=caption;}
 }
 if(miniImage){miniImage.onload=()=>syncExplore(true);miniImage.src=dataRoot+'overworld-light-overview.png';}
 function exploreTurn(delta){
  if(cameraMode==='map'||referenceOpen())return;
  yaw+=delta;updateGroundCamera();dirty=true;syncExplore(true);
 }
 function exploreStep(length){
  if(cameraMode==='map'||referenceOpen()||walker.drop)return;
  const dx=-Math.sin(yaw)*length,dz=-Math.cos(yaw)*length;
  if(cameraMode==='fly'){eye.x=clamp(eye.x+dx,-100,100);eye.z=clamp(eye.z+dz,-100,100);}
  else {
   nativeHouse.stopAssist();trailWalk=null;
   let next=walk(walker,dx,dz);moveLinkDraft(walker,next,.09);walker=next;refresh();
   $('status').textContent=next.reason||'Walking';
  }
  updateGroundCamera();dirty=true;syncExplore(true);
 }
 function toggleExploreMotion(){
  if(indoors()||nativeHouse.inside(walker))return false;
  if(cameraMode==='fly'){
   const heading=yaw;setCameraMode('third');yaw=heading;updateGroundCamera();
   $('cameraHint').textContent='Back with Link · drag the view to look';
  }else{
   setCameraMode('fly');eye.y+=2.5;
   $('cameraHint').textContent='Flying · tap Walk to return to Link';
  }
  refresh();dirty=true;syncExplore(true);return true;
 }
 function readyExplore(place){
  const ok=place==='lake'?openTrail('33-34-0'):place==='woods'?openTrail('18-26-0'):set(null,walkWorld.at(3,-3),0);
  syncExplore(true);return ok;
 }
 function referenceOpen(){return !!(dialog.open||spriteAtlas.open||globalMap.open||padMenu.open||document.querySelector('dialog[aria-label="Young Link animation library"][open]'));}
 if(handset){
  document.body.classList.add('play-explore');
  $('fpsControls').append(mobileHUD);
  $('exitCamera').textContent='ROM map';
  $('exitCamera').setAttribute('aria-label','Open the original map without moving Link');
  $('exitCamera').onclick=openAtlas;
 }
