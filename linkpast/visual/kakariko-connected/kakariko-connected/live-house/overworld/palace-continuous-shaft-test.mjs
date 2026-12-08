import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const site=process.argv[2],html=fs.readFileSync(process.argv[3]??site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function cut(a,b){const i=html.indexOf(a);assert(i>=0,a);const j=html.indexOf(b,i+a.length);assert(j>i,b);return html.slice(i,j);}
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
const checked=vm.runInNewContext(cut('const ROM_PROP=','const APPROVED_OAK_PROFILE=')+
 cut('const WIDE_LIGHT=','const conn=(()=>{')+
 cut('const castleCellar85=(()=>{',' function geom(s){')+
 cut(' let palaceShaftFrame=null,',' function palaceShaftView(now){')+`
 const shaftLiftBrake=typeof palaceLiftBrake==='function'?palaceLiftBrake():null;
 const actual=makeWideLight(WIDE_LIGHT,bytes,()=>null,'radial',ROM_PROP);
 const wideLight=actual, bush=ROM_PROP.screens[28].find(r=>isPalaceBush({rec:r}));
 const isPalaceShaftOpen=()=>actual.propRemoved(bush);
 const native=Uint8Array.from(CASTLE_ROOM_DATA.rooms[85].grid.match(/../g),v=>parseInt(v,16));
 const room={id:85,type:'room',ox:-16,oz:-16,grid:castleCellar85.compactGrid(native)};
 const getScene=()=>room,free=(r,x,z,d)=>{
  for(const [dx,dz] of [[0,0],[d,0],[-d,0],[0,d],[0,-d]])if(!castleCellar85.belongs(r,Math.floor((x+dx-r.ox)*2),Math.floor((z+dz-r.oz)*2)))return null;
  return {x,z,y:castleCellar85.floorAt(r,x,z)};
 };
 let scene=null,walker,eye,trailWalk,lastEnter,cameraMode='third',pitch=-.18,yaw=.94,linkMoving,rollingUntil,dirty,roofPitch;
 let resets=0,lands=0,refreshes=0,now=1000;
 const indoors=()=>!!scene,resetDungeonObjects=()=>resets++,leavePropArea=()=>{},title=()=> 'Cellar',sceneBadge={};
 const nativeHouse={stopAssist(){}},$=()=>({}),performance={now:()=>now};
 const touchActor={cancelAction(){},land(){lands++;}},trail=[];
 const dungeonCue=x=>trail.push(x),refresh=()=>refreshes++;
 const begin=()=>{
  const point={x:120.68,z:-21.802,y:actual.height(120.68,-21.802)};
  walker={x:120.68,z:-22,y:point.y};eye={x:122.08,z:-22.28,y:point.y+1.39};
  const oldEye={...eye},closed=startPalaceDescent(point);
  if(!actual.clearProp(bush))throw Error('Cannot reveal original bush');
  const open=startPalaceDescent(point),eyeInWorld=cellarSocket().socket.outdoor(eye);
  const sameScene=scene, ticks=[];
  let i=0;
  while(walker.drop&&i++<120){now+=16.667;tickPalaceDescent(walker.drop,1/60);ticks.push({ ...lastShaftTrace, y:walker.y, x:walker.x,z:walker.z,sceneSame:scene===sameScene,sky:eye.y});}
  return {closed,open,point,oldEye,eyeInWorld,ticks,trace:lastShaftTrace,trail,resets,lands,refreshes};
 };
 ({begin,room,actual,bush,mod:castleCellar85,PALACE_HOLE,cellarSocket,free,look:typeof palaceLookAt==='function'?palaceLookAt:null})
 `,{bytes,URLSearchParams,location:{search:''}});
const slice=checked.begin();
assert.equal(slice.closed,false);assert.equal(slice.open,true);
for(const k of ['x','y','z'])assert(Math.abs(slice.oldEye[k]-slice.eyeInWorld[k])<1e-10,'camera world transform has no first-frame jump');
assert.deepEqual(Array.from(slice.trail),['entrance.pit.fall','entrance.pit.land']);
assert.equal(slice.resets,1);assert.equal(slice.lands,1);assert(slice.ticks.length>45&&slice.ticks.length<75);
assert(slice.ticks.every((q,i)=>q.sceneSame&&q.x===slice.ticks[0].x&&q.z===slice.ticks[0].z&&(!i||q.y<=slice.ticks[i-1].y)));
assert.equal(slice.trace.fade,false);assert.equal(slice.trace.phase,'landed');
assert(Math.abs(slice.trace.entry.x-slice.trace.landing.x)<1e-9&&Math.abs(slice.trace.entry.z-slice.trace.landing.z)<1e-9);
assert.equal(slice.ticks.at(-1).y,0);
const {socket}=checked.cellarSocket(),{room,mod}=checked;
const rounded=html.includes('const PALACE_APERTURE_SIDES=');
let freeFloors=0;
for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
 const x=120.5+i*.05,z=-21.5+j*.05,w={x,z,y:checked.actual.height(x,z)},p=socket.local(w);
 if(!socket.inside(p.x,p.z,rounded?.103:.125))continue;
 assert(checked.free(room,p.x,p.z,rounded?.103:.12),'every arrival point inside aperture has real floor below');
 freeFloors++;
}
assert(freeFloors>=160,freeFloors);
let faces=0,roofEdge=0,overlap=0;
const shell=[],aperture=[],sealed=[];
const emit=(arr,q,n,col,k)=>{
 for(const i of [0,1,2,0,2,3])arr.push(...q[i],...col,k,...n);
};
socket.shell((q,n,col,k)=>{
 faces++;assert(q.every(v=>v.every(Number.isFinite)));
 if(rounded){
  emit(shell,q,n,col,k);
  const wall=q.filter(v=>v[1]>3.58&&v[1]<4.50);
  if(wall.length===4){
   const c=q.reduce((o,v)=>o.map((x,i)=>x+v[i]/4),[0,0,0]);
   assert((socket.center.x-c[0])*n[0]+(socket.center.z-c[2])*n[2]>.005,'curved throat faces inward');
  }
  return;
 }
 const center=q.map(v=>mod.roofHeight(room,(v[0]-room.ox)*2,(v[2]-room.oz)*2));
 assert(q.every((v,i)=>v[1]>=center[i]-1e-9&&v[1]<=socket.top(v[0],v[2])+.013));
 if(q.filter((v,i)=>Math.abs(v[1]-center[i])<1e-9).length===2)roofEdge++;
 const a=q[0],b=q[1],c=q[2];const k1=[(b[1]-a[1])*(c[2]-a[2]),0,-(b[1]-a[1])*(c[0]-a[0])];assert(k1.reduce((s,x,i)=>s+x*n[i],0)>0,'inward lining');
});
mod.emitCeiling(room,(q,n)=>{if(Math.abs(n[1])>.1&&q.every(([x,,z])=>socket.inside(x,z)))overlap++;},true);
assert.equal(overlap,0);
if(rounded){
 assert.equal(faces,48*7);
 const [{turf,throat}]=socket.rings;
 assert(Math.abs(turf[0]-11)<1e-12&&throat[0]<11);
 assert(!socket.inside(socket.center.x+.43,socket.center.z+.43),'dirt corners are solid');
 for(const r of socket.rings){
  const r0=r.stone,outer=Math.max(Math.abs(r0[0]-socket.center.x),Math.abs(r0[2]-socket.center.z));
  assert(Math.abs(outer-.5)<1e-7);
 }
 for(const spec of [[0,0],[.12,-.12],[-.21,.11],[.17,.24]]){
  const p={x:socket.center.x+spec[0],z:socket.center.z+spec[1],y:0},v=checked.look(p,socket);
  const dy=socket.top(socket.center.x,socket.center.z)-.966;
  const dxy=dy/Math.tan(v.pitch),tx=p.x-dxy*Math.sin(v.yaw),tz=p.z-dxy*Math.cos(v.yaw);
  assert(socket.inside(tx,tz,.35),'look-up shortcut aims down the aperture axis');
 }
 socket.aperture((...a)=>emit(aperture,...a));socket.cap((...a)=>emit(sealed,...a));
 if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify({shell,aperture,sealed,center:socket.center}));
}else{assert.equal(faces,24);assert.equal(roofEdge,8);}
const land=cut(' function tickPalaceDescent(f,dt){',' function palaceShaftView(now){');
assert(!/\bset\(s,|fade\.classList/.test(land));
console.log({room:85,entrance:125,fallSeconds:+(slice.ticks.length/60).toFixed(2),entry:slice.trace.entry,
 landing:slice.trace.landing,exactMouthToVaultWalls:rounded?48:roofEdge,freeFloors,onceOnlyAudio:Array.from(slice.trail),noFade:true,rounded});
