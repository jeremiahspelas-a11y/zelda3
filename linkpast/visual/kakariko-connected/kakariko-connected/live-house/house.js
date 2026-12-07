/* Sweeper Lady: an in-place room in the unchanged village coordinate system. */
// One scale reference for the on-screen rig, floor correction, and door checks.
// The child rig is 15% larger than the previous build. Adult doors keep their dimensions.
const LINK_PROFILE=Object.freeze({scale:.7245,height:1.08675,walkHeight:1.12125,halfWidth:.415725,headRadius:.3665625});
const nativeHouse=(()=>{
 const fit=SWEEPER_FIT,[main,annex]=fit.shells;
 const mid=-6.97,front=main.z1,seam=main.x1,join=fit.join;
 const half=.60,joinHalf=.61,baseY=.035,R=.15;
 const clearHeight=2.08,spring=baseY+1.70,archRise=baseY+clearHeight-spring;
 const archTop=off=>spring+archRise*Math.sqrt(Math.max(0,1-(off/half)**2));
 function doorFits(profile,off=0){
   if(![profile.halfWidth,profile.headRadius,profile.walkHeight,off].every(Number.isFinite))return false;
   const edge=Math.abs(off)+profile.halfWidth+.015,head=Math.abs(off)+profile.headRadius;
   return edge<=half&&head<=half&&profile.walkHeight+.035<=archTop(head)-baseY;
 }
 const doorEnd=front+.70, doorStart=front-.42;
 const inBox=(x,z,s)=>x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1;
 const room=(x,z)=>inBox(x,z,main)?1:inBox(x,z,annex)?2:0;
 const corridor=(x,z)=>z>=doorStart&&z<=doorEnd&&doorFits(LINK_PROFILE,x-mid);
 const limits=[main.x0-1.05,main.z0-1.05,annex.x1+1.05,front+1.12];
 const nearby=(x,z)=>x>limits[0]&&z>limits[1]&&x<limits[2]&&z<limits[3];
 const objs=fit.rooms.flatMap(r=>r.items);
 const hitbox=(x,z,b,r=R)=>x>=b[0]-r&&x<=b[2]+r&&z>=b[1]-r&&z<=b[3]+r;
 const walls=[
  [main.x0,main.z0,main.x1,main.z0+.10],[main.x0,main.z0,main.x0+.10,front],
  [main.x0,front-.10,mid-half,front],[mid+half,front-.10,main.x1,front],
  [seam-.065,main.z0,seam+.065,join-joinHalf],[seam-.065,join+joinHalf,seam+.065,front],
  [seam,annex.z0,annex.x1,annex.z0+.10],[seam,annex.z1-.10,annex.x1,annex.z1],
  [annex.x1-.10,annex.z0,annex.x1,annex.z1]
 ];
 const panel=[seam-.067,join-joinHalf,seam+.067,join+joinHalf];
 let opened=false,insideLast=0,assist=null,assistDone=false;
 let pixelGuide=typeof location!=='undefined'&&new URLSearchParams(location.search).get('pixels')==='1',outlineMode=false;
 function flipOutlines(){outlineMode=!outlineMode;return outlineMode;}
 function flipPixels(){pixelGuide=!pixelGuide;return pixelGuide;}
 function inside(p){return room(p.x,p.z);}
 function collision(x,z,r=R){
  if(walls.some(b=>hitbox(x,z,b,r))||!opened&&hitbox(x,z,panel,r))return 'wall';
  if(objs.some(o=>o.round?Math.hypot((x-o.pivot[0])/(o.dims[0]*.54+r),(z-o.pivot[2])/(o.dims[1]*.54+r))<=1:hitbox(x,z,o.rect,r)))return 'furniture';
  return '';
 }
 function step(w,dx,dz,fallback){
  if(!nearby(w.x,w.z)&&!nearby(w.x+dx,w.z+dz))return fallback(w,dx,dz);
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));let q={...w};
  for(let i=0;i<n;i++){
   const x=q.x+dx/n,z=q.z+dz/n,xo=room(q.x,q.z),xi=room(x,z);
   if(!xi&&!xo&&!corridor(x,z)&&!corridor(q.x,q.z)){
    const t=fallback(q,dx/n,dz/n);if(t.reason||t.drop)return t;q=t;continue;
   }
   if(xi!==0&&xo===0&&!corridor(x,z)||xi===0&&xo!==0&&!corridor(x,z)){
    return {...q,reason:Math.abs(x-mid)<half?'doorway clearance: line up with the center':'cottage wall'};
   }
   const block=collision(x,z);if(block)return {...q,reason:block};
   if(xi||corridor(x,z))q={x,z,y:baseY};
   else{const t=fallback(q,dx/n,dz/n);if(t.reason)return t;q=t;}
  }
  return {...q,reason:''};
 }
 // Ease out the outdoor obstruction check around the real threshold.
 // Angle, projection, and player-relative aim remain identical on both sides.
 function cameraRelease(w){
  if(inside(w))return 1;
  if(Math.abs(w.x-mid)>.48||w.z<front||w.z>front+.72)return 0;
  const t=Math.max(0,1-(w.z-front)/.72);
  return t*t*(3-2*t);
 }
 function nearestProp(p){
  if(!room(p.x,p.z))return null;
  const rows=fit.rooms[room(p.x,p.z)-1].items;
  let best=null,d=1.25;
  for(const o of rows){
   const [x,z,u,v]=o.rect,dist=Math.hypot(Math.max(x-p.x,0,p.x-u),Math.max(z-p.z,0,p.z-v));
   if(dist<d){best=o;d=dist;}
  }
  return best;
 }
 function nearSecret(w){return inside(w)!==0&&Math.hypot((w.x-seam)*.85,w.z-join)<1.03;}
 function toggle(){if(opened)return false;opened=true;return true;}
 const remove=n=>n==='SW cottage walls'||n==='SW annex walls'||n==='SW cottage door'||n==='SW cottage arched entrance'||n.startsWith('SW cottage arch frame')||n.startsWith('SW cottage timber jamb')||n==='SW cottage walls timber sill'||n.startsWith('SW cottage east wall exposed');
 function visible(n){return !remove(n);}
 // Drop the camera-facing pair; keep low rails so the collision boundary stays readable.
 function wallSlice(yaw){
  const sx=Math.sin(yaw),sz=Math.cos(yaw);
  return (sx>=0?1:0)|(sz>=0?2:0);
 }
 function wallHeight(i,slice){
  const east=(slice&1)!==0,south=(slice&2)!==0;
  const near=[!south,!east,south,south,east,east,!south,south,east];
  return near[i] ? .28 : [1.52,1.22,1.18,1.18,1.12,1.12,1.34,1.10,1.26][i];
 }
 // Native geometry with the prototype's exact front arch radius and envelope.
 let baseVerts=null,panelVerts=null;
 function build(panelOnly=false,cut=false,frameOnly=false,inspect=false,slice=3,annexVisible=true){
  const a=[];const tri=(v,n,c,m)=>{for(const p of v)a.push(...p,...c,m,...n);};
  const quad=(v,n,c,m=0)=>tri([v[0],v[1],v[2],v[0],v[2],v[3]],n,c,m);
  const C=(hex)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const floor=(x,z,u,v,y,c,m)=>quad([[x,y,z],[x,y,v],[u,y,v],[u,y,z]],[0,1,0],c,m);
  const box=(x,z,u,v,b,h,c,m=0)=>{
   floor(x,z,u,v,h,c,m);
   quad([[x,b,z],[x,h,z],[u,h,z],[u,b,z]],[0,0,-1],c,m);
   quad([[x,b,v],[u,b,v],[u,h,v],[x,h,v]],[0,0,1],c,m);
   quad([[x,b,z],[x,b,v],[x,h,v],[x,h,z]],[-1,0,0],c,m);
   quad([[u,b,z],[u,h,z],[u,h,v],[u,b,v]],[1,0,0],c,m);
  };
  const cyl=(x,z,rx,rz,b,h,c,m=0,end=1,segments=10)=>{
   const p=(k,y,sz)=>[x+Math.cos(k*2*Math.PI/segments)*rx*sz,y,z+Math.sin(k*2*Math.PI/segments)*rz*sz];
   for(let i=0;i<segments;i++){
    const f=(i+.5)*2*Math.PI/segments,n=[Math.cos(f),0,Math.sin(f)];
    quad([p(i,b,1),p(i,h,end),p(i+1,h,end),p(i+1,b,1)],n,c,m);
    tri([[x,h,z],p(i+1,h,end),p(i,h,end)],[0,1,0],c,m);
   }
  };
  const clay=C('#b3a17c'), plaster=C('#dbca9d'), wood=C('#80613f'), beam=C('#614a32'), stone=C('#a08f71');
  if(frameOnly){
   // One permanent frame drawn in both render modes. Cutaway only changes surrounding walls.
   const t=.085,outer=half+t,frontFace=front+.063,reveal=front-.125;
   const c=C('#775234'),bevel=C('#9b744c'),inner=C('#60462f');
   box(mid-outer,reveal,mid-half,frontFace,baseY,spring,c,5);
   box(mid+half,reveal,mid+outer,frontFace,baseY,spring,c,5);
   box(mid-outer-.012,reveal-.008,mid-half,frontFace+.009,baseY,baseY+.147,inner,5);
   box(mid+half,reveal-.008,mid+outer+.012,frontFace+.009,baseY,baseY+.147,inner,5);
   for(let i=0;i<36;i++){
    const b=Math.PI*i/36,d=Math.PI*(i+1)/36;
    const q=(a,z,r)=>[mid+(half+r)*Math.cos(a),spring+(archRise+r)*Math.sin(a),z];
    const face=(z,r1,r2,n,c)=>quad([q(b,z,r1),q(d,z,r1),q(d,z,r2),q(b,z,r2)],n,c,5);
    face(frontFace,0,t,[0,0,1],c);face(reveal,0,t,[0,0,-1],c);
    face(frontFace+.006,.018,.048,[0,0,1],bevel);face(reveal-.006,.018,.048,[0,0,-1],bevel);
    const n=[-Math.cos((b+d)/2),-Math.sin((b+d)/2),0];
    quad([q(b,reveal,0),q(d,reveal,0),q(d,frontFace,0),q(b,frontFace,0)],n,inner,5);
    quad([q(b,frontFace,t),q(d,frontFace,t),q(d,reveal,t),q(b,reveal,t)],n.map(x=>-x),c,5);
   }
   return new Float32Array(a);
  }
  if(panelOnly){
   box(...panel,.036,1.71,C('#b7a68a'),4);
   const X=panel[0]-.004;
   const points=[[.21,join+.18],[.48,join+.09],[.60,join+.20],[.83,join-.13],[1.09,join+.06],[1.38,join-.17],[1.54,join-.20]];
   for(let i=1;i<points.length;i++){
    const [y0,z0]=points[i-1],[y1,z1]=points[i];
    quad([[X,y0,z0-.012],[X,y0,z0+.012],[X,y1,z1+.012],[X,y1,z1-.012]],[-1,0,0],C('#5e4f43'));
   }
   return new Float32Array(a);
  }
  function wall(b,h,outer=true){
   const [x,z,u,v]=b;
   box(x,z,u,v,0,h,outer?clay:plaster,7);
   box(x-.008,z-.008,u+.008,v+.008,baseY,.23,wood,5);
   box(x-.012,z-.012,u+.012,v+.012,.22,.27,beam,5);
   box(x-.009,z-.009,u+.009,v+.009,h-.13,h,beam,5);
  }
  for(let i=0;i<(annexVisible?walls.length:6);i++)wall(walls[i],cut?wallHeight(i,slice):i<6?main.height:annex.height,i!==4&&i!==5);
  if(!cut)box(seam-.065,join-joinHalf,seam+.065,join+joinHalf,1.70,main.height,plaster,7);
  for(const side of [join-joinHalf,join+joinHalf]){
   box(seam-.13,side-.045,seam+.13,side+.045,.033,1.74,beam,5);
  }
  // Cut opening in the solid original exterior face without moving frame/trim.
  if(!cut)for(let j=0;j<24;j++){
   const x=mid-half+j*half*2/24,u=x+half*2/24;
   const h=x=>archTop(x-mid);
   const A=h(x),B=h(u),z=front-.10,v=front;
   quad([[x,A,v],[u,B,v],[u,main.height,v],[x,main.height,v]],[0,0,1],clay,7);
   quad([[u,B,z],[x,A,z],[x,main.height,z],[u,main.height,z]],[0,0,-1],plaster,7);
   quad([[x,A,z],[u,B,z],[u,B,v],[x,A,v]],[0,-1,0],wood,5);
  }
  floor(mid-half,front-.17,mid+half,front+.17,baseY,stone,4);
  function plankFloor(s,alt){
   const z0=s.z0,z1=s.z1,x0=s.x0,x1=s.x1;let j=0;
   const colors=(alt?['#7e6047','#8c6a4d','#987456','#8d6a51']:['#916b47','#a77d51','#986e49','#a0764b']).map(C);
   floor(x0,z0,x1,z1,baseY-.003,C('#684b36'),5);
   for(let z=z0;z<z1;z+=.20,j++){
    let k=0;
    for(let x=x0-(j%3)*.32;x<x1;x+=1.05,k++){
     const l=Math.max(x+.006,x0),u=Math.min(x+1.046,x1);if(u<=l)continue;
     floor(l,z+.006,u,Math.min(z+.196,z1),baseY,colors[(j*3+k*5+j*k)%colors.length],5);
    }
   }
  }
  plankFloor(main,false);if(annexVisible)plankFloor(annex,true);
  function rug(x,z,u,v,color){
   floor(x,z,u,v,baseY+.006,C('#ad9253'),0);
   floor(x+.047,z+.05,u-.047,v-.05,baseY+.007,C('#574c36'),0);
   floor(x+.082,z+.084,u-.082,v-.084,baseY+.008,C(color),0);
   for(let k=x+.10;k<u-.10;k+=.18){
    for(const b of [z+.11,v-.16])quad([[k,baseY+.009,b],[k+.032,baseY+.009,b+.025],[k,baseY+.009,b+.050],[k-.032,baseY+.009,b+.025]],[0,1,0],C('#ccb375'));
   }
  }
  for(const r of fit.rugs)rug(...r);
  // Turned profiles are built from the real floor pivot, not centered on the painted sprite.
  function turned(x,z,rx,rz,rings,m=0,segments=18){
   const p=(k,y,f)=>[x+Math.cos(k*2*Math.PI/segments)*rx*f,baseY+y,z+Math.sin(k*2*Math.PI/segments)*rz*f];
   for(let j=1;j<rings.length;j++){
    const [y0,r0,col]=rings[j-1],[y1,r1]=rings[j];
    for(let k=0;k<segments;k++){
     const a=(k+.5)*2*Math.PI/segments,ny=-(r1-r0)*(rx+rz)*.5,q=Math.hypot(y1-y0,ny)||1;
     const n=[Math.cos(a)*(y1-y0)/q,ny/q,Math.sin(a)*(y1-y0)/q];
     quad([p(k,y0,r0),p(k,y1,r1),p(k+1,y1,r1),p(k+1,y0,r0)],n,C(col),m);
    }
   }
  }
  function loop(poly,y,c){
   for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],d=Math.hypot(u-x,v-z)||1,a=.009*(v-z)/d,b=.009*(x-u)/d;
    quad([[x+a,y,z+b],[u+a,y,v+b],[u-a,y,v-b],[x-a,y,z-b]],[0,1,0],c);
   }
  }
  for(const o of (annexVisible?objs:fit.rooms[0].items)){
   const [x,z,u,v]=o.rect,c=C(o.color),w=u-x,d=v-z,[cx,by,cz]=o.pivot,rx=w*.5,rz=d*.5;
   if(inspect){
    loop(o.outline,baseY+.017,C('#89edf1'));
    for(const [X,Z]of o.feet)cyl(X,Z,.028,.028,baseY+.009,baseY+.021,C('#ffdd77'),0,1,8);
    floor(cx-.029,cz-.008,cx+.029,cz+.008,baseY+.023,C('#feab5c'),0);
    floor(cx-.008,cz-.029,cx+.008,cz+.029,baseY+.023,C('#feab5c'),0);
    continue;
   }
   if(o.kind==='Barrel'){
    turned(cx,cz,rx,rz,[[0,.79,'#715033'],[.047,.90,'#96683c'],[.14,1.07,'#9f7042'],[.235,1.07,'#9f7042'],[.315,.92,'#8b6039'],[.34,.86,'#6b4c31'],[.34,0,'#b38755']],5);
    for(const [y,ff] of [[.075,.96],[.255,1.03]])turned(cx,cz,rx,rz,[[y,ff,'#545859'],[y+.005,ff+.04,'#77766a'],[y+.030,ff+.04,'#4a4e4b'],[y+.035,ff-.012,'#574c3a']]);
    turned(cx,cz,rx,rz,[[.342,.83,'#9e743e'],[.365,.83,'#6b492e'],[.365,.73,'#b48a58'],[.347,.70,'#b48a58'],[.347,0,'#b48a58']],5);
    for(const t of [-.28,0,.28])floor(cx+t*rx-.004,cz-.62*rz,cx+t*rx+.004,cz+.62*rz,baseY+.348,C('#6c4d32'));
   }else if(o.kind==='Stool'){
    for(const [X,Z]of o.feet)box(X-.023,Z-.023,X+.023,Z+.023,baseY,.228,beam,5);
    turned(cx,cz,rx,rz,[[.215,.82,'#65472e'],[.238,.97,'#97653c'],[.267,1,'#c79353'],[.28,.89,'#bf8948'],[.28,0,'#bd8b51']],5);
    turned(cx,cz,rx,rz,[[.281,.63,'#6c4c35'],[.281,.66,'#6c4c35'],[.282,.66,'#6c4c35']]);
   }else if(o.kind==='Chest'){
    // Source is a banded red chest with an upright lock, not a plain brown box.
    const red=C('#853c36'),g=C('#d8a746'),dark=C('#553333');
    box(x,z,u,v,baseY,.095,dark,5);box(x+.013,z+.013,u-.013,v-.013,.084,.277,red,5);
    box(x,z,u,v,.093,.127,g);box(x-.01,z-.008,u+.01,v+.008,.256,.292,g);
    const zc=(z+v)*.5;
    for(let j=0;j<12;j++){
     const a=Math.PI*j/12,b=Math.PI*(j+1)/12;
     const q=(x,k)=>[x,.281+.09*Math.sin(k),zc+rz*Math.cos(k)];
     const n=[0,Math.sin((a+b)/2),Math.cos((a+b)/2)];
     quad([q(x,a),q(u,a),q(u,b),q(x,b)],n,red,5);
     for(const X of [x+.012,u-.038])quad([q(X,a),q(X+.025,a),q(X+.025,b),q(X,b)].map(p=>[p[0],p[1]+.006,p[2]]),n,g);
    }
    box(cx-.044,v-.005,cx+.044,v+.034,.214,.31,g);
    box(cx-.009,v+.034,cx+.009,v+.036,.242,.271,dark);
   }else if(o.kind==='Bed'){
    for(const [X,Z]of o.feet)box(X-.045,Z-.043,X+.045,Z+.043,baseY,.32,beam,5);
    box(x,z,u,v,.15,.26,wood,5);
    box(x,z,u,z+.07,.19,.59,beam,5);
    box(x+.046,z-.002,u-.046,z+.071,.53,.64,wood,5);
    box(x,z+.028,u,v,.24,.355,C('#e9ddbd'));
    const qx=x+.029,qu=u-.029,qz=z+d*.37,qv=v-.023,quilt=C('#b28175');
    box(qx,qz,qu,qv,.311,.383,quilt);
    for(let J=1;J<5;J++){
     const Z=qz+(qv-qz)*J/5;
     for(let K=0;K<8;K++){const X=qx+(qu-qx)*K/8,U=qx+(qu-qx)*(K+1)/8;floor(X,Z+.012*(K%2),U,Z+.021+.012*(K%2),.385,C('#d0a299'));}
    }
    box(x+w*.16,z+.085,u-w*.16,z+d*.31,.354,.418,C('#ede2c8'));
    box(x-.002,v-.052,u+.002,v+.009,.21,.445,wood,5);
   }else if(o.kind==='Table / Rock'){
    for(const [X,Z]of o.feet){
     box(X-.050,Z-.050,X+.050,Z+.050,baseY,.10,beam,5);
     box(X-.034,Z-.034,X+.034,Z+.034,.097,.531,wood,5);
    }
    box(x+.021,z+.021,u-.021,v-.021,.423,.534,beam,5);
    box(x-.035,z-.034,u+.035,v+.028,.524,.57,C('#ad7a47'),5);
    floor(x+.017,z+.004,u-.017,v-.004,.572,C('#bd8d55'),5);
    for(let j=0;j<4;j++){
     const X=x+.08+(u-x-.16)*j/3;
     for(const Z of [z+.044,v-.048])loop([[X-.026,Z],[X,Z-.015],[X+.026,Z],[X,Z+.015]],.573,C('#906637'));
    }
   }else if(o.kind==='Pot'){
    turned(cx,cz,rx,rz,[[0,.54,'#554740'],[.026,.62,'#806356'],[.07,.97,'#9d7a68'],[.129,1.14,'#a47760'],[.177,.91,'#b08e79'],[.219,.56,'#826054'],[.234,.69,'#bb9575'],[.265,.66,'#8c664b'],[.265,.45,'#56463d'],[.222,.36,'#342b29'],[.222,0,'#342b29']]);
   }
  }
  // The north detail is part of the wall décor, not a second exit.
  const deco=fit.northDecor[0],nz=main.z0+.112;
  box(deco-.263,nz,deco+.263,nz+.05,.69,1.49,C('#744f42'),5);
  box(deco-.208,nz+.049,deco+.208,nz+.069,.78,1.32,C('#9b6d50'),5);
  for(let j=0;j<16;j++){
   const f=Math.PI*j/8,g=Math.PI*(j+1)/8,p=(a,r)=>[deco+Math.cos(a)*r,nz+.081,1.073+Math.sin(a)*r];
   const v=[p(f,.146),p(g,.146),p(g,.107),p(f,.107)].map(q=>[q[0],q[2],q[1]]);quad(v,[0,0,1],C('#c09a63'));
  }
  if(!inspect)for(const [x,z]of fit.cuccos){
   // Room sprite records give individual foot locations; these are static decorative Cuccos.
   const cream=C('#efead0'),red=C('#ac513d'),ochre=C('#b7803e');
   for(const s of [-1,1])box(x+s*.037-.012,z-.037,x+s*.037+.012,z+.046,baseY,baseY+.10,ochre);
   cyl(x,z,.107,.125,baseY+.09,baseY+.251,cream,0,.80,10);
   cyl(x,z+.067,.063,.059,baseY+.20,baseY+.318,cream,0,.84,10);
   box(x-.024,z+.116,x+.024,z+.162,baseY+.245,baseY+.273,ochre);
   box(x-.014,z+.035,x+.014,z+.077,baseY+.309,baseY+.349,red);
   box(x+.044,z+.064,x+.052,z+.078,baseY+.271,baseY+.286,C('#322c25'));
   box(x-.052,z+.064,x-.044,z+.078,baseY+.271,baseY+.286,C('#322c25'));
   const w=.074,y=baseY+.176;tri([[x-w,y,z-.071],[x+w,y,z-.071],[x,y+.12,z-.185]],[0,.62,-.78],cream,0);
  }
  // Window reveals sit on the inside of the original south wall, lined up with its trim.
  if(!cut)for(const X of [-8.53,-5.52]){
   box(X-.27,front-.137,X+.27,front-.106,1.23,1.88,C('#74886c'));
   box(X-.32,front-.205,X+.32,front-.102,1.17,1.23,beam,5);
   box(X-.32,front-.18,X+.32,front-.102,1.87,1.92,beam,5);
   box(X-.027,front-.17,X+.027,front-.102,1.20,1.91,beam);
   box(X-.32,front-.17,X+.32,front-.102,1.55,1.61,beam);
  }
  return new Float32Array(a);
 }
 const guideGL=[];
 function drawGuides(gl,p,draw){
  fit.rooms.forEach((r,i)=>{
   if(i===1&&!opened)return;
   const g=r.guide,[x,z,u,v]=g.rect;
   if(!guideGL[i]){
    const t=gl.createTexture(),b=gl.createBuffer(),img=new Image();
    const item={t,b,ready:false};guideGL[i]=item;
    const y=baseY+.004,pts=[[x,y,z],[x,y,v],[u,y,v],[u,y,z]];
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,1,2,0,2,3].flatMap(j=>[...pts[j],1,1,1,31,0,1,0])),gl.STATIC_DRAW);
    img.onload=()=>{
     gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.activeTexture(gl.TEXTURE0);
     item.ready=true;dirty=true;
    };
    img.src='./'+g.texture;
   }
   const item=guideGL[i];if(!item.ready)return;
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,item.t);
   gl.uniform1i(gl.getUniformLocation(p,'connSampler'),5);
   gl.uniform4f(gl.getUniformLocation(p,'connRect'),x,z,u-x,v-z);
   gl.activeTexture(gl.TEXTURE0);draw(item.b,6);
  });
 }
  let buf=null,pbuf=null,framebuf=null,count=0,pcount=0,fcount=0;const cutBuffers=new Map();
 function render(gl,p,attrs,restore,cutaway,yaw){
  if(!buf){
   baseVerts=build();panelVerts=build(true);count=baseVerts.length/10;pcount=panelVerts.length/10;
   buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,baseVerts,gl.STATIC_DRAW);
   pbuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,panelVerts,gl.STATIC_DRAW);
   const frameVerts=build(false,false,true);fcount=frameVerts.length/10;framebuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,framebuf);gl.bufferData(gl.ARRAY_BUFFER,frameVerts,gl.STATIC_DRAW);
  }
  const draw=(b,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [loc,off,d] of attrs){if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,d,gl.FLOAT,false,40,off);}gl.drawArrays(gl.TRIANGLES,0,n);};
  if(cutaway){
   gl.uniform1f(gl.getUniformLocation(p,'shadowEnabled'),0);
   const slice=wallSlice(yaw),trace=outlineMode&&cameraMode==='third',key=slice+4*Number(trace)+8*Number(opened);
   if(!cutBuffers.has(key)){
    const verts=build(false,true,false,trace,slice,opened),b=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
    cutBuffers.set(key,[b,verts.length/10]);
   }
   draw(...cutBuffers.get(key));
  }else draw(buf,count);
  draw(framebuf,fcount);if(!opened)draw(pbuf,pcount);if(cutaway&&(pixelGuide||outlineMode))drawGuides(gl,p,draw);restore();
 }
 function anchor(){return {x:mid,y:0,z:front+1.08};}
 function insideCheck(w){insideLast=inside(w);return insideLast;}
 function begin(w){
  if(Math.abs(w.x-mid)>.085||w.z<front+.10||w.z>front+1.60)return false;
  assist={x:mid,z:front-.92};assistDone=false;return true;
 }
 function assistStep(w,dt){
  if(!assist)return null;
  const dx=assist.x-w.x,dz=assist.z-w.z,d=Math.hypot(dx,dz);
  if(d<.05){assist=null;assistDone=true;return null;}
  const a=Math.min(d,dt*1.9);return {dx:dx*a/d,dz:dz*a/d};
 }
 function stopAssist(){assist=null;}
 return {inside,insideCheck,nearestProp,nearSecret,opened:()=>opened,toggle,step,cameraRelease,wallSlice,wallHeight,visible,render,anchor,begin,assistStep,stopAssist,done:()=>assistDone,measure:()=>({clearHeight,width:2*half,center:[mid,front],profile:LINK_PROFILE}),doorFits,flipPixels,pixels:()=>pixelGuide,flipOutlines,outlines:()=>outlineMode,propMesh:()=>build(),frameMesh:()=>build(false,false,true),front,mid,seam,join,chair:objs.find(o=>o.kind==='Stool').rect};
})();
