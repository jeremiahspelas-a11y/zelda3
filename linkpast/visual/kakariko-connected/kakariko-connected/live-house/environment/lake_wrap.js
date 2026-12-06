 function lakeRow(z){
  for(const row of LAKE_JOIN)if(z>=row[0][2]-1e-7&&z<=row.at(-1)[2]+1e-7)return row;
  return null;
 }
 function lakeEdge(z){
  const row=lakeRow(z);if(!row)return null;
  for(let i=1;i<row.length;i++){
   const a=row[i-1],b=row[i];
   if(z>b[2]&&i!==row.length-1)continue;
   const dz=b[2]-a[2],k=dz?Math.max(0,Math.min(1,(z-a[2])/dz)):0;
   return a[1]+(b[1]-a[1])*k;
  }
  return null;
 }
 function wrapBankHeight(x,z,y){
  const scale=1-smooth((x-32)/3.1),edge=scale>0?lakeEdge(z):null;
  if(edge!==null)return y+(edge+.022-y)*scale;
  // Match any residual vertical grade right at the rocky lip, then fade
  // into the existing ground. Keeps adjacent material and walk support intact.
  const row=z<-23.8?LAKE_JOIN[0]:z>16.9?LAKE_JOIN[1]:null;
  if(!row||scale<=0)return y;
  const point=z<0?row[0]:row.at(-1),delta=Math.abs(point[2]-z);
  return delta<.48?y+(point[1]+.022-y)*scale*(1-smooth(delta/.48)):y;
 }
 function emitWrappedEdge(s,x,z,y,v,mat){
  const along=LAKE_JOIN.flatMap(row=>row.map(p=>p[2]));
  if(!lakeRow(z)&&!lakeRow(z+.5)&&!along.some(k=>k>z&&k<z+.5))return false;
  const Z=[z,...along.filter(k=>k>z+1e-6&&k<z+.5-1e-6),z+.5].sort((a,b)=>a-b);
  const put=(X,Z)=>{
   const n=[y(X-.19,Z)-y(X+.19,Z),.38,y(X,Z-.19)-y(X,Z+.19)],l=Math.hypot(...n);
   v.push(X,y(X,Z),Z,1,1,1,mat,...n.map(k=>k/l));
  };
  // Split only the edge at X=32. The inner edge still meets the regular grid.
  for(let i=0;i<Z.length-1;i++){
   put(x,Z[i]);put(x,Z[i+1]);put(x+.5,z);
  }
  put(x,z+.5);put(x+.5,z+.5);put(x+.5,z);
  return true;
 }

 function drawBankWaterReturn(s,put){
  if(s.id!==26&&s.id!==34)return;
  const row=LAKE_JOIN[s.id===26?0:1],low=row[0][2],high=row.at(-1)[2],water=HYDRO.surfaces[3];
  // Only the portion of the sculpted return below the existing lake plane
  // gets covered. Leave ROM water tiles and all movement flags untouched.
  for(let j=0;j<64;j++){
   const z=s.oz+j*.5;
   if(z+.5<=low||z>=high)continue;
   for(let i=0;i<7;i++){
    if(basinAt(s.id,i,j))continue;
    const x=s.ox+i*.5,c=Math.max(z,low),d=Math.min(z+.5,high);
    if(![x,x+.25,x+.5].some(X=>[c,(c+d)*.5,d].some(Z=>areaHeight(s,X,Z)-.022<water-.008)))continue;
    put([[x,water,c],[x,water,d],[x+.5,water,d],[x+.5,water,c]],[0,1,0],BASIN_LAKE_COLOR,6.125);
   }
  }
 }
