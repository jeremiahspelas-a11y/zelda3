 // The first full-world terrain pass is opt-in. The released walks/interiors keep their source.
 let wideLight=null, widePending=null, mountainPassage=null, caveBuffer=null, caveMouthBuffer=null;
 const castleOakMode=new URLSearchParams(location.search).get('roots')??'radial';
 const wideBuffers=new Map(),wideKit=new Map();
 function legacyGround(id,x,z){
  const s=areaScenes.find(a=>a.id===id);
  if(s)return areaHeight(s,x,z);
  return walkWorld.height(Math.max(-31.79,Math.min(31.79,x)),Math.max(-31.79,Math.min(31.79,z)))??0;
 }
 function enableWideLight(){
  if(wideLight)return Promise.resolve(wideLight);
  return widePending??=fetch('./world/light-field.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
   .then(b=>{wideLight=makeWideLight(WIDE_LIGHT,new Uint8Array(b),legacyGround,castleOakMode);mountainPassage=makeMountainPassage(WIDE_LIGHT.cave,wideLight.height);return wideLight;})
   .finally(()=>{widePending=null;});
 }
 function reviewLightScreen(w,id){
  if(!Number.isInteger(id)||id<0||id>=64)return false;
  const {ox,oz}=w.segments[id],cx=ox+16,cz=oz+16;
  for(let ring=0;ring<=40;ring++)for(let j=-ring;j<=ring;j++)for(let i=-ring;i<=ring;i++){
   if(Math.max(Math.abs(i),Math.abs(j))!==ring)continue;
   const x=cx+i*.375,z=cz+j*.375;
   if(!w.canStand(x,z,.32))continue;
   const s=areaAt(x,z);
   if(s){
    if(s.id!==id)continue;
    const p=free(s,x,z,.26);if(p&&set(s,p,0))return true;
   }else if(w.legacy(x,z)){
    const p=walkWorld.at(x,z);if(p&&set(null,p,0))return true;
   }else if(set(null,{x,z,y:w.height(x,z)},0))return true;
  }
  return false;
 }
 function openWideLight(){
  $('status').textContent='Loading Light World terrain…';
  enableWideLight().then(w=>{
   const query=new URLSearchParams(location.search),start=query.get('start');
   if(query.has('screen')){
    if(reviewLightScreen(w,Number(query.get('screen'))))return;
    $('status').textContent='No safe ground found in this screen';
    return;
   }
   if(start==='zora-waterfall'){
    for(const [x,z] of [[209.25,-69.25],[209.25,-68.75],[209.25,-68.25],[206.25,-77.25]])
     if(w.canStand(x,z,.23)&&set(null,{x,z,y:w.height(x,z)},Math.PI/2))return;
   }
   if(start==='world-atlas'){
    const home=WIDE_LIGHT.atlasStart;
    for(const depth of [.50,.75,1,1.25,1.75])for(const dx of [0,-.25,.25,-.5,.5]){
     const x=home.x+dx,z=home.toe+depth;
     if(w.idAt(x,z)===home.screen&&w.canStand(x,z,.27)&&set(null,{x,z,y:w.height(x,z)},Math.PI))return;
    }
   }
   if(start==='eastern-stone-bridge'){
    const [x,z]=WIDE_LIGHT.eastRoutes.stone.anchor;
    if(w.canStand(x,z,.25)&&set(null,{x,z,y:w.height(x,z)},-.18))return;
   }
   if(start==='east-wood-bridge'||start==='moundlands'){
    const spec=start==='east-wood-bridge'?WIDE_LIGHT.eastExpansion.bridge:WIDE_LIGHT.eastExpansion.mounds;
    const [x,z]=spec.anchor;
    for(const [dx,dz] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]])if(w.canStand(x+dx,z+dz,.25)&&set(null,{x:x+dx,z:z+dz,y:w.height(x+dx,z+dz)},start==='east-wood-bridge'?-Math.PI/2:0))return;
   }
   if(start==='castle-ramparts'){
    for(const [x,z] of [[78.5,.75],[78.5,-.25],[78.5,-4]])if(w.canStand(x,z,.25)&&w.height(x,z)===WIDE_LIGHT.terrace.height&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-bridge'){
    const x=(WIDE_LIGHT.bridge.deck[0]+WIDE_LIGHT.bridge.deck[1])*.5;
    for(const z of [25.15,24.35,23.5])if(w.canStand(x,z,.32)&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-gatehouse'){
    const x=WIDE_LIGHT.masonry.gate.x;
    for(let z=14.75;z<=20.5;z+=.25)if(w.canStand(x,z,.32)&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-upper'||start==='castle-upper-east'||start==='castle-upper-tower'){
    const id=start==='castle-upper-east'?5:start==='castle-upper-tower'?36:3;
    const door=w.castleUpper?.doors.find(d=>d.id===id);
    if(door&&w.canStand(door.x,door.z+1.25,.23)&&set(null,{x:door.x,z:door.z+1.25,y:w.castleUpper.y},0))return;
   }
   if(start==='castle-footprints-ramparts'){
    for(const [x,z] of [[78.5,.75],[78.5,-.25],[78.5,-4]])
      if(w.canStand(x,z,.25)&&w.height(x,z)===WIDE_LIGHT.terrace.height&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-footprints'){
    for(const z of [-8,-7,-6])if(w.canStand(96,z,.23)&&set(null,{x:96,z,y:w.height(96,z)},0))return;
   }
   if(start==='west-terrace'){
    const [x,z]=WIDE_LIGHT.terrace.landings[0].foot;
    for(const front of [z+.50,z])if(w.canStand(x,front,.26)&&w.height(x,front)===WIDE_LIGHT.terrace.height&&set(null,{x,z:front,y:w.height(x,front)},Math.PI))return;
   }
   if(start==='castle-foliage'){
    for(const z of [-14.375,-14,-13.5])if(w.canStand(83.5,z,.29)&&set(null,{x:83.5,z,y:w.height(83.5,z)},0))return;
   }
   if(start==='castle-east-pocket'||start==='east-cellar'){
    const candidates=start==='east-cellar'?[[109,-16.63],[109.18,-17.02]]:[[109.2,-13.35],[109.25,-13.55],[107.8,-13.8]];
    for(const [x,z] of candidates)if(w.canStand(x,z,.23)&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-front-entry'||start==='castle-vestibule'){
    for(const z of [-12.10,-11.65,-10.5])
     if(w.canStand(96,z,.23)&&set(null,{x:96,z,y:w.height(96,z)},0))return;
   }
   if(start==='east-parterre'){
    for(const [x,z] of [[105.0,-1.25],[105.0,-.75],[104.95,-1.75]])
     if(w.canStand(x,z,.29)&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-east-garden'){
    for(const [x,z] of [[105,-7.75],[104.5,-7.5],[102.5,-8.5]])if(w.canStand(x,z,.29)&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='castle-roots'){
    for(const z of [-7.75,-8,-7.5])if(w.canStand(87,z,.29)&&set(null,{x:87,z,y:w.height(87,z)},0))return;
   }
   if(start==='castle-garden'){
    for(const [x,z] of [[83.5,-11.15],[83.5,-10.65],[85,-13]])if(w.canStand(x,z,.29)&&set(null,{x,z,y:w.height(x,z)},0))return;
   }
   if(start==='west-courtyard'){
    for(const [x,z] of [[85,-13],[85.75,-12],[81.5,-12]])if(w.canStand(x,z,.32)&&set(null,{x,z,y:w.height(x,z)},Math.PI))return;
   }
   if(start==='castle-approach'){
    const x=96.25;
    for(let z=-4.25;z>=-10;z-=.25)if(w.canStand(x,z)&&set(null,{x,z,y:w.height(x,z)},Math.PI))return;
   }
   if(start==='mountain-cave'){
    const m=mountainPassage.mouths[0],z=m.z+1.18;
    if(w.canStand(m.x,z)&&set(null,{x:m.x,z,y:w.height(m.x,z)},0))return;
   }
   if(start==='sanctuary'){
    // Select the verified crossing corridor using native passability on both sides.
    for(let z=-55;z<=-40;z+=.25){
     const s=areaAt(63.34,z);
     if(s?.id!==18||!free(s,63.34,z)||!w.canStand(64,z)||!w.canStand(64.72,z))continue;
     if(set(s,free(s,63.34,z),-Math.PI/2))return;
    }
   }
   set(null,walkWorld.at(3,-3),0);
  }).catch(e=>{$('status').textContent='Could not load the Light World terrain';console.error(e);});
  return true;
 }
 function wideBridge(x,z){
  return wideLight?.isWide(x,z)||wideLight?.legacy(x,z)&&[[.32,0],[-.32,0],[0,.32],[0,-.32]].some(([u,v])=>wideLight.isWide(x+u,z+v));
 }
 function walkWide(p,dx,dz){
  const cave=mountainPassage?.step(p,dx,dz);if(cave)return cave;
  if(!wideLight||(!wideBridge(p.x,p.z)&&!wideBridge(p.x+dx,p.z+dz)))return outdoorStep(p,dx,dz);
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.052));let q=p;
  for(let i=0;i<n;i++){
   const u=dx/n,v=dz/n,x=q.x+u,z=q.z+v,edge=wideBridge(q.x,q.z)||wideBridge(x,z);
   if(!edge&&!wideLight.legacy(x,z))return {...q,reason:'World edge'};
   const next=edge?wideLight.step(q,u,v):outdoorStep(q,u,v);
   if(next.reason||next.drop)return next;
   if(edge&&wideLight.legacy(x,z)){
    const legacy=areaAt(x,z);
    if(legacy&&!free(legacy,x,z,0))return {...q,reason:'Native obstacle'};
    if(!legacy&&walkWorld.hit(x,z,next.y))return {...q,reason:'Existing obstacle'};
   }
   q=next;
  }
  return {...q,reason:''};
 }
 function fullWorldCamera(x,z,y){
  if(walker.tunnel&&mountainPassage){const q=mountainPassage.sample(x,z);return q.r>mountainPassage.width-.14&&y<q.y+1.7;}
  if(!wideLight?.isWide(x,z))return null;
  const interior=wideLight.castleUpper?.camera(x,z,y+.50)??wideLight.castleVestibule?.camera(x,z,y+.50);if(interior!=null)return interior;
  const h=wideLight.height(x,z);
  const hedge=wideLight.hedgeTop?.(x,z);
  if(hedge!=null&&y<hedge+.08)return true;
  const cap=wideLight.bridgeRole(x,z)==='parapet'?h+wideLight.bridgeSpec(x,z).capHeight:wideLight.castleWallTop(x,z);
  return h===null||y+.50<h+.09||(cap!==null?y<cap+.06:(y<h+.54&&wideLight.staticSolid(x,z))||(y<h+1.55&&wideLight.oakHit(x,z)));
 }
 function drawWideLight(gl,attr,restore){
  if(!wideLight)return;
  const x=cameraMode==='map'?tx:walker.x,z=cameraMode==='map'?tz:walker.z;
  const pad=cameraMode==='map'?73:10,seen=new Set();
  for(const s of wideLight.segments){
   if(WIDE_LIGHT.legacy.includes(s.id)||x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad)continue;
   seen.add(s.id);
   if(!wideBuffers.has(s.id)){
    const b=gl.createBuffer(),v=[];
    const put=(p,n,c,k)=>{for(const i of [0,1,2,0,2,3])v.push(...p[i],...(typeof c==='function'?c(i):c),k,...n);};
    put.vertexTint=true;
    wideLight.mesh(s,put);
    for(const [x,z,family,variant,fitId,px,pz] of WIDE_LIGHT.trees[s.id]??[]){
     const fit=WIDE_LIGHT.footprints[fitId];
     if(fit?.[0].length)atlasRootRelief(fit,px,pz,wideLight.height,put);
     const key=family+':'+variant;
     if(!wideKit.has(key))wideKit.set(key,villageTreeAsset(family,variant));
     const asset=wideKit.get(key),base=wideLight.height(x,z);
     const y=base-.06,scale=family==='oak'?1.38:.72,h=family==='oak'?2.9+(variant%5)*.11:1.9,
      a=variant*1.241,c=Math.cos(a),d=Math.sin(a);
     for(const [[u,vy,w],col,mat,[nx,ny,nz]] of asset.mesh)
      vtx(x+scale*(u*c-w*d),y+vy*h,z+scale*(u*d+w*c),col,mat,nx*c-nz*d,ny,nx*d+nz*c);
    }
    function vtx(x,y,z,c,m,nx,ny,nz){v.push(x,y,z,...c,m,nx,ny,nz);}
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
    wideBuffers.set(s.id,[b,v.length/10]);
   }
   const [b,count]=wideBuffers.get(s.id);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);
   for(const [loc,off,size] of attr){if(loc>=0)gl.enableVertexAttribArray(loc),gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
   gl.drawArrays(gl.TRIANGLES,0,count);
  }
  for(const [id,[b]] of wideBuffers)if(!seen.has(id)){gl.deleteBuffer(b);wideBuffers.delete(id);}
  if(wideLight&&Math.abs(x-65)<44&&Math.abs(z+84)<42)drawMountain(gl,attr,false);
  restore();
 }
 function drawMountain(gl,attr,inside){
  if(!mountainPassage)return;
  let buffer=inside?caveBuffer:caveMouthBuffer;
  if(!buffer){
   const b=gl.createBuffer(),v=[];
   mountainPassage.render((p,n,c,m)=>{for(const i of [0,1,2,0,2,3])v.push(...p[i],...c,m,...n);},!inside);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
   buffer=[b,v.length/10];if(inside)caveBuffer=buffer;else caveMouthBuffer=buffer;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer[0]);
  for(const [loc,off,size] of attr){if(loc>=0)gl.enableVertexAttribArray(loc),gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  gl.drawArrays(gl.TRIANGLES,0,buffer[1]);
 }
