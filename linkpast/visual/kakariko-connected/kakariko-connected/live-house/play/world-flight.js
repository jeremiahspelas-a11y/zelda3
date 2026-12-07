// Keep the scouting camera separate from Link and use the active map extents.
function moveAtlasEye(eye,dx,dz,dy,world=null){
 const [x,z]=world?.origin??[-100,-100],size=world?.size??200;
 const clip=(a,l,h)=>Math.min(h,Math.max(l,a));
 return {x:clip(eye.x+dx,x+.04,x+size-.04),y:clip(eye.y+dy,-5,90),z:clip(eye.z+dz,z+.04,z+size-.04)};
}
function flightChunkWindow(mode,eye,walker,tx,tz){
 if(mode==='map')return {x:tx,z:tz,pad:73};
 if(mode==='fly')return {x:eye.x,z:eye.z,pad:Math.min(75,Math.max(25,15+eye.y*1.30))};
 return {x:walker.x,z:walker.z,pad:10};
}
