// Hand-traced from the lit native room. Rectangles describe floor contact,
// not the inflated footprint of the projected top or painted wall.
const LINK_HOME_FURNISHINGS=[
 ['bed', [308,347,338,383]], ['pot',[295,349,310,357]], ['pot',[295,365,310,373]], ['pot',[295,381,310,389]],
 ['table',[410,381,455,413]], ['stool',[424,366,440,377]], ['stool',[424,414,440,427]],
 ['table',[312,430,340,450]], ['chest',[448,432,465,444]],
 ['shelf',[363,320,407,331]], ['hearth',[426,320,453,345]]
];
// Inner edge of the sprite skirting, not the outside of the full crop.
// x=384 stays centered on the physical door. z=472 ends where the floor
// meets the threshold. Wall art above z=344 represents vertical faces.
const LINK_HOME_USABLE_FLOOR=[294,344,474,472];
const linkHomePlans=new WeakMap();
function linkHomePlan(p){
 if(linkHomePlans.has(p))return linkHomePlans.get(p);
 const L=p.x0+.245,R=p.x1-.245,N=p.back+.255,F=p.door-.044;
 const [u0,v0,u1,v1]=LINK_HOME_USABLE_FLOOR;
 const unitX=(R-L)/(u1-u0),unitZ=(F-N)/(v1-v0);
 const sx=224/(u1-u0),sz=176/(v1-v0),sy=Math.sqrt(sx*sz);
 const old=(u,v)=>[L+(u-272)/224*(R-L),N+(v-320)/176*(F-N)];
 const sources=LINK_HOME_FURNISHINGS.map(([kind,[u,v,U,V]])=>{
  const wall=kind==='shelf'||kind==='hearth',l=L+(u-u0)*unitX,r=L+(U-u0)*unitX;
  const n=wall?N:N+(v-v0)*unitZ,f=n+(V-v)*unitZ;
  const [a,b]=old(u,v),[c,d]=old(U,V);
  // Hearth remains seated below the room header. Other vertical scales
  // use the geometric mean, as a single sprite cannot define real height.
  const vertical=kind==='hearth'?Math.min(sy,1.80/1.75):kind==='shelf'?Math.min(sy,1.80/1.46):sy;
  const contactEnd=kind==='hearth'?N+.17:wall?Math.max(f,n+.322*sz):f;
  return {kind,l,n,r,f,contactEnd,shape:{l:a,n:b,r:c,f:d},sx,sz,sy:vertical};
 });
 const plan={L,R,N,F,sources,unitX,unitZ};linkHomePlans.set(p,plan);return plan;
}
// One registration drives the hole in the wall, the masonry and the rear collider.
function linkHomeHearth(p){
 const plan=linkHomePlan(p),{l,r}=plan.sources.find(x=>x.kind==='hearth');
 return {l,r,x:(l+r)*.5,inner:plan.N+.010,rear:plan.N-.64,lip:plan.N+.17,
         openingL:l+.126,openingR:r-.126,lintel:p.y+.73,top:p.y+3.89};
}
function linkHomeCutaway(p,actor,eye,inside,angle,mode){
 if(mode==='fly'||mode==='map')return null;
 if(inside)return cottageCutWall(linkHomePlan(p),[eye.x,eye.y,eye.z]);
 if(angle>.84&&eye.z>p.door-.12&&actor.z>=p.door-.015&&actor.z<p.door+1.60&&
    Math.abs(actor.x-p.x)<1.12)return 'south';
 return null;
}
function linkHomeFurniture(p){
 const {L,R,N,F,sources}=linkHomePlan(p),y=p.y+.006,v=[],parts=[];
 const oak=[.52,.344,.21],dark=[.315,.187,.100],light=[.70,.49,.28];
 const cream=[.86,.77,.64],linen=[.69,.455,.416],copper=[.51,.29,.16];
 const stone=[.49,.37,.32],ash=[.14,.106,.11],gold=[.73,.49,.185],iron=[.20,.18,.17];
 const shade=(c,t)=>c.map(x=>Math.min(1,x*t));
 function tri(a,b,c,col,m){
  const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],d=Math.hypot(...q);
  if(d>1e-9)for(const p of [a,b,c])v.push(...p,...col,m,...q.map(i=>i/d));
 }
 const quad=(a,b,c,d,col,m)=>{tri(a,b,c,col,m);tri(a,c,d,col,m);};
 // Rounded joinery with a narrow bevel, actual side faces and end grain.
 function block(l,r,n,f,b,t,col,m=5,s=.022){
  s=Math.min(s,(r-l)*.23,(f-n)*.23,(t-b)*.30);
  if(s<=0)return;
  if(s<.017||Math.min(r-l,f-n,t-b)<.105){
   const A=[l,b,n],B=[l,b,f],C=[r,b,f],D=[r,b,n],E=[l,t,n],F=[l,t,f],G=[r,t,f],H=[r,t,n];
   quad(A,B,F,E,shade(col,.89),m);quad(B,C,G,F,shade(col,.96),m);
   quad(C,D,H,G,shade(col,.91),m);quad(D,A,E,H,shade(col,.83),m);
   quad(E,F,G,H,col,m);quad(D,C,B,A,shade(col,.74),m);return;
  }
  const ring=(h,d)=>{
   const a=l+d,c=r-d,e=n+d,g=f-d,k=s*.80;
   return [[a+k,h,e],[a,h,e+k],[a,h,g-k],[a+k,h,g],[c-k,h,g],[c,h,g-k],[c,h,e+k],[c-k,h,e]];
  };
  const q=[ring(b,s*.55),ring(b+s,0),ring(t-s,0),ring(t,s*.6)];
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const k=(i+1)%8;quad(q[j][i],q[j][k],q[j+1][k],q[j+1][i],shade(col,j===0?.77:j===2?1.07:.87+i*.024),m);
  }
  for(let i=1;i<7;i++){tri(q[3][0],q[3][i],q[3][i+1],col,m);tri(q[0][0],q[0][i+1],q[0][i],shade(col,.75),m);}
 }
 function lathe(x,z,base,steps,col,m=0,n=10){
  const ring=steps.map(([h,r])=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),base+h,z+r*Math.sin(i*2*Math.PI/n)]));
  for(let j=1;j<ring.length;j++)for(let i=0;i<n;i++){const k=(i+1)%n;
   quad(ring[j-1][i],ring[j][i],ring[j][k],ring[j-1][k],shade(col,.87+.16*j/(ring.length-1)),m);
  }
 }
 function tableLegs(l,r,n,f,t,w,legs=dark){
  for(const x of [l+w*.90,r-w*.90])for(const z of [n+w*.9,f-w*.9]){
   block(x-w*.44,x+w*.44,z-w*.44,z+w*.44,y,t,legs,5,.023);
   block(x-w*.56,x+w*.56,z-w*.56,z+w*.56,y+.025,y+.09,oak);
  }
 }
 for(const placement of sources){
  const {kind,shape:{l,n,r,f},sx,sz,sy}=placement;
  const start=v.length/10,x=(l+r)/2,z=(n+f)/2,width=r-l,depth=f-n;
  if(kind==='table'||kind==='stool'){
   const stool=kind==='stool',h=stool?.36:.67;
   tableLegs(l,r,n,f,y+h,stool?.07:.095);
   block(l+.055,r-.055,n+.047,f-.047,y+h-.14,y+h-.04,dark);
   const rows=stool?3:5;
   for(let j=0;j<rows;j++){
    const a=n+j*depth/rows,b=n+(j+1)*depth/rows-.006;
    block(l,r,a,b,y+h-.065,y+h,shade(light,.89+(j%3)*.055),5,.027);
   }
   if(!stool){
    for(const X of [l+.045,r-.045])block(X-.008,X+.008,n+.035,f-.035,y+h-.013,y+h+.004,dark,5,.006);
   }
  }
  if(kind==='bed'){
   tableLegs(l,r,n,f,y+.24,.100);
   block(l,r,n,f,y+.14,y+.27,oak);
   block(l-.018,r+.018,n,n+.097,y+.11,y+.61,dark);
   block(l-.008,r+.008,f-.077,f+.015,y+.105,y+.365,oak);
   block(l+.028,r-.028,n+.085,f-.042,y+.246,y+.345,cream,0,.045);
   block(l+.083,r-.083,n+.103,n+.28,y+.325,y+.418,cream,0,.044);
   block(l+.013,r-.01,n+.273,f-.044,y+.29,y+.379,linen,0,.044);
   for(let k=0;k<4;k++){
    const t=n+.30+k*(depth-.37)/4;
    block(l+.024,r-.023,t,t+.012,y+.369,y+.385,shade(linen,k%2?.93:1.1),0,.003);
   }
   block(l-.005,l+.051,n+.303,f-.058,y+.153,y+.339,shade(linen,.85),0,.021);
   block(r-.046,r+.007,n+.303,f-.058,y+.153,y+.339,shade(linen,.87),0,.021);
  }
  if(kind==='pot'){
   const rho=Math.min(width*.41,depth*.65);
   lathe(x,z,y,[[0,rho*.56],[.03,rho*.70],[.12,rho],[.18,rho*.82],[.22,rho*.61],[.25,rho*.71],[.25,rho*.48],[.20,rho*.45],[.19,0]],copper);
   lathe(x,z,y,[[.207,rho*.67],[.217,rho*.75],[.231,rho*.75]],gold);
  }
  if(kind==='chest'){
   block(l,r,n,f,y,y+.31,dark);
   block(l+.015,r-.015,n+.013,f+.009,y+.055,y+.285,[.48,.24,.18]);
   for(let i=0;i<7;i++){
    const a=n+i*depth/7,b=n+(i+1)*depth/7;
    const mid=(i+.50)/7,h=.34+.12*Math.sin(mid*Math.PI);
    block(l-.01,r+.01,a,b+.002,y+.285,y+h,shade(copper,.91+(i%2)*.15));
    for(const x of [l+.052,r-.052])block(x-.020,x+.020,a,b+.002,y+h-.008,y+h+.008,iron,0,.005);
   }
   for(const x of [l+.052,r-.052])block(x-.020,x+.020,f-.015,f+.015,y+.025,y+.40,iron,0,.008);
   block((l+r)*.5-.041,(l+r)*.5+.041,f-.01,f+.026,y+.22,y+.315,gold,0,.008);
   block((l+r)*.5-.010,(l+r)*.5+.010,f+.026,f+.030,y+.239,y+.27,ash,0,.003);
  }
  if(kind==='shelf'){
   const back=N+.045,face=N+.295;
   block(l,r,back,back+.05,y+.74,y+1.46,dark);
   for(const X of [l,r-.07])block(X,X+.07,back,face,y+.76,y+1.44,oak);
   for(const h of [.78,1.02,1.28]){
    block(l-.04,r+.035,back,face+.027,y+h-.041,y+h,light);
    for(let j=0;j<5;j++){
     const X=l+(j+.59)*width/5.15,A=.051+(j%3)*.007,H=.105+(j%3)*.021;
     lathe(X,face-.097,y+h,[[0,A*.7],[.02,A],[H*.69,A*.92],[H*.86,A*.56],[H,A*.60],[H,A*.43],[H*.88,A*.43]],j%2?copper:cream,0,8);
    }
   }
  }
  if(kind==='hearth'){
   const h=linkHomeHearth(p),{x:X,inner,rear,lip,openingL,openingR,lintel,top}=h;
   const L=h.l,R=h.r,w=.105;
   // The firebox sits BEHIND the interior plaster. Only the curved stone
   // hearth slab and narrow mantle project into the living space.
   block(L-.032,R+.032,rear,inner-.035,y-.26,y-.012,shade(stone,.84),0,.023);
   block(L-.042,R+.042,rear,lip,y-.024,y+.109,shade(stone,1.05),0,.036);
   const brick=[.52,.365,.305],soot=[.145,.102,.09];
   block(L,R,rear,rear+w,y+.075,lintel,shade(brick,.69),0);
   block(openingL,openingR,rear+w-.006,rear+w+.016,y+.11,lintel-.007,soot,0);
   for(let j=0;j<4;j++){
    const Y=y+.108+j*.146,H=Math.min(lintel,Y+.143),C=shade(brick,.88+(j%3)*.095);
    for(const [a,b] of [[L,openingL],[openingR,R]])block(a,b,rear,inner+.042,Y,H,C,0,.013);
   }
   block(L-.047,R+.047,rear,inner+.105,lintel-.065,lintel+.045,stone,0,.026);
   const z=inner-.176;
   for(const [dx,dz] of [[-.078,-.035],[.08,-.03],[.01,.041]])
    lathe(X+dx,z+dz,y+.105,[[0,.055],[.025,.061],[.081,.034],[.115,0]],[1,.39+dz,.12],59,8);
   lathe(X,z,y+.162,[[0,.076],[.03,.126],[.145,.142],[.169,.164],[.175,.155],[.175,.122],[.148,.119],[.09,0]],iron,0,12);
   // Laid brick courses rise continuously from the rear wall to an open flue
   // above the roof. The chimney is visible from the rear and outside.
   const startY=lintel+.032,stemL=X-.237,stemR=X+.237,stemRear=rear+.049,stemFront=inner-.175;
   const capY=top-.138,total=Math.ceil((capY-startY)/.159);
   for(let j=0;j<total;j++){
    const a=j/total,b=(j+1)/total,Y=startY+(capY-startY)*a,H=startY+(capY-startY)*b-.005;
    const f=Math.min(1,a*3.9),l=L+(stemL-L)*f,r=R+(stemR-R)*f;
    const n=rear+(stemRear-rear)*f,z=inner-.030+(stemFront-inner+.030)*f;
    const split=l+(r-l)*(j%2?.37:.62),C=shade(brick,.88+(j*7%5)*.047);
    // Continuous recessed mortar laminae join the coursed brick faces
    // without sealing the flue or letting daylight through the joints.
    const mortar=shade(brick,.68);
    block(l+.008,r-.008,n+.009,n+.059,Y-.006,H+.006,mortar,0,.003);
    block(l+.008,r-.008,z-.059,z-.010,Y-.006,H+.006,mortar,0,.003);
    block(l+.010,l+.059,n+.05,z-.05,Y-.006,H+.006,mortar,0,.003);
    block(r-.059,r-.010,n+.05,z-.05,Y-.006,H+.006,mortar,0,.003);
    for(const [A,B] of [[l,split-.004],[split+.004,r]]){
     block(A,B,n,n+.067,Y,H,C,0,.011);
     block(A,B,z-.068,z,Y,H,shade(C,1.06),0,.011);
    }
    block(l,l+.072,n+.066,z-.067,Y,H,shade(C,.90),0,.012);
    block(r-.072,r,n+.066,z-.067,Y,H,C,0,.012);
   }
   for(const [a,b,n,f] of [[stemL-.067,stemR+.067,stemRear-.062,stemRear+.080],
     [stemL-.067,stemR+.067,stemFront-.080,stemFront+.062],
     [stemL-.067,stemL+.083,stemRear+.080,stemFront-.080],
     [stemR-.083,stemR+.067,stemRear+.080,stemFront-.080]])block(a,b,n,f,capY-.015,top,stone,0,.019);
   parts.push({kind,start,count:v.length/10-start});
   continue;
  }
  // Scale every vertex from the same authored footprint and keep normals
  // correct under the nonuniform stretch. Cloth, rim trim and hardware follow.
  for(let k=start*10;k<v.length;k+=10){
   v[k]=placement.l+(v[k]-l)*sx;
   v[k+1]=y+(v[k+1]-y)*sy;
   v[k+2]=placement.n+(v[k+2]-n)*sz;
   const X=v[k+7]/sx,Y=v[k+8]/sy,Z=v[k+9]/sz,W=Math.hypot(X,Y,Z)||1;
   v[k+7]=X/W;v[k+8]=Y/W;v[k+9]=Z/W;
  }
  parts.push({kind,start,count:v.length/10-start});
 }
 // Trim and side grilles are upright wall fixtures, not floor decals.
 const trimStart=v.length/10;
 const hearth=linkHomeHearth(p);
 block(L+.03,hearth.l,N+.019,N+.093,y+.085,y+.18,dark);
 block(hearth.r,R-.03,N+.019,N+.093,y+.085,y+.18,dark);
 for(const X of [L+.024,R-.075]){
  block(X,X+.053,N+.025,F-.025,y+.08,y+.171,dark);
  const mid=(N+F)*.5,bot=y+.56;
  block(X-.012,X+.064,mid-.29,mid+.29,bot,bot+.29,dark);
  for(let j=0;j<7;j++)block(X-.02,X+.072,mid-.246+j*.075,mid-.222+j*.075,bot+.03,bot+.26,oak);
 }
 parts.push({kind:'wall-trim',start:trimStart,count:v.length/10-trimStart});
 return {v:new Float32Array(v),parts};
}
