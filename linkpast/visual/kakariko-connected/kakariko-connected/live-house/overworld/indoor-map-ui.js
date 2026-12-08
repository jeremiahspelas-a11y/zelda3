 // UI mounted beside the existing atlas; opening and closing either map never changes actor or camera coordinates.
 const indoorMap=document.createElement('dialog');indoorMap.id='active-room-map';indoorMap.setAttribute('aria-label','Current room sprite map');
 const roomHeader=document.createElement('header');roomHeader.className='wide-head';
 const roomTitle=document.createElement('strong');roomHeader.append(roomTitle);
 const roomClose=document.createElement('button');roomClose.textContent='Back to game';roomClose.type='button';
 roomClose.onclick=()=>indoorMap.close();roomHeader.append(roomClose);
 const roomCanvas=document.createElement('canvas');roomCanvas.width=512;roomCanvas.height=512;
 roomCanvas.setAttribute('role','img');roomCanvas.setAttribute('aria-label','Current room with Link’s position');
 const roomFooter=document.createElement('footer');roomFooter.className='wide-head';
 const roomStatus=document.createElement('small');roomStatus.setAttribute('aria-live','polite');roomFooter.append(roomStatus);
 const roomWorld=document.createElement('button');roomWorld.textContent='World atlas';roomWorld.type='button';roomWorld.hidden=directHouse;
 roomWorld.onclick=()=>{indoorMap.close();openFullAtlas('light',true);};roomFooter.append(roomWorld);
 indoorMap.append(roomHeader,roomCanvas,roomFooter);document.body.append(indoorMap);
 indoorMap.addEventListener('close',()=>{dirty=true;});
 const indoorMapAssets=new Map();
 function activeIndoorMap(){
  if(indoors())return indoorMapRoom(scene,walker,scene.id===97?castleWingAt(scene,walker.x,walker.z):null,castleCellar85.sourceZ);
  const shell=shellInside();
  if(shell?.model.id==='link-home')return indoorMapHome(shell,walker,linkHomePlan(shell),LINK_HOME_USABLE_FLOOR);
  if(shell){
   const labels={lumberjack:'Lumberjack House',coven:'Potion Shop','lake-cottage':'Fortune Teller’s Cottage'};
   const label=labels[shell.model.id]??'Cottage';
   return indoorMapCottage(shell,walker,label)??indoorMapFootprint(shell.model.id,label,walker,[shell.x0+.245,shell.back+.255,shell.x1-.245,shell.door-.044]);
  }
  const sweeper=nativeHouse.inside(walker);
  if(sweeper){
   const box=SWEEPER_FIT.shells[sweeper-1];
   if(box)return indoorMapFootprint('sweeper-'+sweeper,'Sweeper Lady’s House',walker,[box.x0,box.z0,box.x1,box.z1]);
  }
  return null;
 }
 function roomArtwork(desc){
  if(!desc.id)return null;
  let asset=indoorMapAssets.get(desc.key);if(asset)return asset;
  asset={image:null,loading:true};indoorMapAssets.set(desc.key,asset);
  const request=(file,backup=false)=>{
   const image=new Image();
   const refreshMap=()=>{if(indoorMap.open)renderRoomMap();syncExplore(true);};
   const failed=()=>{
    if(!backup&&desc.backup)request(desc.backup.file,true);
    else {asset.loading=false;refreshMap();}
   };
   image.onload=()=>{
    const wantW=backup?desc.backup.width:512,wantH=backup?desc.backup.height:512;
    if(image.naturalWidth!==wantW||image.naturalHeight!==wantH)return failed();
    Object.assign(asset,{image,backup,loading:false});refreshMap();
   };
   image.onerror=failed;image.src=dataRoot+file;
  };
  request('r'+desc.id+'.png');
  return asset;
 }
 function renderRoomMap(){
  const desc=activeIndoorMap();
  if(!desc)return false;
  const art=roomArtwork(desc);
  roomTitle.textContent=desc.label;roomCanvas.dataset.room=desc.key;
  const kind=paintIndoorMap(roomCanvas.getContext('2d'),desc,art,indoorMapHeading(linkYaw));
  roomCanvas.dataset.source=kind;
  roomCanvas.dataset.player=desc.x.toFixed(2)+','+desc.z.toFixed(2);
  roomCanvas.dataset.nativePlayer=desc.x.toFixed(2)+','+(desc.nativeZ??desc.z).toFixed(2);
  roomStatus.textContent=(art?.loading?'Loading native sprites…':kind==='sprite'?'Native room sprites':kind==='collision outline'?'Collision reference · native sprites unavailable':'Fitted footprint · native sprites not registered')+' · gold marker is Link';
  return true;
 }
 function openRoomMap(){
  if(!renderRoomMap())return false;
  clearCameraInput();if(!indoorMap.open)indoorMap.showModal();return true;
 }
