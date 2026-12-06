/* One scene loader; V32 village and Link rig remain the base. */
const conn=(()=>{
 const dataRoot='./world/', world=CONNECTED_WORLD, blocked=new Set([1,2,3,8,11,32,38,39,67,70,...Array.from({length:16},(_,i)=>80+i),...Array.from({length:14},(_,i)=>176+i)]),portals=world.portals.filter(p=>p.id!==126).sort((a,b)=>a.area-b.area||a.id-b.id);
 const names={0:'Kakariko Village',...Object.fromEntries(Object.values(world.areas).map(a=>[a.id,a.name]))};
 const offsets={13:[6.5,-20.3],14:[10.5,-20.3],97:[1,-20.23],57:[-20.13,-18.72],128:[-26,-19.08],62:[21.03,-3.91],63:[-19,-8.01],64:[8.06,10.04],66:[9.03,25.01],67:[8.5,17.9],68:[20.03,9.06],74:[-25.01,25.01],75:[-6.97,11.01],70:[-3.98,22.04]};
 const dir={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]},opp={n:'s',s:'n',e:'w',w:'e'};
 const baseOrigin={24:[-32,-32],25:[0,-32],32:[-32,0],33:[0,0]};
 const routes=world.routes.flatMap(([a,b,d,runs])=>runs.map((range,j)=>({id:a+'-'+b+'-'+j,a,b,d,range})));
 const imageCache=new Map(),grids=new Map(),geometry=new Map();let scene=null,worldReady=false, focus=null,lastEnter=0;
 const doorCache=new Map(),locCache=new Map(),reachableCache=new Map();
 const near=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
 const tile=(s,x,z)=>{const a=Math.floor((x-s.ox)*2),b=Math.floor((z-s.oz)*2);return a>=0&&b>=0&&a<64&&b<64?s.grid[b*64+a]:-1;};
 function hard(k,room){return k<0||blocked.has(k)||(room&&(k===4||k>=108&&k<=121));}
 function getScene(type,id,p=null){
  const base=type==='room'?world.rooms[id]:world.areas[id];
  if(!grids.has(base.image))grids.set(base.image,new Uint8Array(base.grid.match(/../g).map(s=>parseInt(s,16))));
  return {type,id,base,portal:p,ox:type==='room'?-16:base.origin[0],oz:type==='room'?-16:base.origin[1],grid:grids.get(base.image)};
 }
 function free(s,x,z,r=.16){
  if(!s)return walkWorld.at(x,z);
  for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(hard(tile(s,x+dx,z+dz),s.type==='room'))return null;
  return {x,y:0,z};
 }
 function find(s,x,z,max=2,pred=()=>true){
  for(let r=0;r<=max+.001;r+=.15)for(let i=0,n=Math.max(1,Math.ceil(r*21));i<n;i++){
   const t=i*2*Math.PI/n,p=free(s,x+r*Math.cos(t),z+r*Math.sin(t));if(p&&pred(p))return p;
  }
  return null;
 }
 function exitsFor(s){
  if(s?.type!=='room')return [];
  if(reachableCache.has(s.portal.id))return reachableCache.get(s.portal.id);
  const start=doorInside(s,s.portal);if(!start)return [];
  const idx=(x,z)=>[Math.floor((x-s.ox)*2),Math.floor((z-s.oz)*2)];
  const q=[idx(start.x,start.z)],seen=new Set([q[0].join(',')]);
  for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of Object.values(dir)){
   const a=x+dx,b=z+dz,k=a+','+b;if(seen.has(k)||!free(s,s.ox+a*.5+.25,s.oz+b*.5+.25))continue;
   seen.add(k);q.push([a,b]);
  }}
  const e=portals.filter(p=>{if(p.room!==s.id||p.hole)return false;const a=doorInside(s,p);return a&&seen.has(idx(a.x,a.z).join(','));});
  reachableCache.set(s.portal.id,e);return e;
 }
 function doorOutside(p){
  if(doorCache.has('out'+p.id))return doorCache.get('out'+p.id);
  const s=p.area?getScene('area',p.area):null,[x,z]=offsets[p.id]??[p.wx,p.wz];
  const north=p.id===67;const q=find(s,x,z+(north?-1.15:1.15),2.8,q=>north?q.z<z+.1:q.z>z-.15)||find(s,x,z,4.5);doorCache.set('out'+p.id,q);return q;
 }
 function doorInside(s,p){
  if(doorCache.has('in'+p.id))return doorCache.get('in'+p.id);
  const x=s.ox+(p.spawn[0]+8)/16,z=s.oz+(p.spawn[1]+13)/16;
  const inward=p.hole?0:p.spawn[1]<60?1:-1;
  const q=find(s,x,z+inward*.85,3);doorCache.set('in'+p.id,q);return q;
 }
 const currentOutside=()=>scene?.type==='area'?scene.id:0;
 function routeLoc(r,from){
  const key=r.id+':'+from;if(locCache.has(key))return locCache.get(key);
  const fromA=from===r.a, side=fromA?r.d:opp[r.d],id=fromA?r.a:r.b, o=baseOrigin[id]??world.areas[id].origin;
  const s=baseOrigin[id]?null:getScene('area',id),[dx,dz]=dir[side],lo=r.range[0]*.5,hi=r.range[1]*.5;
  const point=(k,depth)=>[o[0]+(dx?(dx>0?32-depth:depth):k),o[1]+(dz?(dz>0?32-depth:depth):k)];
  const center=(lo+hi)*.5;let p=null;
  for(const depth of [.84,1.15,1.45,1.8,2.15,2.65,3.15,3.65])for(let shift=0;shift<(hi-lo)*.50&&!p;shift+=.22)for(const sign of [1,-1]){
   const [x,z]=point(center+shift*sign,depth);p=free(s,x,z);if(p)break;
  }
  // Older terrain stops short of a few original edge tiles. Use closest safe trailhead.
  if(!p){const [x,z]=point(center,1.85);p=find(s,x,z,5.5);}
  const loc=p?{p,side,s,point,lo,hi}:null;locCache.set(key,loc);return loc;
 }
 const available=routes.filter(r=>routeLoc(r,r.a)&&routeLoc(r,r.b));
 function outsideRoutes(){if(scene?.type==='room')return [];return available.flatMap(r=>{
  const from=baseOrigin[r.a]&&!scene?r.a:(!scene&&baseOrigin[r.b]?r.b:currentOutside()===r.a?r.a:currentOutside()===r.b?r.b:null);
  return from===null?[]:[{r,from,to:from===r.a?r.b:r.a,loc:routeLoc(r,from)}];
 });}
 const escapeBtn=document.createElement('button');escapeBtn.textContent='Exit interior';escapeBtn.hidden=true;escapeBtn.className='conn-exit';
 const playBtn=document.createElement('button');playBtn.textContent='Go inside';playBtn.hidden=true;playBtn.id='conn-action';
 const guideBtn=document.createElement('button');guideBtn.textContent='Map & doors';guideBtn.id='conn-guide';
 const sceneBadge=document.createElement('span');sceneBadge.className='conn-badge';sceneBadge.textContent=names[0];
 const dialog=document.createElement('dialog');dialog.className='conn-guide';
 const fade=document.createElement('div');fade.className='conn-fade';
 const display=document.createElement('button');display.id='conn-display';display.textContent='View tools';display.onclick=()=>{const on=$('bar').classList.toggle('conn-more');display.textContent=on?'Hide tools':'View tools';};btnThird.classList.add('conn-main');
 document.body.append(dialog,fade);const bar=$('bar');bar.insertBefore(guideBtn,btnThird.nextSibling);bar.insertBefore(display,guideBtn.nextSibling);bar.insertBefore(sceneBadge,display.nextSibling);$('fpsControls').append(playBtn,escapeBtn);
 const title=s=>s?.type==='room'?s.portal.pretty:s?names[s.id]:names[0];
 function indoors(){return scene?.type==='room';}
 function set(s,p,heading=0){
  if(!p)return false;
  if(cameraMode!=='third')setCameraMode('third');
  scene=s;walker={...p};yaw=heading;linkYaw=heading+Math.PI;pitch=s?.type==='room'?-.46:-.31;
  linkMoving=false;linkMotionTime=0;clearCameraInput();updateGroundCamera();
  sceneBadge.textContent=title(s);$('cameraHint').textContent=title(s)+' · left stick moves · drag to orbit';
  escapeBtn.hidden=!indoors();lastEnter=performance.now();fade.classList.remove('pulse');void fade.offsetWidth;fade.classList.add('pulse');dirty=true;refresh();return true;
 }
 function enter(p){const s=getScene('room',p.room,p);return set(s,doorInside(s,p),p.spawn[1]<60?Math.PI:0);}
 function leave(p){if(!p)return false;return set(p.area?getScene('area',p.area):null,doorOutside(p),Math.PI);}
 function cross(r,from){const to=from===r.a?r.b:r.a, loc=routeLoc(r,to);return !!loc&&set(loc.s,loc.p,{n:Math.PI,s:0,e:-Math.PI/2,w:Math.PI/2}[loc.side]);}
 function select(){
  if(indoors()){
    let best=null;
    for(const p of exitsFor(scene)){const q=doorInside(scene,p);const d=q?near(walker,q.x,q.z):999;if(d<1.12&&(!best||d<best.d))best={d,label:'Exit · '+p.pretty,call:()=>leave(p),p};}
    return best;
  }
  const candidates=[];
  for(const p of portals.filter(p=>p.area===currentOutside())){const q=doorOutside(p);if(q){const d=near(walker,q.x,q.z);if(d<1.42)candidates.push({d,label:(p.hole?'Drop into ':'Enter ')+p.pretty,call:()=>enter(p),p});}}
  for(const {r,from,to,loc} of outsideRoutes()){const d=near(walker,loc.p.x,loc.p.z);if(d<1.55)candidates.push({d,label:'Continue · '+(names[to]??names[0]),call:()=>cross(r,from),r});}
  return candidates.sort((a,b)=>a.d-b.d)[0]??null;
 }
 function refresh(){if(!worldReady)return;focus=select();const label=focus?.label??'';if(playBtn.textContent!==label)playBtn.textContent=label;playBtn.hidden=cameraMode==='map'||!focus;escapeBtn.hidden=!indoors()||cameraMode==='map';}
 function act(){if(!focus)return false;return focus.call();}
 function walk(p,dx,dz){
  if(!scene)return walkWorld.step(p,dx,dz);
  let q=p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));
  for(let i=0;i<n;i++){const a=free(scene,q.x+dx/n,q.z+dz/n);if(!a)return {...q,reason:'wall, obstacle or edge'};q=a;}
  return {...q,reason:''};
 }
 function auto(m){
  if(performance.now()-lastEnter<700||cameraMode==='fly'||indoors())return false;
  for(const {r,from,loc} of outsideRoutes()){
   const [x,z]=dir[loc.side];if(m.dx*x+m.dz*z<=.01)continue;
   const d=near(walker,loc.p.x,loc.p.z);
   if(d<.66)return cross(r,from);
  }
  return false;
 }
 function section(h,actions){const box=document.createElement('section'),t=document.createElement('h3');t.textContent=h;box.append(t);for(const [label,func,isHelp] of actions){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{dialog.close();func();};if(isHelp)b.setAttribute('aria-label',isHelp);box.append(b);}if(actions.length)dialog.append(box);}
 function guide(){
  dialog.replaceChildren();const h=document.createElement('h2');h.textContent=title(scene);dialog.append(h);
  const sub=document.createElement('p');sub.textContent=indoors()?'Walk to a door or use an exit below. Original tile graphics and collision; furnishings are a first 3D pass.':'Walk to a doorway or trail and tap the prompt. The shortcuts below place Link at a starting spot without changing the original map.';dialog.append(sub);
  if(indoors()) section('Doors out',exitsFor(scene).map(p=>[p.pretty,()=>leave(p)]));
  else {
   section('Building entrances',portals.filter(p=>p.area===currentOutside()&&doorOutside(p)).map(p=>[p.pretty,()=>{set(scene,doorOutside(p),p.id===67?Math.PI:0);if(p.hole)refresh();}]));
   section('Paths out',outsideRoutes().map(({to,loc})=>[(names[to]??names[0])+(to===16?(loc.p.x<-17?' · west path':' · east path'):''),()=>set(scene,loc.p,{n:0,s:Math.PI,e:-Math.PI/2,w:Math.PI/2}[loc.side])]));
  }
  section('Navigation',[['Back to village square',()=>set(null,walkWorld.at(3,-3),0)],['Close map',()=>{}]]);
  dialog.showModal();
 }
 guideBtn.onclick=guide;playBtn.onclick=act;
 escapeBtn.onclick=()=>{const e=exitsFor(scene);if(!e.length)return;leave(e.find(x=>x.id===scene.portal.id)||e[0]);};
 window.addEventListener('keydown',e=>{if(e.code==='KeyF'&&!dialog.open&&cameraMode!=='map'&&focus){e.preventDefault();act();}});
 worldReady=true;
 function cam(x,z,y){return scene?tile(scene,x,z)!==-1&&hard(tile(scene,x,z),indoors())&&y<(indoors()?2.4:2.1):null;}
 function geom(s){
  if(geometry.has(s.base.image))return geometry.get(s.base.image);
  const v=[];const put=(q,n,col,k=0)=>{for(const i of [0,1,2,0,2,3])v.push(...q[i],...col,k,...n);};
  const flat=(x,z,x1,z1,y,c,k)=>put([[x,y,z],[x,y,z1],[x1,y,z1],[x1,y,z]],[0,1,0],c,k);
  const box=(x,z,w,d,h,c,y=0)=>{
   const a=x+w,b=z+d;flat(x,z,a,b,y+h,c,0);
   put([[x,y,z],[x,y+h,z],[a,y+h,z],[a,y,z]],[0,0,-1],c);
   put([[x,y,b],[a,y,b],[a,y+h,b],[x,y+h,b]],[0,0,1],c);
   put([[x,y,z],[x,y,b],[x,y+h,b],[x,y+h,z]],[-1,0,0],c);
   put([[a,y,z],[a,y+h,z],[a,y+h,b],[a,y,b]],[1,0,0],c);
  };
  flat(s.ox,s.oz,s.ox+32,s.oz+32,-.021,[1,1,1],29);
  if(s.type==='room'){
   for(let iz=0;iz<64;iz++)for(let ix=0;ix<64;ix++){
    if(s.grid[iz*64+ix]!==1)continue;
    const x=s.ox+ix/2,z=s.oz+iz/2;
    const at=(j,k)=>j>=0&&k>=0&&j<64&&k<64?s.grid[k*64+j]:1;
    for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
     const a=at(ix+dx,iz+dz);if(a===1||a===4)continue;
     const h=1.48;
     if(dx)box(x+(dx>0?.36:0),z,.14,.5,h,[.33,.25,.19]);
     else box(x,z+(dz>0?.36:0),.5,.14,h,[.36,.27,.22]);
    }
   }
   for(const o of s.base.objects){
    const x=s.ox+o.x/2,z=s.oz+o.y/2,n=o.n??'',sz=Number((o.s??'0').split('*')[0])||0;
    if(/Bed/.test(n)){box(x,z,1.74,2.05,.42,[.35,.20,.13]);box(x+.10,z+.25,1.52,1.68,.14,[.57,.30,.20],.42);box(x+.17,z+.20,1.25,.45,.12,[.84,.75,.58],.51);}
    else if(/Table \/ Rock/.test(n)){box(x+.04,z+.04,1.0+sz*.45,.86+sz*.25,.59,[.40,.22,.12]);box(x,z,1.10+sz*.45,.96+sz*.25,.09,[.57,.33,.16],.59);}
    else if(/Bookshelf|4F-Shelf/.test(n)){box(x,z,1.15+sz*.36,.42,1.29,[.38,.22,.13]);for(let j=0;j<5;j++)box(x+.10+j*.17,z+.425,.12,.06,.19,[.47+.045*j,.27,.16],.71);}
    else if(/Barrel|Pot|Chest|Chair|4C-Bar|Forge/.test(n)){const w=/4C-Bar/.test(n)?1.3+sz*.6:.60;box(x+.13,z+.13,w,.62,/Chest|Chair/.test(n)?.43:.64,/Forge/.test(n)?[.28,.24,.21]:[.48,.29,.17]);}
   }
  }else{
   for(let iz=1;iz<63;iz++)for(let ix=1;ix<63;ix++){
    const k=s.grid[iz*64+ix];if(k!==1&&k!==2&&k!==3&&k!==0x26)continue;
    const x=s.ox+ix/2,z=s.oz+iz/2;
    if(s.grid[(iz+1)*64+ix]===k&&s.grid[iz*64+ix+1]===k)continue;
    if((ix+iz)%4===0)box(x+.06,z+.06,.33,.34,k===38?1.0:.52,k===38?[.43,.37,.25]:[.23,.33,.19]);
   }
  }
  const ret=new Float32Array(v);geometry.set(s.base.image,ret);return ret;
 }
 let buf=null,texLoc=null,rectLoc=null;
 function render(gl,program,attr,restore){
  if(!scene)return false;
  const s=scene;
  if(!buf){buf=gl.createBuffer();texLoc=gl.getUniformLocation(program,'connSampler');rectLoc=gl.getUniformLocation(program,'connRect');}
  if(!imageCache.has(s.base.image)){
   const t=gl.createTexture(),img=new Image(); imageCache.set(s.base.image,t);
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([80,67,58,255]));
   img.onload=()=>{gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);dirty=true;};img.src=dataRoot+s.base.image;
  }
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,imageCache.get(s.base.image));gl.uniform1i(texLoc,5);gl.uniform4f(rectLoc,s.ox,s.oz,32,32);gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(gl.getUniformLocation(program,'shadowEnabled'),0);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);const verts=geom(s);
  if(buf.image!==s.base.image){gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);buf.image=s.base.image;}
  for(const [loc,off,size] of attr){if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  gl.drawArrays(gl.TRIANGLES,0,verts.length/10);restore();return true;
 }
 return {render,active:()=>!!scene,indoors,reset:()=>{scene=null;sceneBadge.textContent=names[0];refresh();},cam,walk,auto,refresh,debug:()=>({scene:scene?.base.image,location:title(scene),focus:focus?.label,walker:{...walker},entryCount:portals.length,routes:available.map(r=>r.id),anchors:portals.map(p=>{const s=getScene('room',p.room,p);return [p.id,!!doorOutside(p),!!doorInside(s,p),exitsFor(s).map(x=>x.id)];})})};
})();
window.connectedVillage=conn.debug;
