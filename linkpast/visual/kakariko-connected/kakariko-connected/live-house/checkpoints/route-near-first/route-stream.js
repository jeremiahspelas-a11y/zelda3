// Light World terrain is authoritative before render streaming starts. This
// scheduler only controls the order of GPU buffers; it never owns collision.
function routeSectorBox(s){
 return [[s.ox-5,-24,s.oz-5],[s.ox+37,48,s.oz+37]];
}
function routeSectorRange(s,where){
 const dx=Math.max(0,s.ox-where.x,where.x-(s.ox+32));
 const dz=Math.max(0,s.oz-where.z,where.z-(s.oz+32));
 return dx*dx+dz*dz;
}
function routeLoadScore(s,where,view,visible){
 const d=routeSectorRange(s,where);
 const forward=visible(routeSectorBox(s),view);
 // Catch the walking envelope first, then finish the visible horizon before
 // spending frames uploading sectors hidden behind the camera.
 const tier=d<11*11?0:forward?1:2;
 return tier*1000000+d;
}
function routeBackdropVerts(w,s){
 // Shared four-unit samples produce continuous relief between sectors. This
 // background approximation never stands in for props, collision or a portal.
 const v=[],samples=new Map();
 function water(x,z){
  const i=Math.floor((x+32)*2),j=Math.floor((z+128)*2);
  if(i<0||i>=512||j<0||j>=512)return null;
  const k=w.at(x,z);
  return w.deep(k)||w.moat.waterAt(i,j)?w.waterAt(i,j):null;
 }
 function relief(x,z){
  const key=x+','+z;
  if(samples.has(key))return samples.get(key);
  // Adjacent coarse cells, even across a sector edge, select exactly
  // the same height. Keep the water plane where most samples are wet.
  const wets=[water(x-2,z-2),water(x+2,z-2),water(x-2,z+2),water(x+2,z+2)].filter(Number.isFinite);
  const floor=w.height(x,z)??w.height(Math.min(223.999,x),Math.min(127.999,z))??0;
  const y=wets.length>=3?wets.reduce((a,b)=>a+b,0)/wets.length-.037:Math.max(-5,floor)-.055;
  samples.set(key,y);return y;
 }
 for(let j=0;j<32;j+=4)for(let i=0;i<32;i+=4){
  const x=s.ox+i,z=s.oz+j;
  const wet=Number.isFinite(water(x+2,z+2)),m=wet?6.25:0;
  const tone=wet?[.135,.28,.38]:[.27,.36,.225];
  const p=[[x,z],[x,z+4],[x+4,z+4],[x+4,z]].map(([a,b])=>[a,relief(a,b),b]);
  for(const k of [0,1,2,0,2,3])v.push(...p[k],...tone,m,0,1,0);
 }
 return v;
}
