// Walkable East Cellar staircase replacing the sprite's projected vertical face.
// Ground, solid side cheek and tread share exact boundaries; every tread is load-bearing.
function makeEastPocket(spec,ground){
 if(!spec)return null;
 const {x:[l,r],floorX:[a,b],z:[rear,front],lip,back,treadCount,screen}=spec;
 const width=(lip-back)/treadCount, rise=.17, depth=rise*treadCount;
 const grade=x=>(ground(x,lip+.001)??0);
 const keys=new Set(spec.cells), fence=new Set(spec.fenceCells);
 const owns=(i,j)=>keys.has(j*512+i);
 const fenceOwns=(i,j)=>fence.has(j*512+i);
 const ox=(screen%8)*32-32,oz=(screen>>3)*32-128;
 const beam=(spec.fence?.rails??[]).map(([a,b])=>[ox+(a[0]+4)/16,ox+(b[0]+4)/16,oz+(a[1]+13)/16]);
 // Short wall ties occupy a bit of previously empty toe terrain. Expose
 // mesh-aligned contact for those ends; keep the native grid untouched.
 const radius=spec.fence?.postStyle?.radius??0;
 const stakes=(spec.fence?.posts??[]).map(([x,z])=>[ox+(x+4)/16,oz+(z+13)/16]);
 const fenceHit=(x,z,r=0)=>beam.some(([a,b,c])=>Math.hypot(Math.max(a-x,0,x-b),Math.max(0,Math.abs(z-c)-.057))<=r)||
  (radius>0&&stakes.some(([a,b])=>Math.hypot(a-x,b-z)<=radius+r));
 const floor=(x,z)=>x>=a&&x<b&&z>=back&&z<lip?
  grade(x)-(1+Math.min(treadCount-1,Math.floor((lip-z)/width)))*rise:null;
 const entrance=(x,z)=>x>=a+.14&&x<=b-.14&&z>=back+.08&&z<=spec.entrance.z?
  spec.entrance:null;
 const top=(x,z)=>{
  if(x<l||x>=r||z<rear||z>=front)return null;
  if(z>=back&&x>=a&&x<b)return null;
  return grade(x)+(z<back?.31:.22);
 };
 function emit(s,put){
  if((typeof s==='number'?s:s.id)!==screen)return;
  const paint=(p,q,u,v,n,col,mat)=>put([p,q,u,v],n,col,mat);
  const mint=[.54,.68,.59], highlight=[.63,.79,.64], riser=[.36,.49,.42], dark=[.063,.094,.083];
  const P=(x,h,z)=>[x,grade(x)+h,z];
  const tile=(x0,x1,z0,z1,h,c,m)=>paint(P(x0,h,z0),P(x0,h,z1),P(x1,h,z1),P(x1,h,z0),[0,1,0],c,m);
  const faceZ=(x0,x1,z,h0,h1,c,m,sign=1)=>{
   const Q=[P(x0,h0,z),P(x1,h0,z),P(x1,h1,z),P(x0,h1,z)];
   put(sign===1?Q:Q.reverse(),[0,0,sign],c,m);
  };
  const faceX=(x,z0,z1,h0,h1,c,m,sign=1)=>{
   const Q=[P(x,h0,z1),P(x,h0,z0),P(x,h1,z0),P(x,h1,z1)];
   put(sign===1?Q:Q.reverse(),[sign,0,0],c,m);
  };
  // Full, square edges for gameplay; the nosing is colored, not a floating overlay.
  for(let i=0;i<treadCount;i++){
   const south=lip-i*width,north=south-width,h=-rise*(i+1);
   faceZ(a,b,south,h,h+rise,riser,2,-1);
   tile(a,b,north,south-.055,h,i%2?mint:[.51,.65,.56],2);
   tile(a,b,south-.055,south,h,highlight,2);
  }
  // Slab caps run as short masonry courses. The inner vertical faces continue
  // all the way to the bottom; there is no thin shell or exposed terrain gap.
  for(const [u,v,inside,sign] of [[l,a,a,1],[b,r,b,-1]]){
   for(let k=0;k<3;k++){
    const z0=back+k*.5,z1=z0+.5,cap=.22;
    tile(u+.018,v-.018,z0,z1,cap,k%2?mint:highlight,45);
    paint(P(u,cap-.042,z0),P(u,cap-.042,z1),P(u+.018,cap,z1),P(u+.018,cap,z0),[-.6,.8,0],mint,45);
    paint(P(v-.018,cap,z0),P(v-.018,cap,z1),P(v,cap-.042,z1),P(v,cap-.042,z0),[.6,.8,0],mint,45);
    faceX(inside,z0,z1,-depth,cap-.042,riser,45,sign);
    faceX(sign===1?u:v,z0,z1,-.025,cap-.042,mint,45,-sign);
   }
   faceZ(u,v,lip,-.025,.178,mint,45);
  }
  // Original mint upper plinth (a solid mass) and an inset dark entry at
  // the bottom of the walk. Room availability is handled by the caller.
  for(let k=0;k<3;k++)for(let i=0;i<4;i++)
   tile(l+i*.50,l+(i+1)*.50,rear+k*.50,rear+(k+1)*.50,.31,(i+k)%2?highlight:mint,45);
  faceX(l,rear,back,-.04,.31,riser,45,-1);
  faceX(r,rear,back,-.04,.31,riser,45,1);
  faceZ(l,r,rear,-.04,.31,riser,45,-1);
  faceZ(l,a+.085,back,-depth,.31,mint,45);
  faceZ(b-.085,r,back,-depth,.31,mint,45);
  faceZ(a+.085,b-.085,back,.045,.31,highlight,45);
  faceZ(a+.085,b-.085,back,-depth,.045,dark,0);
 }
 return {owns,fenceOwns,fenceHit,floor,top,entrance,emit};
}

// The east route already knows part of this fence from the native north/south
// sprite stamps. The pocket owns its relocated mesh, not a second copy at
// the old projected toe. Native tile flags still stay in the collision grid.
function withoutEastPocketFence(layout,screen,spec){
 if(!layout||spec?.screen!==screen)return layout;
 const cells=new Set(spec.fenceCells),ox=(screen%8)*64,oz=(screen>>3)*64;
 const claimed=([x,z])=>x%8===0&&z%8===0&&cells.has((oz+z/8)*512+ox+x/8);
 return {...layout,posts:layout.posts.filter(p=>!claimed(p)),
  rails:layout.rails.filter(([a,b])=>!(claimed(a)&&claimed(b)))};
}
