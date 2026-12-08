// Shared-plane fit for the two reciprocal side doors of r97.
// Native E10/W4 are the same doorway (regular door plus BG-layer change).
// Coordinate frame: 16 pixel units per world unit. The last interior tile
// and the first interior tile touch directly at x=72 / x=440, z=248..280.
const CASTLE_WING_PLAN=Object.freeze([
 {id:96,dx:-368,doorX:440,name:'West Wing',
  ring:[[360,88],[408,88],[408,240],[440,240],[440,296],[408,296],[408,336],[360,336]],
  carpets:[[368,96,400,280],[400,248,440,280]],
  portals:[[384,88],[384,336]],stair:[384,325],lights:[[371,315],[397,315]]},
 {id:98,dx:368,doorX:72,name:'East Wing',
  ring:[[104,88],[152,88],[152,160],[312,160],[312,304],[264,304],[264,296],[152,296],
        [152,336],[104,336],[104,296],[72,296],[72,232],[104,232]],
  carpets:[[112,96,144,272],[72,248,112,280]],
  portals:[[128,88],[288,160]],stair:[288,165],lights:[[272,174],[304,174]]},
]);
const CASTLE_DOORWAY_PX=[248,280];
const castleRingAt=(ring,x,z)=>{
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
 }
 return hit;
};
function castleWingAt(s,x,z){
 const px=(x-s.ox)*16,pz=(z-s.oz)*16;
 return CASTLE_WING_PLAN.find(w=>castleRingAt(w.ring,px-w.dx,pz))??null;
}
function castleSharedDoorAt(s,x,z,r=0){
 const zpx=(z-s.oz)*16;
 return zpx>CASTLE_DOORWAY_PX[0]+r*16 && zpx<CASTLE_DOORWAY_PX[1]-r*16 &&
  [72,440].some(v=>Math.abs((x-s.ox)*16-v)<(r+.23)*16);
}
// Use the collision footprint of the eight modeled fixtures, not the
// alternate-layer sprite bytes that can create a second invisible obstacle.
function castleCentralFixtureAt(s,x,z){
 const u=(x-s.ox)*16,v=(z-s.oz)*16;
 if(v>235&&v<247&&CENTRAL_HALL_FIXTURES.plinths.some(p=>Math.abs(u-p)<6))return true;
 return v>267&&v<278&&CENTRAL_HALL_FIXTURES.statues.some(p=>Math.abs(u-p)<6);
}
function castleJoinedFloor(s,x,z,blocked,r=.16){
 const good=(x,z)=>{
  const u=(x-s.ox)*16,v=(z-s.oz)*16;
  if((Math.abs(u-72)<.01||Math.abs(u-440)<.01)&&v>248&&v<280)return true;
  const wing=castleWingAt(s,x,z);
  if(wing){
   // Unbuilt up/down paths terminate at the modeled stair noses, not void.
   if(wing.stair&&Math.hypot(u-wing.dx-wing.stair[0],v-wing.stair[1])<7)return false;
   // The shared plane has a wall above and below its registered door opening.
   return v>248&&v<280||Math.abs(u-wing.dx-wing.doorX)>7;
  }
  if(!centralHallFloor(s,x,z))return false;
  return v>248&&v<280&&[72,440].some(t=>Math.abs(u-t)<7)||!blocked(x,z);
 };
 return [[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([dx,dz])=>{
  const u=(x+dx-s.ox)*16,v=(z+dz-s.oz)*16;
  const x0=(x-s.ox)*16;
  if((x0<72)!==(u<72)||(x0>=440)!==(u>=440))
   if(v<=248||v>=280)return false;
  return good(x+dx,z+dz);
 });
}
function castleCeilingMesh(s,ring,put,shift=0){
 const edge=[];for(let i=0;i<ring.length;i++)edge.push([ring[i],ring[(i+1)%ring.length]]);
 const clearance=(x,z)=>Math.min(...edge.map(([a,b])=>{
  const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)));
  return Math.hypot(x-a[0]-u*t,z-a[1]-v*t);
 }));
 const y=(x,z)=>2.67+.97*Math.sqrt(Math.min(1,clearance(x,z)/40));
 const northEdge=Math.min(...ring.map(a=>a[1]));
 const ribDip=z=>.054*Math.max(0,1-Math.abs(((z-northEdge)%24)-12)/4);
 const pos=([x,z],extra)=>[s.ox+(x+shift)/16,y(x,z)+extra-(extra>0?0:ribDip(z)),s.oz+z/16];
 // Every orthogonal source edge is a tile edge. Central's two diagonal
 // wall bases are clipped exactly, so the vault never projects through them.
 const clip=(poly,f)=>{
  const out=[];for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],u=f(...a),v=f(...b);
   if(u>=0)out.push(a);
   if((u>=0)!==(v>=0)){const t=u/(u-v);out.push(a.map((x,j)=>x+(b[j]-x)*t));}
  }return out;
 };
 const bounds=[0,1].map(k=>[Math.min(...ring.map(p=>p[k])),Math.max(...ring.map(p=>p[k]))]);
 function tri(a,b,c,bias,color,k){
  const ord=bias>0?[a,b,c]:[a,c,b],p=ord.map(q=>pos(q,bias));
  const u=p[1].map((x,i)=>x-p[0][i]),v=p[2].map((x,i)=>x-p[0][i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const l=Math.hypot(...n);if(l>1.e-8)put([p[0],p[1],p[2],p[2]],n.map(x=>x/l),color,k);
 }
 const [lo,hi]=bounds[0],[north,south]=bounds[1];
 const ticks=(k,a,b)=>[...new Set([...ring.map(p=>p[k]),...Array.from({length:Math.ceil((b-a)/8)},(_,i)=>a+i*8)])].sort((a,b)=>a-b);
 const X=ticks(0,lo,hi),Z=ticks(1,north,south);
 for(let k=0;k+1<Z.length;k++)for(let i=0;i+1<X.length;i++){
  const x=X[i],z=Z[k],xr=X[i+1],zf=Z[k+1];
  let poly=[[x,z],[x,zf],[xr,zf],[xr,z]];
  if(ring===CENTRAL_FLOOR_RING&&z>=300&&z<328){
   poly=clip(poly,(x,z)=>x-z+228);poly=clip(poly,(x,z)=>740-x-z);
  }
  if(!poly.length)continue;
  const center=poly.reduce(([x,z],[a,b])=>[x+a/poly.length,z+b/poly.length],[0,0]);
  if(!castleRingAt(ring,...center))continue;
  const rib=((z-north)%24)===8;
  for(let j=1;j+1<poly.length;j++){
   tri(poly[0],poly[j],poly[j+1],0,rib?[.50,.433,.315]:[.405,.385,.296],194);
   tri(poly[0],poly[j],poly[j+1],.113,[.30,.303,.32],194);
  }
 }
 // Masonry webs close the two skins around the outside silhouette.
 for(const [a,b] of edge){
  if(shift&&a[0]===(shift<0?440:72)&&b[0]===a[0])continue; // shared wall skin exists in Central
  const n=[b[1]-a[1],0,a[0]-b[0]],l=Math.hypot(...n);
  put([pos(b,0),pos(a,0),pos(a,.113),pos(b,.113)],n.map(x=>x/l),[.40,.365,.286],193);
 }
}
function emitCastleWings(s,put){
 for(const wing of CASTLE_WING_PLAN){
  const at=(x,y,z)=>[s.ox+(x+wing.dx)/16,y,s.oz+z/16];
  const q=(p,n,col,k=193)=>put(p.map(a=>at(...a)),n,col,k);
  const slate=[.218,.338,.361],wall=[.357,.326,.252],cap=[.48,.412,.30],carpet=[.37,.104,.090];
  const deck=(x,z,w,d,y,c,k)=>q([[x,y,z],[x,y,d],[w,y,d],[w,y,z]],[0,1,0],c,k);
  let fromZ=Math.min(...wing.ring.map(p=>p[1])),endZ=Math.max(...wing.ring.map(p=>p[1]));
  for(let z=fromZ;z<endZ;z+=4){
   let run=null;
   for(let x=64;x<=448;x+=4){
    const good=castleRingAt(wing.ring,x+2,z+2);
    if(good&&run===null)run=x;
    if(!good&&run!==null){deck(run,z,x,z+4,-.018,slate,192);run=null;}
   }
  }
  for(const [x,z,r,d] of wing.carpets){
   deck(x,z,r,d,-.009,carpet,5);
   deck(x,z,x+1,d,-.007,[.54,.31,.133],5);
   deck(r-1,z,r,d,-.007,[.54,.31,.133],5);
  }
  function walls(a,b,h0,h1,c=wall,t=4){
   if(a[0]===b[0]&&a[1]===b[1])return;
   const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),u=-dz/l,v=dx/l;
   const p=([x,z],y,n=0)=>[x+u*n,y,z+v*n];
   q([p(a,h0),p(b,h0),p(b,h1),p(a,h1)],[u,0,v],c);
   q([p(b,h0,-t),p(a,h0,-t),p(a,h1,-t),p(b,h1,-t)],[-u,0,-v],c);
   q([p(a,h1,-t),p(a,h1),p(b,h1),p(b,h1,-t)],[0,1,0],c);
  }
  const panel=(a,b)=>{walls(a,b,0,2.67);walls(a,b,0,.20,[.30,.258,.18],5);walls(a,b,2.53,2.67,cap,5);};
  for(let i=0;i<wing.ring.length;i++){
   const a=wing.ring[i],b=wing.ring[(i+1)%wing.ring.length];
   // The entire partition is emitted once, by the central ring.
   if(a[0]===wing.doorX&&b[0]===wing.doorX)continue;
   panel(a,b);
  }
  // Retain the upstream stair clue as blocked stonework pending the
  // verified destination floor; it does not become an invented passage.
  if(wing.stair){
   const [x,z]=wing.stair,dir=wing.id===96?1:-1;
   for(let i=0;i<4;i++){
    const a=z+dir*i*2,b=a+dir*2;
    deck(x-6,Math.min(a,b),x+6,Math.max(a,b),.075*(i+1),cap,45);
    q([[x-6,0,a],[x+6,0,a],[x+6,.075*(i+1),a],[x-6,.075*(i+1),a]],[0,0,-dir],cap);
   }
  }
  for(const [x,z] of wing.lights){
   const torch=[.80,.454,.147];
   deck(x-2,yClamp(z-2,wing),x+2,yClamp(z+2,wing),.06,cap,45);
   q([[x-.7,.15,z],[x+.7,.15,z],[x+.65,.88,z],[x-.65,.88,z]],[0,0,1],[.35,.22,.115],45);
   q([[x-.9,.85,z],[x+.9,.85,z+.4],[x+.40,1.07,z],[x-.35,1.11,z]],[0,.35,.94],torch,0);
  }
 }
 function yClamp(x,w){return Math.max(Math.min(...w.ring.map(p=>p[1])),Math.min(Math.max(...w.ring.map(p=>p[1])),x));}
}
