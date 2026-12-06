 /* Shared wetland terrain from the registered map, spanning both new chunks. */
 function eastHeight(x,z){
   const X=Math.max(0,Math.min(63,(x-32)*2-.5)),Z=Math.max(0,Math.min(127,(z+64)*2-.5));
   const a=Math.floor(X),b=Math.floor(Z),A=Math.min(63,a+1),B=Math.min(127,b+1),fx=X-a,fz=Z-b,H=EAST_TERRAIN.h;
   const top=H[b*64+a]*(1-fx)+H[b*64+A]*fx,bot=H[B*64+a]*(1-fx)+H[B*64+A]*fx;
   const y=(top*(1-fz)+bot*fz)*.001;
   // Match the existing north Kakariko shelf at x=32 without moving its trail.
   return z<=-32?y+(2.20513-y)*(1-smooth((x-32)/2.4)):y;
 }
 function eastDetails(s,v,put,box){
   if(!EAST_IDS.has(s.id))return;
   for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    if(s.grid[j*64+i]!==8)continue;
    const x=s.ox+i*.5,z=s.oz+j*.5,y=EAST_WATER_Y;
    put([[x,y,z],[x,y,z+.5],[x+.5,y,z+.5],[x+.5,y,z]],[0,1,0],[.16,.36,.51],6);
   }
   if(s.id!==18)return;
   // Original pond sign and ladder bearings, read from the shared atlas.
   const x=s.ox+20.48,z=s.oz+22.56,y=eastHeight(x,z);
   box(x-.058,z-.052,.116,.104,.72,[.36,.24,.15],y);
   box(x-.31,z-.081,.62,.13,.32,[.49,.35,.22],y+.49);
   const lx=s.ox+12.02,top=s.oz+6.05,base=s.oz+8.50;
   const wood=[.42,.32,.20];
   for(let i=0;i<8;i++){
    const Z=top+(base-top)*i/7,Y=eastHeight(lx,Z)-.045;
    box(lx-.56,Z-.06,1.12,.12,.09,wood,Y);
    for(const X of [lx-.53,lx+.43])box(X,Z-.17,.10,.34,.14,[.31,.23,.16],Y);
   }
 }
