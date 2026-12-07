// Registered to the original Link's House screen (44), in local atlas pixels.
// Main bank encloses the yard. The next bank is the drop beyond the road.
// Walkability still comes from the ROM's tile grid, not these traced outlines.
const LINK_HOME_BANKS={
 ox:96,oz:32,
 yard:[[-16,239],[56,239],[74,222],[84,198],[87,160],[117,130],[245,130],
       [273,151],[295,175],[295,342],[287,361],[271,369],[108,369],
       [96,381],[72,381],[59,369],[-16,369]],
 lower:[[-16,445],[71,445],[81,438],[91,428],[112,428],[128,444],[166,445],
        [186,457],[204,477],[214,500],[227,544],[279,544],[292,512],[300,480],
        [315,450],[337,437],[386,437],[402,444],[528,444],[528,550],[-16,550]],
};
function makeLinkHomeBanks(){
 const q=LINK_HOME_BANKS, sm=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
 function signed(x,z,p){
  let inside=false,d=1e9;
  for(let j=0,i=p.length-1;j<p.length;i=j++){
   const a=p[i],b=p[j],ex=b[0]-a[0],ez=b[1]-a[1],dx=x-a[0],dz=z-a[1];
   const t=Math.max(0,Math.min(1,(dx*ex+dz*ez)/(ex*ex+ez*ez)));
   d=Math.min(d,(dx-t*ex)**2+(dz-t*ez)**2);
   if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*ex/ez)inside=!inside;
  }
  return Math.sqrt(d)*(inside?1:-1);
 }
 const coords=(x,z)=>[(x-q.ox)*16,(z-q.oz)*16];
 function grade(x,z){
  if(x<=q.ox||x>=q.ox+32||z<=q.oz+6.5||z>=q.oz+32)return 0;
  const [u,v]=coords(x,z);
  const bank=sm((signed(u,v,q.yard)+13)/26);
  const lower=sm((signed(u,v,q.lower)+14)/28);
  // The actual gap in the south face is a dirt run-in, not another wall.
  const gap=sm((u-60)/9)*(1-sm((u-105)/9))*sm((v-310)/26);
  const lane=sm((402-v)/68);
  // Continue the geometry cleanly to unauthored neighboring screenshots.
  const side=sm(u/22)*sm((512-u)/24),south=sm((512-v)/27);
  return side*(.91*(bank+(lane-bank)*gap)-.67*lower*south);
 }
 function face(i,j,k){
  if(![1,2,3].includes(k)&&!(k>=0x10&&k<=0x13)&&!(k>=0x18&&k<=0x1b)&&!(k>=0x28&&k<=0x2f))return false;
  const u=(i-256+.5)*8,v=(j-320+.5)*8;
  if(u<0||u>=512||v<110||v>=512)return false;
  return Math.abs(signed(u,v,q.yard))<19||Math.abs(signed(u,v,q.lower))<17;
 }
 return {grade,face};
}
