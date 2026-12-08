// The room map draws in the same local native pixel frame as the room collision grid.
function indoorMapRoom(scene,point,wing=null,sourceZ=null){
 const id=wing?.id??scene.id;
 const x=(point.x-scene.ox)*16-(wing?.dx??0),z=(point.z-scene.oz)*16;
 const bounds=wing?.ring?.reduce((b,[u,v])=>[Math.min(b[0],u),Math.min(b[1],v),Math.max(b[2],u),Math.max(b[3],v)],[512,512,0,0]);
 return {key:'room-'+id,id,label:wing?'Hyrule Castle · '+wing.name:({85:'Hyrule Castle · Secret Cellar',97:'Hyrule Castle · Central Hall',47:'Kakariko · Western Well'})[id]??scene.portal?.pretty??'Room '+id,
  x,z,nativeZ:id===85&&sourceZ?(sourceZ(scene.oz,point.z)-scene.oz)*16:z,width:512,height:id===85?384:512,skip:id===85?[200,128]:null,
  crop:bounds?.map((v,i)=>Math.max(0,Math.min(512,v+(i<2?-20:20)))),
  // A connected wing may exist outside the central grid. Its drawn outline is the safe fallback.
  grid:wing?null:scene.grid,outline:wing?.ring};
}
function indoorMapHome(room,point,plan,roomFloor){
 const [u,v]=roomFloor;
 return {key:'room-260',id:260,label:'Link’s House',
  x:u+(point.x-plan.L)/plan.unitX,z:v+(point.z-plan.N)/plan.unitZ,
  width:512,height:512,crop:[256,256,512,512],backup:{file:'r260-link-home.png',x:272,z:320,width:224,height:176},
  outline:[[u,v],[roomFloor[2],v],[roomFloor[2],roomFloor[3]],[u,roomFloor[3]]]};
}
function indoorMapCottage(room,point,label){
 // Fitted cottages have a south-facing centered doorway at x=128 in their
 // native lower-left quadrants. Register the drawn floor, not the wall top.
 const [left,north,right,south]=({
  lumberjack:[38,317,218,480],coven:[43,319,213,480],'lake-cottage':[59,309,197,480]
 })[room.model.id]??[];
 if(!Number.isFinite(left))return null;
 const L=room.x0+.245,R=room.x1-.245,N=room.back+.255,F=room.door-.044,id=room.binding.room;
 return {key:'cottage-'+room.model.id,id,label,x:left+(point.x-L)*(right-left)/(R-L),z:north+(point.z-N)*(south-north)/(F-N),
  width:512,height:512,crop:[12,280,244,502],outline:[[left,north],[right,north],[right,south],[left,south]]};
}
function indoorMapHeading(actorYaw){return Math.PI-actorYaw;}
function indoorMapFootprint(key,label,point,[x0,z0,x1,z1]){
 const width=Math.max(10,(x1-x0)*16),height=Math.max(10,(z1-z0)*16);
 return {key,label,x:(point.x-x0)*16+8,z:(point.z-z0)*16+8,width:width+16,height:height+16,
  outline:[[8,8],[width+8,8],[width+8,height+8],[8,height+8]]};
}
function paintIndoorMap(ctx,desc,asset,angle){
 const {canvas}=ctx,W=canvas.width,H=canvas.height;
 const [l,t,r,b]=desc.crop??[0,0,desc.width,desc.height];
 const scale=Math.min((W-8)/(r-l),(H-8)/(b-t)),dx=(W-(r-l)*scale)*.5,dz=(H-(b-t)*scale)*.5;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#0e1c16';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(dx,dz);ctx.scale(scale,scale);ctx.translate(-l,-t);ctx.beginPath();ctx.rect(l,t,r-l,b-t);ctx.clip();
 ctx.imageSmoothingEnabled=false;
 if(asset?.image){
  if(asset.backup){
   const q=desc.backup;ctx.drawImage(asset.image,q.x,q.z,q.width,q.height);
  }else if(desc.skip){
   const [start,count]=desc.skip;ctx.drawImage(asset.image,0,0,512,start,0,0,512,start);
   ctx.drawImage(asset.image,0,start+count,512,512-start-count,0,start,512,512-start-count);
  }else ctx.drawImage(asset.image,0,0,desc.width,desc.height);
 }else if(desc.grid){
  const blocked=k=>[1,2,3,4,8,11,32,38,39,67,70].includes(k)||k>=80&&k<=95||k>=108&&k<=121||k>=176&&k<=189;
  for(let i=0;i<desc.grid.length;i++){
   const code=desc.grid[i];ctx.fillStyle=blocked(code)?'#384139':code===9||code===10?'#31596a':'#8a7955';
   ctx.fillRect(i%64*8,Math.floor(i/64)*8,8,8);
  }
 }else if(desc.outline){
  ctx.fillStyle='#8a7955';ctx.strokeStyle='#c9b891';ctx.lineWidth=1/scale;
  ctx.beginPath();desc.outline.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath();ctx.fill();ctx.stroke();
 }
 ctx.restore();
 const margin=W<160?6:8;
 const x=Math.max(margin,Math.min(W-margin,dx+(desc.x-l)*scale)),z=Math.max(margin,Math.min(H-margin,dz+(desc.z-t)*scale));
 ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(0,-margin);
 ctx.lineTo(margin*.7,margin*.68);ctx.lineTo(0,margin*.32);ctx.lineTo(-margin*.7,margin*.68);ctx.closePath();
 ctx.fillStyle='#ffdb71';ctx.strokeStyle='#151b14';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.restore();
 return asset?.image?'sprite':desc.grid?'collision outline':'fitted footprint';
}
