// Source stamp study, explicitly opt-in. The asset is a volume, not a sprite
// billboard; this pilot does not replace the approved Kakariko bushes.
function nativeBushStudy(crop){
 const size=crop.size,mask=crop.rows.map(row=>row.split('').map(Number));
 const solid=(i,j)=>j>=0&&j<size&&i>=0&&i<size&&mask[j][i]!==crop.ground;
 const boundary=[];
 for(let j=-1;j<=size;j++)for(let i=-1;i<=size;i++)if(!solid(i,j))boundary.push([i+.5,j+.5]);
 const cache=new Map();
 function profile(i,j){
  const key=i+(size+1)*j;if(cache.has(key))return cache.get(key);
  const n=[[i-1,j-1],[i,j-1],[i-1,j],[i,j]].filter(([x,z])=>solid(x,z)).length;
  const d=Math.sqrt(boundary.reduce((m,[x,z])=>Math.min(m,(i-x)**2+(j-z)**2),Infinity));
  // Source highlights identify foliage lobes, not ground height. Sculpt raised
  // lobes with a softer saddle rather than treating each light sprite pixel as a peak.
  const bulges=crop.lobes.reduce((m,[x,z])=>Math.max(m,Math.exp(-((i-x)**2+(j-z)**2)/24)),0);
  const h=n<4?.028:.055+.255*Math.min(1,d/2.35)*(.66+.34*bulges);
  cache.set(key,h);return h;
 }
 const tones=crop.palette.map((rgb,i)=>rgb.map((c,k)=>i===1?
  (c*.39+crop.palette[2][k]*.61)/255:(c*.85+[48,92,43][k]*.15)/255));
 function place(x,y,z,put){
  const point=(i,j)=>[x+(i-8)/16,y+profile(i,j),z+(j-crop.baseY)/16];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++)if(solid(i,j)){
   const q=[point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j)];
   const u=q[1].map((p,k)=>p-q[0][k]),v=q[3].map((p,k)=>p-q[0][k]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
   put(q,n.map(v=>v/l),tones[mask[j][i]],8);
   for(const [di,dj,a,b] of [[-1,0,1,0],[1,0,3,2],[0,-1,0,3],[0,1,2,1]])if(!solid(i+di,j+dj)){
    const A=q[a],B=q[b];
    put([A,B,[B[0],y-.02,B[2]],[A[0],y-.02,A[2]]],[di,0,dj],tones[mask[j][i]],8);
   }
  }
 }
 return {place,solid};
}
