// Lift rules: see snesrev/zelda3 src/player.c Link_HandleLiftables.
const propTiers={bush:0,stone:1,boulder:2};
function propAction(kind,level,mode){
 if(!(kind in propTiers))return false;
 return mode==='cut'?kind==='bush':Number.isInteger(level)&&level>=propTiers[kind];
}
function propFacing(p,yaw,o,r=1.27){
 const x=o.x-p.x,z=o.z-p.z,d=Math.hypot(x,z);
 return d<=r&&Math.abs(p.y-o.y)<.65&&(!d||(x*Math.sin(yaw)+z*Math.cos(yaw))/d>=.60);
}
 const nativeProps=[];
 let propSample=[],propLesson=false,propLevel=0,propHeld=null,propPending=null,propFlight=null,propPieces=null,propBuffer=null;
 const propKind={bush:'bush',dryBush:'bush',small:'stone',darkSmall:'boulder',large:'stone',darkLarge:'boulder'};
 function initProps(){
  if(nativeProps.length)return;
  data.parts.forEach(([n,v,f,c,,,anchor,tag],i)=>{
   if(tag!=='us-rom-bush'||!anchor||!f.length)return;
   const [x,y,z]=anchor;nativeProps.push({x,y,z,i,kind:'bush',v,f,c});
  });
 }
 function propInVillage(){return !scene&&!nativeHouse.inside(walker)&&!(typeof shellInside==='function'&&shellInside())&&!wideLight?.isWide(walker.x,walker.z);}
 function propOutdoors(){return !indoors()&&!nativeHouse.inside(walker)&&!(typeof shellInside==='function'&&shellInside());}
 function propWide(){
  if(!propOutdoors()||!ROM_PROP_MODE||!wideLight?.isWide(walker.x,walker.z))return [];
  const id=wideLight.idAt(walker.x,walker.z);
  return romPropRecords(ROM_PROP,id).flatMap(rec=>{
   const kind=propKind[rec[0]];if(!kind)return [];
   const [x,z]=romPropPosition(rec);
   if(Math.hypot(x-walker.x,z-walker.z)>1.48||!wideLight.canClearProp(rec))return [];
   const y=wideLight.height(x,z);
   return Number.isFinite(y)?[{x,y,z,kind,rec,screen:id}]:[];
  });
 }
 function nearbyProp(mode){
  if(!propOutdoors())return null;initProps();
  let best=null,distance=Infinity;
  const props=propInVillage()?[...nativeProps,...propSample]:propWide();
  for(const o of props){
   if(o.gone||removed.has(o.i)||mode==='cut'&&o.kind!=='bush'||!propFacing(walker,linkYaw,o,mode==='cut'?1.47:1.27))continue;
   const d=Math.hypot(o.x-walker.x,o.z-walker.z);if(d<distance){best=o;distance=d;}
  }
  return best;
 }
 function startPropLesson(level){
  if(!gl||!worldReady)return false;
  // Snap test stones to the live walk mesh instead of stamping unknown ROM rocks.
  const starts=[[2.5,-2.5],[3,-4],[2,-2.5],[2.5,-2]];
  for(const [x,z] of starts){
   const p=walkWorld.at(x,z);if(!p)continue;
   const anchors=[[0,-1.08],[1.2,-1.63],[-1.18,-1.70]].map(([dx,dz])=>walkWorld.at(x+dx,z+dz));
   if(anchors.some(q=>!q||Math.abs(q.y-p.y)>.22||walkWorld.step(p,q.x-p.x,q.z-p.z).reason))continue;
   leavePropArea();
   if(!set(null,p,0))return false;
   propLesson=true;propLevel=level;propHeld=propPending=propFlight=propPieces=null;
   propSample=anchors.map((q,i)=>({...q,kind:['bush','stone','boulder'][i],lesson:true}));
   msg('Lift practice · '+['Bare hands','Power Glove','Titan’s Mitt'][level]);refresh();dirty=true;return true;
  }
  return false;
 }
 function stopPropLesson(){leavePropArea();propSample=[];propLesson=false;propLevel=0;propPending=propFlight=propPieces=null;dirty=true;refresh();}
 function interactProp(){
  if(!touchActor||walker.drop||propPending)return false;
  if(propHeld){
   if(!touchActor.action('propThrow'))return false;
   propPending={mode:'throw',o:propHeld};return true;
  }
  const o=nearbyProp('lift');if(!o)return false;
  if(!propAction(o.kind,propLevel,'lift')){
   msg(o.kind==='boulder'?'Requires Titan’s Mitt':'Requires the Power Glove');return true;
  }
  if(touchActor.swordDrawn){if(touchActor.action('stow'))msg('Sword away first · tap A again');return true;}
  if(!touchActor.action('propLift'))return false;
  propPending={mode:'lift',o};return true;
 }
 function invalidatePropOwner(id){
  const old=wideBuffers.get(id);if(old&&gl)gl.deleteBuffer(old[0]);wideBuffers.delete(id);
 }
 function selectPropLevel(level){propLevel=level;msg('Test loadout · '+['Bare hands','Power Glove','Titan’s Mitt'][level]);refresh();}
 function eraseProp(o){
  if(o.rec){
   if(!wideLight.clearProp(o.rec))return false;
   invalidatePropOwner(o.screen);
  }else if(o.i!==undefined)removed.add(o.i);else o.gone=true;
  return true;
 }
 function propCue(event){
  const now=performance.now();
  if(event==='sword.contact'&&!propHeld&&!propPending){
   const o=nearbyProp('cut');if(!o)return;
   if(!eraseProp(o))return;propPieces={...o,start:now,until:now+420};dirty=true;msg('Bush cut');refresh();
  }
  if(event==='prop.lift'&&propPending?.mode==='lift'){
   const {o}=propPending;propPending=null;if(!propOutdoors()||!propFacing(walker,linkYaw,o)||!eraseProp(o))return;
   propHeld=o;touchActor?.setCarrying(true);dirty=true;msg('Carrying · tap A to throw');refresh();
  }
  if(event==='prop.throw'&&propPending?.mode==='throw'&&propHeld){
   const o=propHeld,p=touchActor?.holdPoint;
   propHeld=null;propPending=null;touchActor?.setCarrying(false);
   const step=walkWide(walker,Math.sin(linkYaw)*2.6,Math.cos(linkYaw)*2.6);
   const landing=step.drop?walker:step;
   propFlight={o,from:p??{x:walker.x,y:walker.y+1.3,z:walker.z},to:landing,start:now,until:now+490};
   msg('Thrown');dirty=true;refresh();
  }
 }
 function cancelProp(){propPending=null;}
 function leavePropArea(){if(!propHeld)return;const o=propHeld;propHeld=null;propPending=null;touchActor?.setCarrying(false);if(o.rec){wideLight?.restoreProp(o.rec);invalidatePropOwner(o.screen);}else if(o.i!==undefined)removed.delete(o.i);else o.gone=false;}
 function cannotStepProp(p,dx,dz){
  return propPending?.mode==='lift'||propPending?.mode==='throw'||propInVillage()&&propSample.some(o=>!o.gone&&Math.abs(p.y-o.y)<.50&&Math.hypot(p.x+dx-o.x,p.z+dz-o.z)<(o.kind==='boulder'?.64:.53)&&Math.hypot(p.x+dx-o.x,p.z+dz-o.z)<Math.hypot(p.x-o.x,p.z-o.z));
 }
 function renderProps(gl,attr,restore,now){
  if(!propOutdoors()||cameraMode!=='third')return;
  if(!propSample.length&&!propHeld&&!propFlight&&!propPieces)return;
  const out=[];
  function put(a,b,d,col){
   const u=b.map((t,i)=>t-a[i]),v=d.map((t,i)=>t-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
   for(const q of [a,b,d])out.push(...q,...col,0,...n.map(t=>t/l));
  }
  function emit(o,x,y,z,k=1){
   if(o.rec){romPropDraw(ROM_PROP.models[o.rec[0]],x,y,z,out,k);return;}
   if(o.v){
    const c=o.c.map(v=>v/255);
    const at=i=>[(o.v[i][0]-o.x)*k+x,(o.v[i][1]-o.y)*k+y,(o.v[i][2]-o.z)*k+z];
    for(const f of o.f)put(at(f[0]),at(f[1]),at(f[2]),c);return;
   }
   const r=(o.kind==='boulder'?.46:.34)*k, h=(o.kind==='boulder'?.66:.49)*k;
   const col=o.kind==='bush'?[.16,.48,.22]:o.kind==='stone'?[.58,.55,.49]:[.34,.35,.38],N=8;
   const ring=(i,size,Y)=>{const a=i/N*Math.PI*2;return [x+Math.sin(a)*r*size,y+Y*h,z+Math.cos(a)*r*size];};
   for(let i=0;i<N;i++){
    const a=ring(i,.78,.05),b=ring(i+1,.78,.05),c=ring(i+1,1,.52),d=ring(i,1,.52),e=ring(i,.48,.94),f=ring(i+1,.48,.94);
    const tint=col.map(v=>v*(i%2?.94:1.05));
    put(a,b,c,tint);put(a,c,d,tint);put(d,c,f,tint);put(d,f,e,tint);put(e,f,[x-.10*r,y+h,z],col);
   }
  }
  if(propInVillage())for(const o of propSample)if(!o.gone)emit(o,o.x,o.y,o.z);
  if(propHeld){
   const p=touchActor?.holdPoint??{x:walker.x,y:walker.y+1.3,z:walker.z};
   emit(propHeld,p.x,p.y,p.z,propHeld.kind==='boulder'?.90:.92);
  }
  if(propFlight){
   const {o,from,to,start,until}=propFlight,t=Math.min(1,(now-start)/(until-start));
   emit(o,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t+2*t*(1-t),from.z+(to.z-from.z)*t,.93);
   if(t===1){propPieces={...o,x:to.x,y:to.y,z:to.z,v:null,start:now,until:now+290};propFlight=null;}
  }
  if(propPieces){
   const o=propPieces,t=Math.min(1,(now-o.start)/(o.until-o.start)),c=o.kind==='bush'?[.18,.55,.27]:[.53,.48,.41];
   for(let i=0;i<8;i++){const a=i*Math.PI/4,x=o.x+Math.sin(a)*t*.64,z=o.z+Math.cos(a)*t*.64,y=o.y+.12+(i%3+1)*.48*t*(1-t),r=.09*(1-t);put([x-r,y,z],[x+r,y,z+.05],[x,y+.12*(1-t),z-.08],c);}
   if(t===1)propPieces=null;
  }
  if(!out.length)return;
  propBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,propBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
  for(const [loc,off,size] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  gl.drawArrays(gl.TRIANGLES,0,out.length/10);restore();
 }
