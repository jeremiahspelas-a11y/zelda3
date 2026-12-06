 const BASIN_LAKE_COLOR=[71/255,125/255,157/255];
 const DRAINAGE=[null,[.16,.36,.51],[.16,.36,.51],BASIN_LAKE_COLOR,[.17,.37,.45]];
 function basinAt(id,i,j){
  const data=HYDRO.bodies[id];
  return data && i>=0&&i<64&&j>=0&&j<64 ? Number(data[j*64+i]) : 0;
 }
 function eastHeight(x,z){
   const X=Math.max(0,Math.min(64,(x-32)*2)),Z=Math.max(0,Math.min(128,(z+64)*2));
   const a=Math.floor(X),b=Math.floor(Z),A=Math.min(64,a+1),B=Math.min(128,b+1),fx=X-a,fz=Z-b,H=HYDRO.heights;
   const u=H[b*65+a]*(1-fx)+H[b*65+A]*fx,v=H[B*65+a]*(1-fx)+H[B*65+A]*fx;
   const y=(u*(1-fz)+v*fz)*.001;
   if(z<=-32)return y+(2.20513-y)*(1-smooth((x-32)/2.4));
   // Dry-to-dry western joins follow the existing Village ground, not lake elevation.
   const k=Math.min(63,Math.max(0,Math.floor((z+32)*2)));
   if(x<33.9&&!basinAt(25,63,k)&&!basinAt(26,0,k)){
    const h=walkWorld.height(31.98,z);
    if(h!==null)return y+(h-y)*(1-smooth((x-32)/1.9));
   }
   return y;
 }
 function drawDrainage(s,put){
   for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const body=basinAt(s.id,i,j);
    if(!body)continue;
    const x=s.ox+i*.5,z=s.oz+j*.5,y=HYDRO.surfaces[body];
    put([[x,y,z],[x,y,z+.5],[x+.5,y,z+.5],[x+.5,y,z]],[0,1,0],DRAINAGE[body],6);
   }
 }
