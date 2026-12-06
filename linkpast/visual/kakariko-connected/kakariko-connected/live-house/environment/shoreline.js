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
 // Render only. Wet cell and its surface height still come from HYDRO.
 function smithyWaterColors(s){
   const map=HYDRO.bodies[s.id], cache=new Map(), radius=1.20, span=3;
   const wet=(i,j,body)=>i>=0&&i<64&&j>=0&&j<64&&Number(map[j*64+i])===body;
   const nearColor=(body,base,i,j)=>{
     const k=body*65*65+j*65+i;
     if(cache.has(k))return cache.get(k);
     let d=radius;
     // Distance from a lattice vertex to the actual exposed water edge,
     // not to the tile center. Both sides of all shared vertices agree.
     for(let q=j-span;q<j+span;q++)for(let p=i-span;p<i+span;p++){
       if(!wet(p,q,body))continue;
       for(const [a,b,c,e,ni,nj] of [[p,q,p+1,q,p,q-1],[p,q+1,p+1,q+1,p,q+1],[p,q,p,q+1,p-1,q],[p+1,q,p+1,q+1,p+1,q]]){
         if(wet(ni,nj,body))continue;
         const dx=Math.max(a-i,0,i-c),dz=Math.max(b-j,0,j-e);
         d=Math.min(d,Math.hypot(dx,dz)*.5);
       }
     }
     const mix=smooth(Math.min(1,j/4)), shoal=1-smooth(d/radius);
     const deep=[.115,.295,.375], sand=[.238,.480,.475];
     const c=base.map((v,i)=>v+mix*(deep[i]+(sand[i]-deep[i])*shoal-v));
     cache.set(k,c);return c;
   };
   return nearColor;
 }
 function drawDrainage(s,put){
   const tint=s.id===34?smithyWaterColors(s):null;
   for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const body=basinAt(s.id,i,j);
    if(!body)continue;
    const x=s.ox+i*.5,z=s.oz+j*.5,y=HYDRO.surfaces[body];
    const base=DRAINAGE[body],colors=tint&&body===4?[tint(body,base,i,j),tint(body,base,i,j+1),tint(body,base,i+1,j+1),tint(body,base,i+1,j)]:null;
    put([[x,y,z],[x,y,z+.5],[x+.5,y,z+.5],[x+.5,y,z]],[0,1,0],colors?(k=>colors[k]):base,6);
   }
 }
