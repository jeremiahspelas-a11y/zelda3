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
  const contactEnd=wall?Math.max(f+(kind==='hearth'?.12*sz:0),n+.322*sz):f;
  return {kind,l,n,r,f,contactEnd,shape:{l:a,n:b,r:c,f:d},sx,sz,sy:vertical};
 });
 const plan={L,R,N,F,sources,unitX,unitZ};linkHomePlans.set(p,plan);return plan;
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
   const back=N+.052,face=f;
   block(l-.04,r+.04,back,face+.12,y,y+.111,stone,0,.040);
   block(l,r,back,back+.085,y+.11,y+1.73,ash,0);
   for(const [a,b] of [[l,l+.131],[r-.131,r]]){
    for(let j=0;j<8;j++){
     const Y=y+.105+j*.178;
     block(a,b,back,face,Y,Y+.171,shade(stone,.88+(j%3)*.10),0,.021);
    }
   }
   block(l-.045,r+.045,back,face+.045,y+.63,y+.77,stone,0,.032);
   block(l+.04,r-.04,back,face-.12,y+.756,y+1.75,shade(stone,.90),0,.026);
   block(l+.143,r-.138,back+.06,face-.08,y+.113,y+.140,ash,0);
   const X=(l+r)*.5,Z=face-.147;
   lathe(X,Z,y+.15,[[0,.091],[.011,.153],[.139,.159],[.160,.164],[.164,.128],[.143,.127],[.07,0]],iron);
   lathe(X,Z,y+.11,[[0,.11],[.034,.12],[.069,.08],[.115,.047],[.076,0]], [1,.40,.12],59);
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
 block(L+.03,R-.03,N+.019,N+.093,y+.085,y+.18,dark);
 for(const X of [L+.024,R-.075]){
  block(X,X+.053,N+.025,F-.025,y+.08,y+.171,dark);
  const mid=(N+F)*.5,bot=y+.56;
  block(X-.012,X+.064,mid-.29,mid+.29,bot,bot+.29,dark);
  for(let j=0;j<7;j++)block(X-.02,X+.072,mid-.246+j*.075,mid-.222+j*.075,bot+.03,bot+.26,oak);
 }
 parts.push({kind:'wall-trim',start:trimStart,count:v.length/10-trimStart});
 return {v:new Float32Array(v),parts};
}
