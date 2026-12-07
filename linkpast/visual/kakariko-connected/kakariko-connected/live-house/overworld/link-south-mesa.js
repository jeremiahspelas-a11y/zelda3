// Shared cliff rim for the first complete high formation south of Link's House.
// Points were traced from the OUTER/toe outline across the continuous ROM atlas.
// This crop is at global atlas pixel (1536,2912). Y is authored, not a ROM value.
const LINK_SOUTH_MESA={x:64,z:54,rise:2.42,points:[
 [193,122],[221,94],[240,85],[294,85],[322,57],[338,50],[357,51],[390,84],
 [583,84],[602,70],[627,68],[650,84],[675,84],[702,107],[719,127],[719,221],
 [657,288],[435,288],[408,272],[400,247],[381,224],[305,224],[275,254],
 [275,374],[259,397],[259,442],[273,464],[273,592],[246,619],[222,625],
 [192,599],[192,480],[176,462],[176,368],[192,346],
]};
function makeLinkSouthMesa(base){
 const s=LINK_SOUTH_MESA,P=s.points.map(([x,z])=>[s.x+x/16,s.z+z/16]),eps=1e-7;
 const edges=P.map((a,k)=>{
  const b=P[(k+1)%P.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  return {a,b,dx,dz,l,n:[dz/l,0,-dx/l],side:([x,z])=>(dx*(z-a[1])-dz*(x-a[0]))/l};
 });
 const inRange=(x,z,pad=0)=>x>=74-pad&&x<=109+pad&&z>=57-pad&&z<=93.2+pad;
 function inside(x,z){
  if(!inRange(x,z))return false;
  let hit=false;
  for(const {a,b,dx,dz} of edges)if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*dx/dz)hit=!hit;
  return hit;
 }
 function near(x,z){
  let d=100;
  for(const {a,dx,dz,l} of edges){
   const u=x-a[0],v=z-a[1],t=Math.max(0,Math.min(1,(u*dx+v*dz)/(l*l)));
   d=Math.min(d,(u-dx*t)**2+(v-dz*t)**2);
  }
  return Math.sqrt(d);
 }
 const grade=(x,z,y)=>inside(x,z)&&y!=null?y+s.rise:y;
 const face=(i,j)=>{const x=(i+.5)*.5-32,z=(j+.5)*.5-128;return inRange(x,z,2)&&near(x,z)<1.34;};
 // Clip in X/Z only. The upper and lower terrain share every cut point
 // with the vertical wall rather than overlapping two separate ground meshes.
 function clip(poly,side){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],u=side(a),v=side(b);
   if(u>=-eps)out.push(a);
   if((u>eps&&v< -eps)||(u< -eps&&v>eps)){
    const t=u/(u-v);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
   }
  }
  return out;
 }
 function emit(i,j,put){
  const x=i*.5-32,z=j*.5-128,X=x+.5,Z=z+.5;
  if(!inRange(x+.25,z+.25,1.8))return false;
  const mid=[x+.25,z+.25],d=near(...mid);
  if(d>1.75&&!inside(...mid))return false;
  const cell=[[x,z],[x,Z],[X,Z],[X,z]];
  let pieces=[cell];
  for(const {a,b,side} of edges){
   if(Math.min(a[0],b[0])>X+eps||Math.max(a[0],b[0])<x-eps||
      Math.min(a[1],b[1])>Z+eps||Math.max(a[1],b[1])<z-eps)continue;
   pieces=pieces.flatMap(p=>[clip(p,side),clip(p,v=>-side(v))].filter(v=>v.length>=3));
  }
  for(const p of pieces){
   const at=[p.reduce((a,v)=>a+v[0],0)/p.length,p.reduce((a,v)=>a+v[1],0)/p.length];
   const upper=inside(...at),lift=upper?s.rise:0;
   const q=p.map(([x,z])=>[x,(base(x,z)??0)+lift,z]);
   // Mask the source projection collar, not the rest of the sprite map.
   const bank=near(...at)<1.45;
   const tint=upper?[.56,.455,.285]:[.33,.45,.255];
   for(let k=1;k<q.length-1;k++){
    const [a,b,c]=[q[0],q[k],q[k+1]],ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(ny>eps)put([a,b,c,c],[0,1,0],tint,bank?52:upper?9:1);
   }
  }
  return true;
 }
 function wall(screen,put){
  const left=screen.ox,right=left+32,north=screen.oz,south=north+32;
  const bands=[0,.13,.58,1],colors=[[.46,.355,.218],[.57,.45,.285],[.61,.49,.326]];
  for(const e of edges){
   // Split at the terrain lattice on both axes before assigning the owner.
   // Every face and adjacent clipped floor sample exactly the same base Y.
   const {a,dx,dz,n}=e,cuts=[0,1];
   for(const [k,d] of [[0,dx],[1,dz]])if(Math.abs(d)>eps){
    const end=a[k]+d;
    for(let g=Math.ceil(Math.min(a[k],end)*2)*.5;g<Math.max(a[k],end);g+=.5){
     const t=(g-a[k])/d;if(t>eps&&t<1-eps)cuts.push(t);
    }
   }
   const sorted=[...new Set(cuts)].sort((a,b)=>a-b),at=t=>[a[0]+dx*t,a[1]+dz*t];
   for(let i=1;i<sorted.length;i++){
    const A=at(sorted[i-1]),B=at(sorted[i]),[x,z]=at((sorted[i-1]+sorted[i])*.5);
    if(x<left||x>=right||z<north||z>=south)continue;
    const p=([x,z],level)=>[x,(base(x,z)??0)+level*s.rise,z];
    for(let j=0;j<3;j++)put([p(A,bands[j]),p(A,bands[j+1]),p(B,bands[j+1]),p(B,bands[j])],n,colors[j],11);
   }
  }
 }
 return {inside,grade,face,emit,wall};
}
