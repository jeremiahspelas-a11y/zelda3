 /* ROM-derived supports: one tested south hop and one reversible stair run. */
 function smithyHeight(x,z){
  const X=x-32, a=SMITHY_MODULE.stairs[0],h=1.16;
  if(X>=a[0]&&X<=a[2]&&z>=a[1]&&z<=a[3])return h*(1-(z-a[1])/(a[3]-a[1]));
  const edge=X<7.8?9.65:X<11.75?9.65+(X-7.8)*.637:X<21.1?12.16:Math.max(9.25,12.16-(X-21.1)*.57);
  const top=h*(1-smooth((z-edge)/2.38))*smooth((X-.37)/1.30)*(1-smooth((X-26.65)/2.2));
  // Door of the cave is at the toe of the cliff, not on the upper walk.
  const cave=(1-smooth((Math.abs(X-17.0)-.47)/.57))*smooth((z-13.16)/.91);
  const tx=Math.max(0,Math.min(63,Math.floor(X*2))),tz=Math.max(0,Math.min(63,Math.floor(z*2)));
  const k=SMITHY_BITS[tz*64+tx];
  return k===8?-.49:k===9?-.18:top*(1-cave);
 }
 let heldSmithyLedge=null;
 function smithyTransition(s,p,x,z,dx,dz){
  const ix=x-s.ox,iz=z-s.oz,prevZ=p.z-s.oz,y=p.y;
  // Keep the original rock face out of ordinary walking; exact 0x22 stair tiles are separate.
  const cliff=ix>=15&&ix<20.9&&iz>=12.48&&iz<14.83;
  const upper=y>.65&&prevZ<=12.51;
  if(!cliff||(ix>16.52&&ix<17.47&&iz>=13.64&&y<.26)){heldSmithyLedge=null;return null;}
  const marked=tile(s,x,Math.max(z,s.oz+12.51))===0x29;
  if(upper&&marked&&dz>0&&Math.abs(dz)>Math.abs(dx)*1.7){
   const now=performance.now(),key=Math.floor(ix*2);
   if(!heldSmithyLedge||heldSmithyLedge.key!==key)heldSmithyLedge={key,since:now,last:now};
   else heldSmithyLedge.last=now;
   if(now-heldSmithyLedge.since<315)return {...p,reason:'Hold forward to hop down'};
   // Real grid checks all around the landing point; never land on the pit,
   // wall, or under the elevated roof. Enable only the tested west lip.
   const land=ix>=15.04&&ix<15.97?free(s,x,s.oz+15.27,.155):null;
   if(land&&land.y<y-.35){heldSmithyLedge=null;return {...land,reason:'',drop:{fromY:y,t0:now}};}
  }
  return {...p,reason:'Rock face · use the stairs'};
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
  const [cx,cz]=SMITHY_MODULE.cave.door,x=s.ox+cx,z=s.oz+cz;
  const ground=smithyHeight(x,z+.32),rock=[.45,.42,.34],cap=[.50,.47,.39],inside=[.113,.10,.089];
  // An actual recessed arch leading to the old cave portal, at the base of the rock face.
  const P=(a,r,Z)=>[x+Math.cos(a)*r,ground+.73+Math.sin(a)*r*1.04,Z];
  const back=z-.27,front=z+.072;
  box(x-.61,back,.20,front-back,.76,rock,ground);
  box(x+.41,back,.20,front-back,.76,rock,ground);
  box(x-.42,back-.013,.84,.016,.75,inside,ground);
  for(let i=0;i<14;i++){
   const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
   put([P(a,.61,front),P(b,.61,front),P(b,.41,front),P(a,.41,front)],[0,0,1],cap,11);
   put([P(a,.41,front),P(b,.41,front),P(b,.41,back),P(a,.41,back)],[0,-1,0],rock,11);
   const apex=[x,ground+.73,back-.013];
   for (const q of [apex,P(a,.411,back-.013),P(b,.411,back-.013)])v.push(...q,...inside,0,0,0,1);
  }
  for(const [L,T,R,B] of SMITHY_MODULE.pits.map(p=>p.box)){
   const x=s.ox+L,z=s.oz+T,u=s.ox+R,w=s.oz+B;
   const y=smithyHeight(x,z);
   const c=[.56,.58,.49],d=[.112,.12,.12];
   box(x-.12,z-.12,R-L+.24,.128,.14,c,y-.02);
   box(x-.12,w,R-L+.24,.128,.14,c,y-.02);
   box(x-.12,z,.128,B-T,.14,c,y-.02);
   box(u,z,.128,B-T,.14,c,y-.02);
   put([[x,y+.005,z],[x,y+.005,w],[u,y+.005,w],[u,y+.005,z]],[0,1,0],d);
  }
 }
