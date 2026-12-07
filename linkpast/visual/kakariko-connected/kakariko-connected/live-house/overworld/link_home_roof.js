// The inside is offset from the actual curved hip, not a flat ceiling proxy.
function buildLinkHomeRoof(room,front,roof,paint,face,block){
 const {x0:L,x1:R,back:N}=room,F=front,w=R-L,d=F-N;
 const rgb=(r,g,b)=>[r/255,g/255,b/255],wood=rgb(140,107,66),beam=rgb(102,73,44),peg=rgb(173,132,99);
 const tint=(c,t)=>c.map(x=>Math.min(1,x*t));
 const h=linkHomeHearth(room),flue=[h.x-.213,h.x+.213,h.rear+.061,h.inner-.197];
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
 const e=roof-.202,ww=.125;
 for(const z of [N+.196,F-.204])
  block(L+.175,R-.175,e,e+.123,z-ww*.5,z+ww*.5,beam,60);
 for(const x of [L+.214,R-.214])
  block(x-ww*.5,x+ww*.5,e,e+.123,N+.15,F-.15,beam,60);
 // Rectangular prism following one pitched rafter segment.
 function timber(a,b,t=.10){
  const u=b.map((v,i)=>v-a[i]),d=Math.hypot(...u)||1;for(let i=0;i<3;i++)u[i]/=d;
  const q=[u[2],0,-u[0]],Q=Math.hypot(...q)||1;for(let i=0;i<3;i++)q[i]/=Q;
  const v=[q[1]*u[2]-q[2]*u[1],q[2]*u[0]-q[0]*u[2],q[0]*u[1]-q[1]*u[0]];
  const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,k])=>p.map((v0,i)=>v0+t*(q[i]*s+v[i]*k)*.5));
  const A=ring(a),B=ring(b);
  for(let j=0;j<4;j++){const k=(j+1)%4;face(A[k],A[j],B[j],B[k],tint(beam,.88+j*.06),60);}
  face(A[0],A[1],A[2],A[3],peg,60);face(B[3],B[2],B[1],B[0],peg,60);
 }
 const z1=N+.23,z2=F-.23;
 for(const x of [L+1.18,L+2.40,R-2.40,R-1.18]){
  block(x-.071,x+.071,e-.075,e+.071,z1,z2,beam,60);
  for(const side of [1,-1]){
   const north=side===1;
   for(let i=0;i<rows;i++){
    const a=contour(i,inset+.035),b=contour(i+1,inset+.035);
    const get=q=>{const zz=q[north?0:3][2];return [Math.max(q[0][0]+.035,Math.min(q[1][0]-.035,x)),q[0][1],zz+side*.028];};
    const A=get(a),B=get(b);
    if(north&&x>flue[0]-.08&&x<flue[1]+.08&&A[2]<flue[3]+.04)continue;
    timber(A,B,.091);
   }
  }
  for(const z of [z1+.083,z2-.083])
   block(x-.034,x+.034,e-.079,e-.066,z-.038,z+.038,peg,60);
 }
 // Hip rafters follow the corner diagonals; their top ends bear on purlins.
 for(let j=0;j<4;j++){
  for(let i=0;i<rows;i++)timber(contour(i,inset+.055)[j],contour(i+1,inset+.055)[j],.105);
 }
 for(const z of [under[0][2]+.075,under[3][2]-.075])
  block(under[0][0],under[1][0],under[0][1]-.10,under[0][1]-.015,z-.06,z+.06,beam,60);
}
