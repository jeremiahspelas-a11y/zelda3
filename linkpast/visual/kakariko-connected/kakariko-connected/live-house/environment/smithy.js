 /* ROM-derived supports: one tested south hop and one reversible stair run. */
 // The source toe is where the cliff meets the lower turf. The rows
 // north of it that draw the cliff face belong to the upper platform in 3D.
 function smithyFaceZ(){return SMITHY_MODULE.cliff.toe;}
 function smithyStairGrade(z){
  const [,a,,b]=SMITHY_MODULE.stairs[0];return 1.16*(1-smoothClamp((z-a)/(b-a)));
 }
 function smoothClamp(t){return Math.max(0,Math.min(1,t));}
 function smithyProfileAt(x,line){
  for(let i=1;i<line.length;i++){
   const [a,z]=line[i-1],[b,Z]=line[i];
   if(x<=b||i===line.length-1){const slope=(Z-z)/(b-a);return [z+(Math.max(a,Math.min(b,x))-a)*slope,slope];}
  }
 }
 function smithyToeAt(x){return smithyProfileAt(x,SMITHY_MODULE.cliff.toeLine)[0];}
 function smithyFaceWeight(X){return smooth((X-8)/.75)*(1-smooth((X-26.5)/.75));}
 function smithyHeight(x,z,bankSide,stairSide){
  const X=x-32,a=SMITHY_MODULE.stairs[0],h=1.16;
  if((stairSide??(X>=a[0]&&X<=a[2]))&&z>=a[1]&&z<=a[3])return smithyStairGrade(z);
  const edge=X<7.8?9.65:X<11.75?9.65+(X-7.8)*.637:X<21.1?12.16:Math.max(9.25,12.16-(X-21.1)*.57);
  const crest=h*smooth((X-.37)/1.30)*(1-smooth((X-26.65)/2.2));
  const weight=smithyFaceWeight(X),above=bankSide??z<smithyToeAt(X);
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
  const toe=smithyFaceZ(),{box:[l,t,r,b]}=SMITHY_MODULE.pits[0],a=.16;
  // Walk off the real vertical plane, not a hidden extension. Trajectory
  // carries Link over the original setback from the cliff to the shaft.
  if(p.y>.65&&X>l+a&&X<r-a&&p.z-s.oz<toe&&Z>=toe&&Z<toe+.09)
   return {x,z,y:p.y,fromCliff:true,smithyPortal:126,reason:''};
  if(Math.abs(X-cx)<.40&&Z>=toe-1.18&&Z<toe+.49&&p.y<.30){
   return {x,z,y:0,smithyPortal:Z<toe-.47?17:null,reason:''};
  }
  if(X>l+a&&X<r-a&&Z>t+a&&Z<b-a&&p.y<.30)return {x,z,y:0,smithyPortal:126,reason:''};
  // The rim is traversable on the way into its physical opening, not a solid cap.
  if(X>l-.24&&X<r+.24&&Z>t-.24&&Z<b+.24&&p.y<.30)return {x,z,y:0,reason:''};
  return null;
 }
 // Area-owned projected dirt tiles are the face in the 2.5D view,
 // not a corridor-width invisible blocker on the lower 3D ground.
 function smithyFaceRun(X){
  return X>=8.45&&X<26.85&&(X<13||X>=15);
 }
 function smithyProjectedFace(s,x,z,k){
  const X=x-s.ox,Z=z-s.oz;
  if(s.type!=='area'||s.id!==34||!smithyFaceRun(X))return false;
  const crest=smithyProfileAt(X,SMITHY_MODULE.cliff.crestLine)[0];
  const cellX=Math.floor(X*2)*.5,cellZ=Math.floor(Z*2)*.5;
  const toe=Math.max(smithyToeAt(cellX),smithyToeAt(cellX+.5));
  // A native half-tile can straddle a diagonal. Release its projected
  // cliff flag on both sides and use the fitted wall instead.
  return cellZ+.5>=crest-.17&&cellZ<toe-1e-8&&(k===1||k===2||k>=0x28&&k<=0x2f||k>=0x10&&k<=0x13||k>=0x18&&k<=0x1b);
 }
 let heldSmithyLedge=null;
 function smithyTransition(s,p,x,z,dx,dz){
  const ix=x-s.ox,iz=z-s.oz,prevZ=p.z-s.oz,y=p.y;
  const [toe,slope]=smithyProfileAt(ix,SMITHY_MODULE.cliff.toeLine),lip=toe;
  const previousToe=smithyToeAt(p.x-s.ox),clearance=.16*Math.hypot(1,slope);
  if(!smithyFaceRun(ix)){heldSmithyLedge=null;return null;}
  const oldTop=smithyLocalHeight(p.x,p.z,true,false),oldLow=smithyLocalHeight(p.x,p.z,false,false);
  if(oldTop-oldLow<.20)return null;
  const upper=y>(oldTop+oldLow)*.5&&prevZ<=previousToe;
  if(upper&&iz<lip){
   if(iz<lip-.08)heldSmithyLedge=null;
   // Lower rim tiles must not stop Link short of the real upper edge.
   if(iz>=toe-.16)return {x,z,y:smithyLocalHeight(x,z,true,false),reason:''};
   return null;
  }
  if(!upper&&iz>=toe+clearance){heldSmithyLedge=null;return null;}
  if(!upper&&prevZ<previousToe)return null;
  const stop=upper?lip-.012:toe+clearance;
  const q=Math.abs(slope)<1e-9&&(upper&&prevZ<stop||!upper&&prevZ>stop)?{...p,z:s.oz+stop}:p;
  const marked=ix>=15.04&&ix<15.97&&tile(s,x,s.oz+SMITHY_MODULE.cliff.projectedCrest+.01)===0x29;
  if(upper&&marked&&dz>0&&Math.abs(dz)>Math.abs(dx)*1.7){
   const now=performance.now(),key=Math.floor(ix*2);
   if(!heldSmithyLedge||heldSmithyLedge.key!==key)heldSmithyLedge={key,since:now,last:now};
   else heldSmithyLedge.last=now;
   if(now-heldSmithyLedge.since<315)return {...q,reason:'Hold forward to hop down'};
   // Keep the original tested hop and landing; no extra shortcuts.
   const land=free(s,x,s.oz+smithyFaceZ()+.27,.155);
   if(land&&land.y<y-.35){heldSmithyLedge=null;return {...land,reason:'',drop:{fromY:y,t0:now}};}
  }
  return {...q,reason:'Rock face · use the stairs'};
 }
 function enterSmithyOpening(next,m,dt){
  const p=CONNECTED_WORLD.portals.find(p=>p.id===next.smithyPortal);
  if(!p)return false;
  if(!p.hole)return enter(p);
  const [l,t,r,b]=SMITHY_MODULE.pits[0].box,ox=scene.ox,oz=scene.oz;
  const f={smithy:p.id,x:next.x,z:next.z,y:walker.y,vx:m.dx/dt,vz:m.dz/dt,age:0,duration:next.fromCliff?.51:.34,approach:!!next.fromCliff,rim:[ox+l+.16,oz+t+.16,ox+r-.16,oz+b-.16]};
  walker={...next,drop:f};linkMoving=false;rollingUntil=0;touchActor?.cancelAction();
  return true;
 }
 function tickSmithyShaft(f,dt){
  const p=CONNECTED_WORLD.portals.find(p=>p.id===f.smithy),[l,t,r,b]=f.rim;
  let elapsed=f.age,approach=f.approach,x=walker.x,z=walker.z,y=walker.y;
  const n=Math.max(1,Math.ceil(dt/.012));
  for(let i=0;i<n;i++){
   elapsed+=dt/n;
   const X=f.x+f.vx*elapsed,Z=f.z+f.vz*elapsed;
   y=f.y-11*elapsed*elapsed;
   if(approach&&X>l&&X<r&&Z>=t&&Z<b&&y>.115)approach=false;
   if(approach){
    if(y<=.115){
     // Slow steps can land in front of the rim instead of snapping into it.
     // The lower approach is still open and uses its own physical trigger.
     const onRim=X>=l-.28&&X<=r+.28&&Z>=t-.28&&Z<t;
     const clear=free(scene,X,Z,.16);
     walker=onRim?{x:X,z:Z,y:.114}:clear??{x,z,y:0};touchActor?.land();
     updateGroundCamera();refresh();dirty=true;return true;
    }
    x=X;z=Z;
   }else{
    if(elapsed>=f.duration){const ok=enter(p);if(!ok)walker={...walker,drop:null};touchActor?.land();return true;}
    x=Math.max(l,Math.min(r,X));z=Math.max(t,Math.min(b,Z));
   }
  }
  walker={x,z,y,drop:{...f,age:elapsed,approach}};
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
  // The source stair stays where it was. After the upper plateau is
  // extended over the projected face, it is cut into the rock with cheeks.
  for(const [X,sign] of [[l,1],[u,-1]])for(let v=t;v<w-1e-7;v+=.5){
   const end=Math.min(v+.5,w),x=s.ox+X;
   const q=[[x,smithyStairGrade(v)-.022,s.oz+v],[x,smithyStairGrade(end)-.022,s.oz+end],
    [x,1.138,s.oz+end],[x,1.138,s.oz+v]];
   put(sign>0?[...q].reverse():q,[sign,0,0],[.51,.43,.33],11);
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
  // Piecewise straight in plan and plumb in elevation. Split at the
  // same grid and profile stations as the top/bottom terrain surfaces.
  const face=(a,b)=>{
   const A=s.ox+a,B=s.ox+b,u=smithyToeAt(a),v=smithyToeAt(b);
   const hi=(X,Z)=>smithyLocalHeight(X,Z,true,false)-.022,lo=(X,Z)=>smithyLocalHeight(X,Z,false,false)-.022;
   const k=Math.hypot(B-A,v-u);
   put([[A,lo(A,u),u],[B,lo(B,v),v],[B,hi(B,v),v],[A,hi(A,u),u]],[(u-v)/k,0,(B-A)/k],rock,11);
  };
  const line=SMITHY_MODULE.cliff.toeLine;
  for(const [l,r] of [[line[0][0],13.5],[14.5,cx-half],[cx+half,line.at(-1)[0]]]){
   const segments=[l,r,...line.map(([X])=>X).filter(X=>X>l&&X<r)].sort((a,b)=>a-b);
   for(let j=1;j<segments.length;j++){
    const a=segments[j-1],b=segments[j],u=smithyToeAt(a),v=smithyToeAt(b);
    const cuts=[a,b];
    for(let X=(Math.floor(a*2)+1)/2;X<b-1e-8;X+=.5)cuts.push(X);
    for(let Z=(Math.floor(Math.min(u,v)*2)+1)/2;Z<Math.max(u,v)-1e-8;Z+=.5){
     const X=a+(Z-u)/(v-u)*(b-a);if(X>a+1e-8&&X<b-1e-8)cuts.push(X);
    }
    cuts.sort((a,b)=>a-b);
    for(let k=1;k<cuts.length;k++)if(cuts[k]-cuts[k-1]>1e-8)face(cuts[k-1],cuts[k]);
   }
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
   const x=s.ox+L,z=s.oz+T,u=s.ox+R,w=s.oz+B,y=smithyLocalHeight(x,z,false)-.021;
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
