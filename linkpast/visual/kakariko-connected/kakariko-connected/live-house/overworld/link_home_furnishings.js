// Hand-traced from the lit native room. Rectangles describe floor contact,
// not the inflated footprint of the projected top or painted wall.
const LINK_HOME_FURNISHINGS=[
 ['bed', [308,347,351,396]], ['pot',[295,349,310,357]], ['pot',[295,365,310,373]], ['pot',[295,381,310,389]],
 ['table',[410,381,455,413],'DD-Table / Rock [4-way]'], ['stool',[424,366,440,377]], ['stool',[424,414,440,427]],
 ['table',[312,430,340,450],'123-Table'], ['chest',[448,432,465,444],'F99-Chest'],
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
 const sources=LINK_HOME_FURNISHINGS.map(([kind,[u,v,U,V],sprite])=>{
  const wall=kind==='shelf'||kind==='hearth',l=L+(u-u0)*unitX,r=L+(U-u0)*unitX;
  const n=wall?N:N+(v-v0)*unitZ,f=n+(V-v)*unitZ;
  const [a,b]=old(u,v),[c,d]=old(U,V);
  // Hearth remains seated below the room header. Other vertical scales
  // use the geometric mean, as a single sprite cannot define real height.
  const vertical=kind==='hearth'?Math.min(sy,1.80/1.75):kind==='shelf'?Math.min(sy,1.80/1.46):sy;
  const contactEnd=kind==='hearth'?N+.17:wall?Math.max(f,n+.322*sz):f;
  return {kind,sprite,l,n,r,f,contactEnd,shape:{l:a,n:b,r:c,f:d},sx,sz,sy:vertical};
 });
 const plan={L,R,N,F,sources,unitX,unitZ};linkHomePlans.set(p,plan);return plan;
}
// One registration drives the hole in the wall, the masonry and the rear collider.
function linkHomeHearth(p){
 const plan=linkHomePlan(p),{l,r}=plan.sources.find(x=>x.kind==='hearth');
 return {l,r,x:(l+r)*.5,inner:plan.N+.010,rear:plan.N-.64,lip:plan.N+.17,
         openingL:l+.126,openingR:r-.126,lintel:p.y+.83,top:p.y+3.89};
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
 // Representative light, body and shadow colors sampled from the room
 // artwork, not a painted copy of the old shadow bands.
 const rgb=(r,g,b)=>[r/255,g/255,b/255];
 const oak=rgb(140,107,66),dark=rgb(74,57,41),light=rgb(189,148,107),mapGold=rgb(214,165,115);
 const cream=rgb(206,181,173),linen=rgb(189,156,148),copper=rgb(123,82,66);
 const sandstone=rgb(173,132,99),stone=rgb(156,107,66),ash=rgb(57,41,41),gold=rgb(214,173,49),iron=rgb(49,49,49);
 const shade=(c,t)=>c.map(x=>Math.min(1,x*t));
 let finishKind='wood';
 function tri(a,b,c,col,m){
  const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],d=Math.hypot(...q);
  const mat=m===5?57:m===0&&finishKind==='bed'?63:m===0&&finishKind==='hearth'?62:m;
  if(d>1e-9)for(const p of [a,b,c])v.push(...p,...col,mat,...q.map(i=>i/d));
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
 // A small circular-section iron rod for the bail, hook and links.
 function ironLine(a,b,thick,col=iron){
  const d=b.map((x,i)=>x-a[i]),D=Math.hypot(...d)||1;
  const u=(Math.abs(d[1]/D)>.95?[1,0,0]:[0,1,0]);
  const o=[u[1]*d[2]-u[2]*d[1],u[2]*d[0]-u[0]*d[2],u[0]*d[1]-u[1]*d[0]];
  const O=Math.hypot(...o)||1;const n=o.map(x=>x/O);
  const v=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]].map(x=>x/D);
  const around=(p,j)=>p.map((x,i)=>x+thick*(n[i]*Math.cos(j*Math.PI/3)+v[i]*Math.sin(j*Math.PI/3)));
  for(let j=0;j<6;j++)quad(around(a,j+1),around(b,j+1),around(b,j),around(a,j),col,0);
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
  finishKind=kind;
  if(kind==='table'||kind==='chest')linkHomeFinishFurniture(kind,{
   l,n,r,f,x,z,width,depth,y,block,quad,tri,lathe,tableLegs,shade,oak,dark,light,mapGold,cream,linen,copper,sandstone,stone,ash,gold,iron,sprite:placement.sprite
  });
  if(kind==='stool'){
   const stool=kind==='stool',h=stool?.36:.67;
   tableLegs(l,r,n,f,y+h,stool?.07:.095);
   block(l+.055,r-.055,n+.047,f-.047,y+h-.14,y+h-.04,dark);
   const rows=stool?3:5;
   for(let j=0;j<rows;j++){
    const a=n+j*depth/rows,b=n+(j+1)*depth/rows-.006;
    block(l,r,a,b,y+h-.065,y+h,j===1?mapGold:shade(light,.89+(j%3)*.055),5,.027);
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
   // Two individual pillows and an uninterrupted quilt over the widened bed.
   for(const [a,b] of [[l+.078,x-.023],[x+.023,r-.078]]){
    block(a,b,n+.103,n+.304,y+.325,y+.418,cream,0,.044);
    block(a+.021,b-.021,n+.108,n+.124,y+.402,y+.425,shade(cream,1.05),0,.006);
   }
   block(l+.025,r-.025,n+.263,n+.302,y+.365,y+.408,cream,0,.015);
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
   lathe(x,z,y,[[0,rho*.56],[.03,rho*.70],[.12,rho],[.18,rho*.82],[.22,rho*.61],[.25,rho*.71],[.25,rho*.48],[.20,rho*.45],[.19,0]],rgb(123,74,74));
   lathe(x,z,y,[[.207,rho*.67],[.217,rho*.75],[.231,rho*.75]],rgb(214,173,49));
  }
  if(kind==='shelf'){
   const back=N+.045,face=N+.295;
   block(l,r,back,back+.05,y+.74,y+1.46,dark);
   for(const X of [l,r-.07])block(X,X+.07,back,face,y+.76,y+1.44,oak);
   for(const h of [.78,1.02,1.28]){
    block(l-.04,r+.035,back,face+.027,y+h-.041,y+h,sandstone);
    for(let j=0;j<5;j++){
     const X=l+(j+.59)*width/5.15,A=.051+(j%3)*.007,H=.105+(j%3)*.021;
     lathe(X,face-.097,y+h,[[0,A*.7],[.02,A],[H*.69,A*.92],[H*.86,A*.56],[H,A*.60],[H,A*.43],[H*.88,A*.43]],j%2?stone:rgb(198,189,173),0,8);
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
   const brick=rgb(123,66,74),soot=ash;
   block(L,R,rear,rear+w,y+.075,lintel,shade(brick,.69),0);
   block(openingL,openingR,rear+w-.006,rear+w+.016,y+.11,lintel-.007,soot,0);
   for(let j=0;j<5;j++){
    const Y=y+.108+j*.146,H=Math.min(lintel,Y+.143),C=shade(brick,.88+(j%3)*.095);
    for(const [a,b] of [[L,openingL],[openingR,R]])block(a,b,rear,inner+.042,Y,H,C,0,.013);
   }
   block(L-.047,R+.047,rear,inner+.065,lintel-.065,lintel+.045,stone,0,.026);
   // Firebox reads clearly on the room side: rose-masonry pilasters and
   // a coursed veneer continue up the chimney breast above the mantle.
   const sill=lintel+.048;
   // Follow the actual curve of the roof soffit at the breast, then return
   // the top masonry into the exterior stack. The backing is real volume.
   function chimneyRoofY(x,z){
    const d=p.front-p.back,w=p.x1-p.x0;
    const u=Math.max(0,Math.min(1,(x-p.x0)/(w*.17),(p.x1-x)/(w*.17),(z-p.back)/(d*.26),(p.front-z)/(d*.26)));
    const g=i=>.83*i/9+.17*(i/9)**2;
    let i=0;while(i<8&&g(i+1)<u)i++;
    const r=j=>1.53*Math.sin(j/9*Math.PI*.48);
    return p.y+2.03-.13+r(i)+(r(i+1)-r(i))*(u-g(i))/(g(i+1)-g(i));
   }
   const faceZ=inner+.083,rearZ=inner-.024,a=L+.035,e=R-.035;
   const ceilingFloor=Math.min(chimneyRoofY(a,rearZ),chimneyRoofY(e,rearZ))-.012;
   const courses=Math.ceil((ceilingFloor-sill)/.133);
   for(let j=0;j<courses;j++){
    const b=sill+(ceilingFloor-sill)*j/courses,t=sill+(ceilingFloor-sill)*(j+1)/courses-.004;
    const l=L+(j>3?.035:0),r=R-(j>3?.035:0),mid=l+(r-l)*(j%2?.37:.62);
    block(l,r,rearZ,inner+.044,b-.007,t+.006,shade(ash,1.12),0,.007);
    for(const [p,q] of [[l,mid-.004],[mid+.004,r]])
     block(p,q,inner+.039,faceZ,b,t,shade(brick,.93+((j+p*3)%3)*.14),0,.014);
   }
   const cap=(x,z)=>[x,chimneyRoofY(x,z)-.009,z];
   const A=cap(a,rearZ),B=cap(e,rearZ),C=cap(e,faceZ),D=cap(a,faceZ);
   quad([a,ceilingFloor-.013,faceZ],[e,ceilingFloor-.013,faceZ],C,D,brick,0);
   quad([a,ceilingFloor-.013,rearZ],[a,ceilingFloor-.013,faceZ],D,A,shade(brick,.91),0);
   quad([e,ceilingFloor-.013,faceZ],[e,ceilingFloor-.013,rearZ],B,C,shade(brick,.91),0);
   quad(A,D,C,B,shade(brick,.94),0);
   block(L-.025,R+.025,inner-.02,inner+.077,lintel+.042,lintel+.108,sandstone,0,.019);
   finishKind='iron';
   const z=inner-.184,fireStart=v.length/10;
   // Split logs laid flat on the slab. Three dimensional flame tongues
   // leave a visible air gap under the pot.
   ironLine([X-.15,y+.124,z-.065],[X+.17,y+.124,z+.067],.034,copper);
   ironLine([X-.15,y+.124,z+.061],[X+.158,y+.124,z-.055],.032,shade(copper,.82));
   for(const [dx,dz,ht] of [[-.106,-.022,.142],[.095,-.027,.174],[.010,.055,.151]]){
    lathe(X+dx,z+dz,y+.131,[[0,.042],[.026,.059],[ht*.45,.045],[ht*.78,.024],[ht,0]],
      rgb(214,111,49),59,8);
    lathe(X+dx,z+dz+.026,y+.140,[[0,.029],[.029,.034],[ht*.56,.016],[ht*.69,0]],rgb(246,192,106),59,7);
   }
   const fireEnd=v.length/10,potStart=v.length/10,potY=y+.360;
   lathe(X,z,potY,[[0,.078],[.023,.114],[.119,.147],[.15,.162],[.16,.167],[.16,.129],[.136,.126],[.080,0]],copper,0,14);
   lathe(X,z,potY,[[.139,.159],[.15,.169],[.164,.166],[.166,.131]],sandstone,0,14);
   for(const sign of [-1,1])block(X+sign*.142-.017,X+sign*.142+.017,z-.019,z+.019,potY+.098,potY+.15,iron,0,.006);
   const potEnd=v.length/10,hardwareStart=v.length/10,bail=z+.016;
   let last=[X+.153,potY+.126,bail];
   for(let j=1;j<=12;j++){
    const a=j*Math.PI/12,point=[X+Math.cos(a)*.153,potY+.126+Math.sin(a)*.119,bail];
    ironLine(last,point,.014,iron);last=point;
   }
   const hook=potY+.258,bar=lintel-.034;
   ironLine([openingL-.047,bar,bail],[openingR+.047,bar,bail],.016,iron);
   ironLine([X,bar,bail],[X,hook+.022,bail],.011,iron);
   const loop=(cx,cy,cz,turn)=>Array.from({length:9},(_,i)=>{
    const a=i*Math.PI/4;return [cx+Math.cos(a)*.019*Math.cos(turn),cy+Math.sin(a)*.022,cz+Math.cos(a)*.019*Math.sin(turn)];
   });
   for(let i=0;i<3;i++){const q=loop(X,hook+.011+i*.022,bail,i%2*Math.PI/2);for(let j=1;j<q.length;j++)ironLine(q[j-1],q[j],.007,sandstone);}
   const hardwareEnd=v.length/10;
   finishKind=kind;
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
   parts.push({kind,start,count:v.length/10-start,
     fire:[fireStart,fireEnd],pot:[potStart,potEnd],hardware:[hardwareStart,hardwareEnd]});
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
 finishKind='wood';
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
