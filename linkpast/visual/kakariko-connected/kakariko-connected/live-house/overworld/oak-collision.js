// One walking collider per registered oak, projected from its sculpted wood
// triangles. The canopy is never included. Bins keep collision local.
function makeCastleOakCollision(profile,ground){
 const bin=.25, trees=[], legacyCells=new Set();
 for(const instance of profile.instances){
  for(const k of instance.oldCells)legacyCells.add(k);
  const {x,z,seed}=castleOakPlacement(instance);
  const y=ground(x,z),buckets=new Map();
  let bound=0;
  radialOakStudy(profile,x,y,z,ground,(q,_,__,material)=>{
   if(material!==5||q.every(v=>v[1]>y+1.55))return;
   for(const ids of [[0,1,2],[0,2,3]]){
    const t=ids.map(i=>[q[i][0]-x,q[i][2]-z]);
    const [a,b,c]=t,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(area)<1e-10)continue;
    bound=Math.max(bound,...t.flat().map(Math.abs));
    const limits=i=>[Math.floor(Math.min(...t.map(p=>p[i]))/bin),Math.floor(Math.max(...t.map(p=>p[i]))/bin)];
    const [l,r]=limits(0),[f,k]=limits(1);
    const face=area>0?t:[a,c,b];
    for(let j=f;j<=k;j++)for(let i=l;i<=r;i++){
     const id=i+','+j;
     if(!buckets.has(id))buckets.set(id,[]);
     buckets.get(id).push(face);
    }
   }
  },'even',seed,true);
  trees.push({x,z,bound,buckets});
 }
 function hit(x,z,r=0){
  for(const tree of trees){
   const u=x-tree.x,v=z-tree.z,b=tree.bound+r;
   if(Math.abs(u)>b||Math.abs(v)>b)continue;
   const seen=new Set();
   for(let j=Math.floor((v-r)/bin);j<=Math.floor((v+r)/bin);j++)
    for(let i=Math.floor((u-r)/bin);i<=Math.floor((u+r)/bin);i++)
     for(const t of tree.buckets.get(i+','+j)??[]){
      if(seen.has(t))continue;
      seen.add(t);
      let inside=true;
      for(let k=0;k<3;k++){
       const [a,b]=t[k],[c,d]=t[(k+1)%3],dx=c-a,dz=d-b;
       if(dx*(v-b)-dz*(u-a)<-1e-10)inside=false;
       if(!r)continue;
       const s=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
       if((u-a-dx*s)**2+(v-b-dz*s)**2<=r*r)return true;
      }
      if(inside)return true;
     }
  }
  return false;
 }
 return {hit,legacyCells};
}
