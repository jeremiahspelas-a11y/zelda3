// Curvature is surveyed only on the developed house-to-castle approach.
// Clip convex corners inside the registered wet footprint: no dry path is
// excavated, no bridge deck shifts, and ROM wet cells remain the no-walk mask.
function fitRoundRouteShore(edges,X,Z,allowLip,under){
 const width=.38, radius=.225, steps=5;
 const cells=new Map();
 const round=(x,z)=>x>=86&&x<=132&&z>=-27&&z<=53;
 const node=p=>p.join(',');
 const normal=(a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],d=Math.hypot(u,v);return [-v/d,u/d];};
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 for(const [id,segments] of edges){
  const i=id%512,j=id>>9;
  const x=X+i*.5,z=Z+j*.5;
  if(under.has(id)||!round(x+.25,z+.25))continue;
  const corners=[[x,z],[x,z+.5],[x+.5,z+.5],[x+.5,z]];
  const starts=new Map(),ends=new Map(),fits=new Map();
  for(const e of segments){
   const [a,b,n]=e;
   if(!e.lip)continue;
   starts.set(node(a),e);ends.set(node(b),e);
   // Beyond this footprint and on protected approaches the inherited
   // meadow/bridge/fence collision and mesh stay byte-for-byte unchanged.
   e.width=width;
  }
  for(const P of corners){
   const pre=ends.get(node(P)),post=starts.get(node(P));
   if(!pre||!post)continue;
   const ni=i+pre[2][0]+post[2][0],nj=j+pre[2][1]+post[2][1];
   if(!allowLip(ni,nj))continue;
   const A=lerp(P,pre[0],radius/.5), B=lerp(P,post[1],radius/.5);
   const ya=pre.crest[1]+(pre.crest[0]-pre.crest[1])*radius/.5;
   const yb=post.crest[0]+(post.crest[1]-post.crest[0])*radius/.5, yp=(pre.crest[1]+post.crest[0])*.5;
   const pts=[],nn=[],yy=[];
   for(let k=0;k<=steps;k++){
    const t=k/steps,u=1-t;
    pts.push([u*u*A[0]+2*u*t*P[0]+t*t*B[0],u*u*A[1]+2*u*t*P[1]+t*t*B[1]]);
    yy.push(u*u*ya+2*u*t*yp+t*t*yb);
    const d=[u*(P[0]-A[0])+t*(B[0]-P[0]),u*(P[1]-A[1])+t*(B[1]-P[1])];
    nn.push(normal([0,0],d));
   }
   fits.set(node(P),{P,yp,pts,nn,yy});
  }
  if(!fits.size)continue;
  const arcs=[];
  for(const c of fits.values())for(let k=0;k<steps;k++){
   const e=[c.pts[k],c.pts[k+1],normal(c.pts[k],c.pts[k+1])];
   Object.assign(e,{lip:true,width,n0:c.nn[k],n1:c.nn[k+1],crest:[c.yy[k],c.yy[k+1]],noCaps:true});
   arcs.push(e);
  }
  const modified=segments.map(e=>{
   const [a,b,n]=e,A=fits.get(node(a)),B=fits.get(node(b)),u=A?.pts.at(-1)??a,v=B?.pts[0]??b;
   const out=[u,v,n];
   return Object.assign(out,{lip:e.lip,width:e.width,skipStart:!!A,skipEnd:!!B,crest:[A?.yy.at(-1)??e.crest[0],B?.yy[0]??e.crest[1]]});
  });
  edges.set(id,[...modified,...arcs]);
  const polygon=corners.flatMap(p=>fits.get(node(p))?.pts??[p]);
  cells.set(id,{polygon,fits});
 }
 return {width,cells};
}
