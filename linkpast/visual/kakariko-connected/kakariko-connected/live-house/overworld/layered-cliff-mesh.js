// [height fraction, inward fraction, rgb]: three rising, erosion-softened
// rock courses, then a rolled shoulder. The envelope never steps outward.
const LAYERED_CLIFF_COURSES=[
 [0,0,[.52,.402,.239]], [.14,.052,[.60,.471,.275]],
 [.225,.157,[.425,.326,.195]], [.400,.213,[.641,.507,.318]],
 [.485,.337,[.443,.339,.214]], [.643,.401,[.665,.53,.336]],
 [.727,.538,[.463,.358,.225]], [.887,.624,[.682,.562,.359]],
 [.953,.752,[.693,.576,.374]], [.988,.866,[.705,.589,.387]], [1,1,null],
];
function makeLinkSouthMesa(base,s=LINK_SOUTH_MESA){
 const raw=s.points.map(([x,z])=>[s.x+x/16,s.z+z/16]),P=roundCliffRim(raw,s),eps=1e-8;
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
 const liftAt=(x,z)=>cliffLift(s,x,z), limit=s.sheer?.24:s.water==null?.43:.32;
 const edgeSet=points=>points.map((a,k)=>{
  const b=points[(k+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  return {a,b,dx,dz,l,k,n:unit(dz,-dx),
   side:([x,z])=>(dx*(z-a[1])-dz*(x-a[0]))/l,
   lo:[Math.min(a[0],b[0]),Math.min(a[1],b[1])],hi:[Math.max(a[0],b[0]),Math.max(a[1],b[1])]};
 });
 const foot=edgeSet(P), guides=edgeSet(raw);
 const inset=raw.map(([x,z],i)=>{
  const a=guides[(i+guides.length-1)%guides.length].n,b=guides[i].n;
  const [nx,nz]=unit(a[0]+b[0],a[1]+b[1]);
  const ripple=1+.085*Math.sin(x*1.8+z*2.1)+.038*Math.cos(x*3.4-z*2.7);
  // As the original gate becomes a dirt ramp the rolled shoulder vanishes.
  const amt=limit*ripple*cliffEase(liftAt(x,z)/Math.min(.32,s.rise))/Math.max(.65,a[0]*nx+a[1]*nz);
  return [x-nx*amt,z-nz*amt];
 });
 const U=roundCliffRim(inset,s),crest=edgeSet(U);
 const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0]));
 const z0=Math.min(...P.map(p=>p[1])),z1=Math.max(...P.map(p=>p[1]));
 const inRange=(x,z,pad=0)=>x>=x0-pad&&x<=x1+pad&&z>=z0-pad&&z<=z1+pad;
 const intersects=t=>t.ox<=x1&&t.ox+32>=x0&&t.oz<=z1&&t.oz+32>=z0;
 function contains(edges,x,z){
  if(!inRange(x,z))return false;
  let hit=false;
  for(const {a,b,dx,dz} of edges)if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*dx/dz)hit=!hit;
  return hit;
 }
 const inside=(x,z)=>contains(crest,x,z);
 function near(x,z,r=2){
  let d=r*r;
  for(const {a,dx,dz,l,lo,hi} of foot){
   if(x<lo[0]-r||x>hi[0]+r||z<lo[1]-r||z>hi[1]+r)continue;
   const u=x-a[0],v=z-a[1],t=Math.max(0,Math.min(1,(u*dx+v*dz)/(l*l)));
   d=Math.min(d,(u-dx*t)**2+(v-dz*t)**2);
  }
  return Math.sqrt(d);
 }
 const grade=(x,z,y)=>inside(x,z)&&y!=null?y+liftAt(x,z):y;
 const face=(i,j)=>{const x=(i+.5)*.5-32,z=(j+.5)*.5-128;return inRange(x,z,2)&&near(x,z)<1.34;};
 function clip(poly,side){
  const result=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],u=side(a),v=side(b);
   if(u>=-eps)result.push(a);
   if((u>eps&&v< -eps)||(u< -eps&&v>eps))result.push(mix(a,b,u/(u-v)));
  }
  return result;
 }
 const upperPalette=s.sheer?[.37,.56,.31]:s.water!=null?[.54,.53,.31]:[.58,.50,.33];
 const lowerPalette=s.id==='western-desert-knoll'?[.55,.53,.30]:[.31,.46,.26];
 function emit(i,j,put,highOnly=false){
  const x=i*.5-32,z=j*.5-128,X=x+.5,Z=z+.5,mid=[x+.25,z+.25];
  if(!inRange(...mid,1.8))return false;
  if(near(...mid)>1.75&&!inside(...mid))return false;
  const A=[x,z],B=[x,Z],C=[X,Z],D=[X,z];
  // Cut the same source triangles used by the walk sampler. The bare band
  // between toe and crest belongs exclusively to the sculpted cliff face.
  let pieces=[[A,B,C],[A,C,D]];
  if(near(...mid)<.98)for(const e of [...foot,...crest]){
   if(e.lo[0]>X+eps||e.hi[0]<x-eps||e.lo[1]>Z+eps||e.hi[1]<z-eps)continue;
   pieces=pieces.flatMap(p=>[clip(p,e.side),clip(p,v=>-e.side(v))].filter(v=>v.length>=3));
  }
  for(const p of pieces){
   const at=[p.reduce((a,v)=>a+v[0],0)/p.length,p.reduce((a,v)=>a+v[1],0)/p.length];
   const upper=inside(...at);
   if(!upper&&(highOnly||contains(foot,...at)))continue;
   const q=p.map(([x,z])=>[x,(base(x,z)??0)+(upper?liftAt(x,z):0),z]);
   const tint=upper?upperPalette:lowerPalette,m=upper?(s.sheer?56:55):52;
   for(let k=1;k<q.length-1;k++){
    const [a,b,c]=[q[0],q[k],q[k+1]],ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(ny>eps)put([a,b,c,c],[0,1,0],tint,m);
   }
  }
  return true;
 }
 function wall(screen,put){
  const left=screen.ox,right=left+32,north=screen.oz,south=north+32;
  const bands=LAYERED_CLIFF_COURSES;
  for(const edge of foot){
   const {a,b,k}=edge,T=U[k],V=U[(k+1)%U.length];
   const cuts=[0,1];
   // Split at both terrain lattices, including the diagonal used for height
   // interpolation. This keeps extra vertices on the same welded seam.
   const split=(a,b)=>{
    for(const [u,v] of [[a[0],b[0]],[a[1],b[1]],[a[0]-a[1],b[0]-b[1]]]){
     if(Math.abs(v-u)<eps)continue;
     for(let g=Math.ceil(Math.min(u,v)*2)*.5;g<Math.max(u,v);g+=.5){
      const t=(g-u)/(v-u);if(t>eps&&t<1-eps)cuts.push(t);
     }
    }
   };
   split(a,b);split(T,V);
   const ts=cuts.sort((a,b)=>a-b).filter((t,i,v)=>!i||t-v[i-1]>eps);
   for(let i=1;i<ts.length;i++){
    const center=mix(a,b,(ts[i-1]+ts[i])*.5),[x,z]=center;
    if(x<left||x>=right||z<north||z>=south)continue;
    const group=t=>{
     const f=mix(a,b,t),u=mix(T,V,t),g=base(...f)??0,lo=s.water==null?g:s.water-.045;
     const up=(base(...u)??0)+liftAt(...u);
     return {f,u,lo,up};
    };
    const A=group(ts[i-1]),B=group(ts[i]);
    if(Math.max(A.up-A.lo,B.up-B.lo)<.001)continue;
    const p=(q,[h,t])=>{
     const v=mix(q.f,q.u,t);
     return [v[0],q.lo+(q.up-q.lo)*h,v[1]];
    };
    for(let j=0;j<bands.length-1;j++){
     const lo=bands[j],hi=bands[j+1],q=[p(A,lo),p(A,hi),p(B,hi),p(B,lo)];
     const u=q[1].map((x,k)=>x-q[0][k]),v=q[3].map((x,k)=>x-q[0][k]);
     const n=[u[1]*v[2]-v[1]*u[2],u[2]*v[0]-v[2]*u[0],u[0]*v[1]-v[0]*u[1]];
     const len=Math.hypot(...n);
     if(len>eps)put(q,n.map(x=>x/len),lo[2],s.sheer?54:53);
    }
   }
  }
 }
 return {inside,grade,face,emit,wall,intersects};
}
