// Same surveyed inside/outside edge, unbroken across chunk turns. The sprite
// combines vertical projection and top shading; only the edge course is wall.
function makeCastleWallTrace(plan,outline,y){
 if(!plan?.edgeFaces?.length||!outline)return null;
 const trace=new Map(),keys=new Set(),out=new Set(),court=new Set();
 const key=(i,j)=>i+j*512,edge=(i,j,dx,dz)=>[i,j,dx,dz].join();
 for(const [i,j,dx,dz] of plan.edgeFaces){
  trace.set(edge(i,j,dx,dz),true);
  keys.add(key(i,j));
  // Same outgoing direction, on different sides of the mirrored ramparts.
  const x=i*.5-31.75;
  (dx===0||dx*(x-96)>0?out:court).add(key(i,j));
 }
 const isEdge=(i,j,a,b)=>trace.has(edge(i,j,a,b));
 const band=(i,j)=>keys.has(key(i,j));
 const cap=[.82,.75,.60],slate=[33/255,107/255,123/255];
 function top(i,j,floor,put){
  const stone=band(i,j);
  put(floor,[0,1,0],stone?cap:slate,stone?46:47);
 }
 function side(p,q,n,ground,put){
  // Set the foot and upper band to the surveyed line. Bevels only go
  // inward by a small tooling allowance, never moving out across the toe.
  const stops=[[0,0],[.105,0],[.17,.024],[.76,.024],[.87,0],[1,0]];
  const c=[[.49,.43,.34],[.61,.54,.42],[.64,.58,.47],[.70,.63,.50],[.80,.73,.59]];
  const v=(k,h,d)=>[k[0]-n[0]*d,ground(k)-.032+(y-ground(k)+.032)*h,k[2]-n[2]*d];
  for(let i=1;i<stops.length;i++){
   const [h0,d0]=stops[i-1],[h1,d1]=stops[i];
   put([v(p,h0,d0),v(p,h1,d1),v(q,h1,d1),v(q,h0,d0)],n,c[i-1],46);
  }
 }
 return {isEdge,band,top,side,outer:out.size,courtyard:court.size,thickness:outline.thickness};
}
