 /* ROM-derived supports: one tested south hop and one reversible stair run. */
 function smithyFaceZ(){return 12.5;}
 function smithyFaceWeight(X){return smooth((X-10.5)/1.5)*(1-smooth((X-21)/1.5));}
 function smithyHeight(x,z,bankSide){
  const X=x-32,a=SMITHY_MODULE.stairs[0],h=1.16;
  if(X>=a[0]&&X<=a[2]&&z>=a[1]&&z<=a[3])return h*(1-(z-a[1])/(a[3]-a[1]));
  const edge=X<7.8?9.65:X<11.75?9.65+(X-7.8)*.637:X<21.1?12.16:Math.max(9.25,12.16-(X-21.1)*.57);
  const crest=h*smooth((X-.37)/1.30)*(1-smooth((X-26.65)/2.2));
  const weight=smithyFaceWeight(X),above=bankSide??z<smithyFaceZ();
  const top=crest*((1-weight)*(1-smooth((z-edge)/2.38))+weight*Number(above));
  const tx=Math.max(0,Math.min(63,Math.floor(X*2))),tz=Math.max(0,Math.min(63,Math.floor(z*2)));
  const k=SMITHY_BITS[tz*64+tx];
  return k===8?-.49:k===9?-.18:top;
 }
 function smithyShaft(s,x,z){
  return SMITHY_MODULE.pits.some(({box:[l,t,r,b]})=>x>s.ox+l+1e-7&&x<s.ox+r-1e-7&&z>s.oz+t+1e-7&&z<s.oz+b-1e-7);
 }
 function smithyPortalStep(s,p,x,z){
  const X=x-s.ox,Z=z-s.oz,[cx]=SMITHY_MODULE.cave.door;
  if(Math.abs(X-cx)<.40&&Z>=11.7&&Z<15.00&&p.y<.30){
   return {x,z,y:0,smithyPortal:Z<12.02?17:null,reason:''};
  }
  const {box:[l,t,r,b]}=SMITHY_MODULE.pits[0],a=.16;
  if(X>l+a&&X<r-a&&Z>t+a&&Z<b-a&&p.y<.30)return {x,z,y:0,smithyPortal:126,reason:''};
  // The rim is traversable on the way into its physical opening, not a solid cap.
  if(X>l-.24&&X<r+.24&&Z>t-.24&&Z<b+.24&&p.y<.30)return {x,z,y:0,reason:''};
  return null;
 }
 // Area-owned projected dirt tiles are the face in the 2.5D view,
 // not a corridor-width invisible blocker on the lower 3D ground.
 function smithyFaceRun(X){
  return (X>=12&&X<13)||(X>=15&&X<21);
 }
 function smithyProjectedFace(s,x,z,k){
  const X=x-s.ox,Z=z-s.oz;
  if(s.type!=='area'||s.id!==34||!smithyFaceRun(X))return false;
  const lip=smithyFaceZ(),toe=Z>=lip&&Z<15&&(k===0x29||k===1||k===2);
  // The top half-tile east of the fence is the original drawn rock
  // crown. Our 3D turf covers it up to the top edge, not the fence row.
  const crown=X>=19.5&&Z>=lip-.5&&Z<lip&&k===1;
  return toe||crown;
 }
 let heldSmithyLedge=null;
 function smithyTransition(s,p,x,z,dx,dz){
  const ix=x-s.ox,iz=z-s.oz,prevZ=p.z-s.oz,y=p.y,lip=smithyFaceZ();
  // Low ground remains walkable up to Link's normal body clearance.
  // On the upper side the same Z is the end of the walking surface.
  if(!smithyFaceRun(ix)){heldSmithyLedge=null;return null;}
  const upper=y>.65&&prevZ<=lip;
  if(upper&&iz<lip){if(iz<lip-.08)heldSmithyLedge=null;return null;}
  if(!upper&&iz>=lip+.16){heldSmithyLedge=null;return null;}
  if(!upper&&prevZ<lip)return null;
  const at=p.z-s.oz;
  const stop=upper?lip-.012:lip+.16;
  const q=upper&&at<stop||!upper&&at>stop?{...p,z:s.oz+stop}:p;
  const marked=ix>=15.04&&ix<15.97&&tile(s,x,s.oz+lip+.01)===0x29;
  if(upper&&marked&&dz>0&&Math.abs(dz)>Math.abs(dx)*1.7){
   const now=performance.now(),key=Math.floor(ix*2);
   if(!heldSmithyLedge||heldSmithyLedge.key!==key)heldSmithyLedge={key,since:now,last:now};
   else heldSmithyLedge.last=now;
   if(now-heldSmithyLedge.since<315)return {...q,reason:'Hold forward to hop down'};
   // Keep the original tested hop and landing; no extra shortcuts.
   const land=free(s,x,s.oz+15.27,.155);
   if(land&&land.y<y-.35){heldSmithyLedge=null;return {...land,reason:'',drop:{fromY:y,t0:now}};}
  }
  return {...q,reason:'Rock face · use the stairs'};
 }
 function enterSmithyOpening(next,m,dt){
  const p=CONNECTED_WORLD.portals.find(p=>p.id===next.smithyPortal);
  if(!p)return false;
  if(!p.hole)return enter(p);
  const [l,t,r,b]=SMITHY_MODULE.pits[0].box,ox=scene.ox,oz=scene.oz;
  const f={smithy:p.id,x:next.x,z:next.z,y:walker.y,vx:m.dx/dt,vz:m.dz/dt,age:0,duration:.34,rim:[ox+l+.16,oz+t+.16,ox+r-.16,oz+b-.16]};
  walker={...next,drop:f};linkMoving=false;rollingUntil=0;touchActor?.cancelAction();
  return true;
 }
 function tickSmithyShaft(f,dt){
  const age=f.age+dt,p=CONNECTED_WORLD.portals.find(p=>p.id===f.smithy);
  if(age>=f.duration){const ok=enter(p);if(!ok)walker={...walker,drop:null};touchActor?.land();return true;}
  const [l,t,r,b]=f.rim,x=Math.max(l,Math.min(r,f.x+f.vx*age)),z=Math.max(t,Math.min(b,f.z+f.vz*age));
  walker={x,z,y:f.y-11*age*age,drop:{...f,age}};
  updateGroundCamera();refresh();dirty=true;return true;
 }
 function smithyRavine(s,v,put,box){
  if(s.id!==34)return;
  // Actual 8×8 water cells from the decoded behavior table, not blue-colored grass.
  const water=[.17,.37,.45];
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const a=s.grid[j*64+i];if(a!==8&&a!==9)continue;
   const x=s.ox+i*.5,z=s.oz+j*.5,y=-.20;
   put([[x,y,z],[x,y,z+.5],[x+.5,y,z+.5],[x+.5,y,z]],[0,1,0],water,6);
  }
  const [l,t,u,w]=SMITHY_MODULE.stairs[0],X=(l+u)/2,Z=(t+w)/2;
  for(let i=0;i<12;i++){
   const x=s.ox+X,z=s.oz+t+(w-t)*i/12,y=smithyHeight(x,z);
   box(x-.487,z-.008,.974,.260,.139,[.57,.53,.44],y-.108);
   box(x-.490,z+.196,.98,.053,.036,[.66,.62,.53],y-.004);
  }
  for(const x of [s.ox+l-.047,s.ox+u-.092]){
   const W=.136,z=s.oz+t,v=s.oz+w;
   const P=(k,zz,extra)=>[k,smithyHeight(s.ox+X,zz)+extra,zz],c=[.49,.51,.46];
   put([P(x,z,.116),P(x,v,.116),P(x+W,v,.116),P(x+W,z,.116)],[0,1,0],c,11);
   put([P(x,z,-.055),P(x,v,-.055),P(x,v,.116),P(x,z,.116)],[-1,0,0],c,11);
   put([P(x+W,z,-.055),P(x+W,z,.116),P(x+W,v,.116),P(x+W,v,-.055)],[1,0,0],c,11);
  }
  const [cx]=SMITHY_MODULE.cave.door,x=s.ox+cx,z=s.oz+smithyFaceZ();
  const rock=[.48,.411,.318],cap=[.57,.489,.385],inside=[.19,.154,.117];
  const H=1.138, floor=-.022,spring=.76,half=.55,rise=.32,back=z-1.18;
  const face=(a,b)=>{const A=s.ox+a,B=s.ox+b,hi=Q=>smithyLocalHeight(Q,z,true)-.022,lo=Q=>smithyLocalHeight(Q,z,false)-.022;
   put([[A,lo(A),z],[B,lo(B),z],[B,hi(B),z],[A,hi(A),z]],[0,0,1],rock,11);
  };
  let spans=[[10.5,13.5],[14.5,cx-half],[cx+half,22.5]];
  for(const [l,r] of spans){
   // Use the same half-unit vertices as the upper and lower terrain.
   // Only split further at the two exact sides of the cave opening.
   const limits=[l];for(let u=(Math.floor(l*2)+1)/2;u<r-1e-9;u+=.5)limits.push(u);
   limits.push(r);for(let j=1;j<limits.length;j++)face(limits[j-1],limits[j]);
  }
  // Open portal: real floor, sidewalls, barrel vault; no exterior back-card.
  const arch=(t,Z)=>[x+Math.cos(t)*half,spring+Math.sin(t)*rise,Z];
  for(let i=0;i<18;i++){
   const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
   const A=arch(a,z),B=arch(b,z),m=(a+b)/2;
   put([B,A,[A[0],H,z],[B[0],H,z]],[0,0,1],cap,11);
   put([A,B,arch(b,back),arch(a,back)],[-Math.cos(m),-Math.sin(m),0],inside,11);
  }
  put([[x-half,floor,back],[x-half,floor,z],[x+half,floor,z],[x+half,floor,back]],[0,1,0],inside,11);
  for(const d of [-1,1]){
   const X=x+d*half;
   const q=[[X,floor,back],[X,floor,z],[X,spring,z],[X,spring,back]];
   put(d>0?q:[q[1],q[0],q[3],q[2]],[-d,0,0],inside,11);
  }
  const center=[x,spring,back]; // Darkness belongs behind the playable threshold.
  for(let i=0;i<18;i++)for(const q of [center,arch(i*Math.PI/18,back),arch((i+1)*Math.PI/18,back)])v.push(...q,.075,.063,.052,11,0,0,1);
  put([[x-half,floor,back],[x+half,floor,back],[x+half,spring,back],[x-half,spring,back]],[0,0,1],[.075,.063,.052],11);
  for(const {box:[L,T,R,B]} of SMITHY_MODULE.pits){
   const x=s.ox+L,z=s.oz+T,u=s.ox+R,w=s.oz+B,y=smithyHeight(x,z)-.021;
   const c=[.54,.51,.43],d=[.265,.226,.182],depth=2.1;
   const r=.12;
   box(x-r,z-r,R-L+2*r,r,.135,c,y);
   box(x-r,w,R-L+2*r,r,.135,c,y);
   box(x-r,z,r,B-T,.135,c,y);box(u,z,r,B-T,.135,c,y);
   const A=[x,z],B0=[x,w],C=[u,w],D=[u,z];
   for(const [a,b,n] of [[A,B0,[1,0,0]],[B0,C,[0,0,-1]],[C,D,[-1,0,0]],[D,A,[0,0,1]]])
    put([[b[0],y,b[1]],[a[0],y,a[1]],[a[0],y-depth,a[1]],[b[0],y-depth,b[1]]],n,d,11);
   put([[x,y-depth,z],[x,y-depth,w],[u,y-depth,w],[u,y-depth,z]],[0,1,0],[.07,.055,.043],11);
  }
 }
