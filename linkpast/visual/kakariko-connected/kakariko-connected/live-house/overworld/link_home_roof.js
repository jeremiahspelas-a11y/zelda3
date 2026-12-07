// Shorten the follow rig only on the approach to the open doorway and
// within its room. Input heading and Link's world position stay untouched.
function linkHomeRoofCamera(room,actor,outdoor,pitch,yaw,on){
 if(!on)return {eye:outdoor,pitch,blend:0};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const p=linkHomePlan(room);
 if(actor.x<p.L||actor.x>p.R||actor.z<p.N||actor.z>room.door+1.48)
  return {eye:outdoor,pitch,blend:0};
 const approach=clamp((room.door+1.42-actor.z)/1.37,0,1);
 const lateral=actor.z<=room.door?1:clamp((1.18-Math.abs(actor.x-room.x))/.47,0,1);
 const u=Math.min(approach,lateral),f=u*u*(3-2*u);
 const indoor={
  x:clamp(actor.x+Math.sin(yaw)*.72+Math.cos(yaw)*.12,p.L+.14,p.R-.14),
  y:room.y+.99,
  z:clamp(actor.z+Math.cos(yaw)*.72-Math.sin(yaw)*.12,p.N+.14,room.door-.11)
 };
 return {eye:{x:outdoor.x+(indoor.x-outdoor.x)*f,y:outdoor.y+(indoor.y-outdoor.y)*f,
              z:outdoor.z+(indoor.z-outdoor.z)*f},
         pitch:clamp(pitch+.52*f,-1.23,1.28),blend:f};
}
function linkHomeRoofCut(room,actor,eye,inside,angle,mode,cutaway){
 if(inside&&mode!=='map'&&mode!=='fly'&&!cutaway)return null;
 return linkHomeCutaway(room,actor,eye,inside,angle,mode);
}
// Fireplace veneer and all combustibles reserve separate volumes. Measure the
// reveal from the face of the masonry, not merely the flue's smaller bore.
function linkHomeRoofChimneyClearance(room){
 const h=linkHomeHearth(room);
 return [h.l-.155,h.r+.155,h.rear-.12,h.inner+.40];
}
// The inside is offset from the actual curved hip, not a flat ceiling proxy.
function buildLinkHomeRoof(room,front,roof,paint,face,block){
 const {x0:L,x1:R,back:N}=room,F=front,w=R-L,d=F-N;
 const rgb=(r,g,b)=>[r/255,g/255,b/255],wood=rgb(140,107,66),beam=rgb(102,73,44),peg=rgb(173,132,99);
 const tint=(c,t)=>c.map(x=>Math.min(1,x*t));
 const h=linkHomeHearth(room),flue=[h.x-.25,h.x+.25,h.rear+.049,h.inner-.175];
 const shaft=linkHomeRoofChimneyClearance(room);
 const rows=9,inset=.13,rise=1.53;
 const contour=(i,offset=0)=>{
  const t=i/rows,g=.83*t+.17*t*t,a=w*.17*g,b=d*.26*g,y=roof+rise*Math.sin(t*Math.PI*.48)-offset;
  return [[L+a,y,N+b],[R-a,y,N+b],[R-a,y,F-b],[L+a,y,F-b]];
 };
 // Split a facet against the shaft footprint. Disjoint leftover polygons
 // preserve the real roof pitch on either side of the chimney attachment.
 function half(q,dim,k,sgn){
  const result=[];
  for(let i=0;i<q.length;i++){
   const a=q[i],b=q[(i+1)%q.length],A=sgn*(a[dim]-k),B=sgn*(b[dim]-k);
   if(A>=0)result.push(a);
   if((A>=0)!==(B>=0))result.push(a.map((x,n)=>x+(b[n]-x)*A/(A-B)));
  }
  return result;
 }
 function clipped(q,col,m){
  const [l,r,n,f]=flue;
  for(const [i,k,sign] of [[0,l,1],[0,r,-1],[2,n,1],[2,f,-1]]){
   if(q.length<3)return;
   const out=half(q,i,k,-sign);
   for(let j=1;j+1<out.length;j++)face(out[0],out[j],out[j+1],out[j+1],col,m);
   q=half(q,i,k,sign);
  }
 }
 for(let i=0;i<rows;i++){
  const a=contour(i),b=contour(i+1),p=contour(i,inset),q=contour(i+1,inset);
  for(let j=0;j<4;j++){
   const k=(j+1)%4;
   clipped([a[j],b[j],b[k],a[k]],tint(paint,i%2?.99:.94),3.25);
   clipped([p[k],q[k],q[j],p[j]],tint(wood,.82+(i%3)*.065),60);
  }
 }
 const top=contour(rows),under=contour(rows,inset);
 clipped([...top].reverse(),tint(paint,1.05),3.25);
 clipped(under,tint(wood,.89),60);
 const rim=contour(0),soffit=contour(0,inset);
 for(let j=0;j<4;j++){
  const k=(j+1)%4;
  clipped([rim[j],rim[k],soffit[k],soffit[j]],tint(wood,.82),60);
 }
 // Plate timbers sit on the perimeter walls. Front eave and cross ties
 // are actual solid joinery, not painted looking-up detail.
 const e=roof-.158,cap=roof-.044,ww=.125;
 function fittedBlock(l,r,n,f,b,t,col){
  if(r<=l||f<=n||t<=b)return;
  if(f<=shaft[2]||n>=shaft[3]||r<=shaft[0]||l>=shaft[1])block(l,r,b,t,n,f,col,61);
  else{
   if(l<shaft[0])block(l,shaft[0],b,t,n,f,col,61);
   if(r>shaft[1])block(shaft[1],r,b,t,n,f,col,61);
   const a=Math.max(l,shaft[0]),c=Math.min(r,shaft[1]);
   if(n<shaft[2])block(a,c,b,t,n,shaft[2],col,61);
   if(f>shaft[3])block(a,c,b,t,shaft[3],f,col,61);
  }
 }
 for(const z of [N+.196,F-.204])
  fittedBlock(L+.175,R-.175,z-ww*.5,z+ww*.5,e,cap,beam);
 for(const x of [L+.214,R-.214])
  fittedBlock(x-ww*.5,x+ww*.5,N+.258,F-.266,e,cap,beam);
 // Rectangular prism following one pitched rafter segment.
 function timber(a,b,t=.10){
  const pad=t*.8;
  if(Math.min(a[0],b[0])-pad<shaft[1]&&Math.max(a[0],b[0])+pad>shaft[0]&&
     Math.min(a[2],b[2])-pad<shaft[3]&&Math.max(a[2],b[2])+pad>shaft[2])return;
  const u=b.map((v,i)=>v-a[i]),d=Math.hypot(...u)||1;for(let i=0;i<3;i++)u[i]/=d;
  const q=[u[2],0,-u[0]],Q=Math.hypot(...q)||1;for(let i=0;i<3;i++)q[i]/=Q;
  const v=[q[1]*u[2]-q[2]*u[1],q[2]*u[0]-q[0]*u[2],q[0]*u[1]-q[1]*u[0]];
  const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,k])=>p.map((v0,i)=>v0+t*(q[i]*s+v[i]*k)*.5));
  const A=ring(a),B=ring(b);
  for(let j=0;j<4;j++){const k=(j+1)%4;face(A[k],A[j],B[j],B[k],tint(beam,.88+j*.06),61);}
  face(A[0],A[1],A[2],A[3],peg,61);face(B[3],B[2],B[1],B[0],peg,61);
 }
 const z1=N+.23,z2=F-.23;
 const leftEdge=shaft[0]-.22,rightEdge=shaft[1]+.20;
 // Carry the load beside the masonry, not across its face. The companion
 // trimmers form doubled members, seated on the plates at both ends.
 const tracks=[L+1.18,L+2.40,leftEdge-.15,leftEdge,rightEdge,rightEdge+.14];
 function soffitHeight(x,z){
  const g=i=>.83*i/9+.17*(i/9)**2;
  const u=Math.max(0,Math.min(1,(x-L-.058)/(w*.17),(R-x-.058)/(w*.17),(z-N-.058)/(d*.26),(F-z-.058)/(d*.26)));
  let j=0;while(j<8&&g(j+1)<u)j++;
  const a=contour(j,inset)[0][1],b=contour(j+1,inset)[0][1];
  return a+(b-a)*(u-g(j))/(g(j+1)-g(j));
 }
 for(const x of tracks){
  fittedBlock(x-.062,x+.062,z1,z2,cap,cap+.112,beam);
  for(const side of [1,-1]){
   const north=side===1;
   for(let i=0;i<rows;i++){
    const a=contour(i,inset+.136),b=contour(i+1,inset+.136);
    const get=q=>{
     const zz=q[north?0:3][2]+side*.013;
     return [x,Math.min(q[0][1],soffitHeight(x,zz)-.067),zz];
    };
    timber(get(a),get(b),.086);
   }
  }
 }
 // Hip rafters follow the corner diagonals; their top ends bear on purlins.
 for(let j=0;j<4;j++){
  for(let i=0;i<rows;i++)timber(contour(i,inset+.214)[j],contour(i+1,inset+.214)[j],.098);
 }
 const [north,south]=[under[0][2]+.075,under[3][2]-.075],midLo=under[0][0],midHi=under[1][0];
 fittedBlock(midLo,leftEdge-.06,north-.057,north+.057,under[0][1]-.142,under[0][1]-.082,beam);
 fittedBlock(rightEdge+.06,midHi,north-.057,north+.057,under[0][1]-.142,under[0][1]-.082,beam);
 fittedBlock(midLo,midHi,south-.057,south+.057,under[0][1]-.142,under[0][1]-.082,beam);
}
