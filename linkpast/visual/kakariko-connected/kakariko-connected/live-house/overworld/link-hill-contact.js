// Circle/edge distance, shared by the real crest, toe and moved rock footprints.
function yardSegmentDist2(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz;
 const u=d?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/d)):0;
 const X=a[0]+dx*u,Z=a[1]+dz*u;
 return [(x-X)**2+(z-Z)**2,X,Z];
}
function makeYardContact(foot,crest,bounds,inside,outer,lift){
 const closest=(edges,x,z,pad)=>{
  let best=pad*pad,hit=null;
  for(const e of edges){
   if(x<e.lo[0]-pad||x>e.hi[0]+pad||z<e.lo[1]-pad||z>e.hi[1]+pad)continue;
   const r=yardSegmentDist2(x,z,e.a,e.b);
   if(r[0]<best){best=r[0];hit=r;}
  }
  return hit;
 };
 function hit(x,z,r){
  if(!bounds(x,z,1+r))return false;
  const upper=inside(x,z),outside=!outer(x,z);
  if(!upper&&!outside){
   // The band between the two rims has no walk plane unless it is one
   // of the surveyed ramp mouths, where the sculpted edge falls to zero.
   return lift(x,z)>.23;
  }
  if(r<=0)return false;
  const near=closest(upper?crest:foot,x,z,r+1e-6);
  return !!near&&lift(near[1],near[2])>.23;
 }
 function projected(x,z){
  if(!bounds(x,z,1.43))return false;
  return !!closest(foot,x,z,1.24)||!!closest(crest,x,z,1.06);
 }
 return {hit,projected};
}
function ledgeRockDisc(poly,x,z,r){
 if(ledgeRockHit(poly,x,z))return true;
 if(r<=0)return false;
 for(let i=0;i<poly.length;i++){
  const [a,,b]=poly[i],[u,,v]=poly[(i+1)%poly.length];
  if(yardSegmentDist2(x,z,[a,b],[u,v])[0]<=r*r)return true;
 }
 return false;
}
