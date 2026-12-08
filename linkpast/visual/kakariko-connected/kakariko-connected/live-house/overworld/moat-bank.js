// Sprite face codes are compiled into the connected water mask; original
// collision bytes remain available for the overlay. Edges own their collision.
function makeMoatBank(plan,origin,bridge,stone,channelWater){
 const [X,Z]=origin,N=512,wet=new Set(),projected=new Set(),under=new Set(),bins=new Map(),edges=new Map();
 const unpack=(list,to)=>{for(const [j,l,r] of list)for(let i=l;i<r;i++)to.add(j*N+i);};
 unpack(plan.water,wet);unpack(plan.projected,projected);
 const key=(i,j)=>j*N+i;
 const at=(x,z)=>key(Math.floor((x-X)*2),Math.floor((z-Z)*2));
 const add=(l,r,a,b)=>{
  for(let z=a;z<b-.01;z+=.5)for(let x=l;x<r-.01;x+=.5)under.add(at(x+.25,z+.25));
 };
 add(bridge.rails[0][0],bridge.rails.at(-1)[1],...plan.bridgeSpan);
 for(const k of stone?.channelCells??[])under.add(k);
 for(const k of channelWater)under.add(k);
 function adjacent(i,j){
  const x=X+i*.5,z=Z+j*.5;
  return [[i-1,j,[x,z],[x,z+.5],[-1,0]],[i+1,j,[x+.5,z+.5],[x+.5,z],[1,0]],
    [i,j-1,[x+.5,z],[x,z],[0,-1]],[i,j+1,[x,z+.5],[x+.5,z+.5],[0,1]]];
 }
 const waterAt=(i,j)=>wet.has(key(i,j)),projectedAt=(i,j)=>projected.has(key(i,j));
 const fits=(i,j)=>{const x=X+i*.5,z=Z+j*.5,[a,b,c,d]=plan.box;return x>=a&&x<b&&z>=c&&z<d;};
 const underAt=(i,j)=>under.has(key(i,j));
 const d2=(x,z,e)=>{
  const [a,b]=e,dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
  return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2;
 };
 const width=.23;
 function bankHit(x,z,r=0){
  if(x<55||x>153||z<-40||z>56)return false;
  const i=Math.floor((x-X)*2),j=Math.floor((z-Z)*2),reach=Math.ceil((width+r)*2);
  for(let a=-reach;a<=reach;a++)for(let b=-reach;b<=reach;b++)for(const e of bins.get(key(i+a,j+b))??[])
   if(e.lip&&d2(x,z,e)<=((width+r)**2))return true;
  return false;
 }
 function register({crest,allowLip,continueWater}){
  for(const k of new Set([...wet,...under])){
   const i=k%N,j=k>>9;
   if(!fits(i,j)&&!underAt(i,j))continue;
   for(const [u,v,a,b,n] of adjacent(i,j)){
    if(waterAt(u,v)||underAt(u,v)||continueWater(u,v))continue;
    const lip=!under.has(k)&&allowLip(u,v,a,b,n);
    const e=[a,b,n];e.lip=lip;
    e.crest=[crest(...a),crest(...b)];
    if(!edges.has(k))edges.set(k,[]);
    edges.get(k).push(e);
    if(lip){
     const place=key(u,v);
     if(!bins.has(place))bins.set(place,[]);
     bins.get(place).push(e);
    }
   }
  }
 }
 const level=plan.level,cap=.29;
 function bank(i,j,put){
  for(const e of edges.get(key(i,j))??[]){
   const [A,B,n]=e;
   const [ha,hb]=e.crest;
   if(Math.min(ha,hb)<level+.025)continue;
   const normal=[n[0],0,n[1]].map(x=>-x);
   const layers=[0,.19,.40,.63,.83,1];
   const clay=[[.27,.227,.185],[.37,.294,.216],[.42,.337,.244],[.47,.379,.272],[.53,.438,.302]];
   const v=(q,h,s)=>[q[0],level+(h-level)*s,q[1]];
   for(let k=1;k<layers.length;k++)
    put([v(A,ha,layers[k-1]),v(A,ha,layers[k]),v(B,hb,layers[k]),v(B,hb,layers[k-1])],normal,clay[k-1],196);
   if(!e.lip)continue;
   // One small rounded dirt ridge, wholly on the land side. The wall
   // beneath it is vertical and the water goes right up to its base.
   const shape=[[0,0],[.018,.13],[.055,.235],[.105,cap],[.161,.222],[.208,.105],[width,0]];
   const p=(q,h,[off,y])=>[q[0]+n[0]*off,h+y,q[1]+n[1]*off];
   for(let k=1;k<shape.length;k++){
    const l=shape[k-1],r=shape[k],rise=r[1]-l[1],run=r[0]-l[0],f=Math.hypot(run,rise);
    put([p(A,ha,l),p(B,hb,l),p(B,hb,r),p(A,ha,r)],[-n[0]*rise/f,run/f,-n[1]*rise/f],
      [.47+.011*k,.394+.007*k,.266+.005*k],196);
   }
   // Round end returns plug tight corners without leaving raised gaps.
   for(const [q,h,sign] of [[A,ha,-1],[B,hb,1]]){
    const normal=[(n[1]) * sign,0,-n[0]*sign];
    for(let k=1;k<shape.length;k++)put([p(q,h,[.105,0]),p(q,h,shape[k-1]),p(q,h,shape[k]),p(q,h,shape[k])],normal,[.48,.386,.267],196);
   }
  }
 }
 function surface(i,j,put){
  const x=X+i*.5,z=Z+j*.5;
  const corner=(i,j)=>{
   let edge=0;
   for(const u of [i-1,i])for(const v of [j-1,j])if(!waterAt(u,v)&&!underAt(u,v))edge++;
   return [.125+.014*edge,.30+.023*edge,.457+.011*edge];
  };
  const poly=[[x,level,z],[x,level,z+.5],[x+.5,level,z+.5],[x+.5,level,z]];
  const c=[corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j)];
  put(poly,[0,1,0],put.vertexTint?k=>c[k]:c[0],195);
 }
 return {register,waterAt,projectedAt,fits,underAt,bankHit,bank,surface,level,wet,under,edges};
}
