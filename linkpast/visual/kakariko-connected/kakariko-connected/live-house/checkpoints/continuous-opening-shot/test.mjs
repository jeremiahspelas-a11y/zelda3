import assert from 'node:assert/strict';
import vm from 'node:vm';
import {mkdtemp,copyFile,mkdir,symlink,readFile,rm} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=new URL('../../dist/connected-village/',import.meta.url),assetDir=new URL('uncle-equipment/',dir);
const temp=await mkdtemp(path.join(tmpdir(),'uncle-stage-'));
try{
 await mkdir(path.join(temp,'uncle-equipment'));
 await symlink(fileURLToPath(new URL('young/',dir)),path.join(temp,'young'));
 await copyFile(new URL('uncle_actor.js',assetDir),path.join(temp,'uncle-equipment','uncle_actor.mjs'));
 for(const name of ['guardian-game.glb','uncle-sword.glb','uncle-shield.glb'])await symlink(fileURLToPath(new URL(name,assetDir)),path.join(temp,'uncle-equipment',name));
 registerHooks({resolve:(s,c,next)=>s==='three'?{url:new URL('young/vendor/three.module.min.js',dir).href,shortCircuit:true}:next(s,c)});
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:64,height:64});
 globalThis.ProgressEvent=class{constructor(t,p){Object.assign(this,p);this.type=t;}};
 const orig=globalThis.fetch;
 globalThis.fetch=async(input,...args)=>{
  const u=new URL(input?.url??input);if(u.protocol!=='file:')return orig(input,...args);
  const b=await readFile(u);return new Response(b,{headers:{'Content-Length':String(b.length)}});
 };
 const T=await import('three');
 const {importUncle,UNCLE_WORLD_SCALE:S}=await import(pathToFileURL(path.join(temp,'uncle-equipment','uncle_actor.mjs')));
 let mesh,groups=0;
 const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),bufferData(_,data){mesh=data.slice();},drawArrays(){groups++;}},{get:(t,p)=>t[p]??(()=>{})});
 const actor=await importUncle(gl,{},[],()=>{});
 const rig=actor.rig,V=(...coords)=>new T.Vector3(...coords),at=n=>rig.bone(n).getWorldPosition(V());
 const html=await readFile(new URL('index.html',dir),'utf8'),bytes=new Uint8Array(await readFile(new URL('world/light-field.bin',dir)));
 const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+a.length));
 const g=vm.runInNewContext(cut('const ROM_PROP=','const APPROVED_OAK_PROFILE=')+cut('const WIDE_LIGHT=','const conn=(()=>{')+`
  const world=makeWideLight(WIDE_LIGHT,bytes,()=>null,'radial',ROM_PROP);
  const home=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,world.height).limits.find(p=>p.model.id==='link-home');
  const plan=linkHomePlan(home),layout=linkOpeningLayout(home,plan),marks=linkHomeStage(home,plan,layout);
  ({home,plan,layout,marks,openingStagePose,openingChairPose,openingStageCamera,orientOpeningShot,linkHomeFloorBlocked,linkHomeRack,openingGearTimes,PREP_MS,stormUnclePath,openingDoorGrip,openingUnlatchAt,openingReleaseAt,OPENING_DEPARTURE_MS,ESTABLISH_MS,makeLinkHomeDoor,world})
 `,{bytes,URLSearchParams,location:{search:''}});
 const {home,plan,layout,marks,openingGearTimes:times}=g;
 const pose=t=>g.openingStagePose(marks,home,t);
 const draw=(spot,now=0)=>{
  groups=0; actor.draw(now,spot);
  assert(groups>0&&mesh?.every(Number.isFinite),'finite upload from real rig');
 };
 const ext=(part=null)=>{
  let mi=V(Infinity,Infinity,Infinity),ma=V(-Infinity,-Infinity,-Infinity);
  const [lo,hi]=part??[0,mesh.length];
  for(let j=lo;j<hi;j+=12){const pt=V(mesh[j],mesh[j+1],mesh[j+2]);mi.min(pt);ma.max(pt);}
  return {mi,ma};
 };
 const rack=g.linkHomeRack(home,plan),seat=g.openingChairPose(marks,home,2800);
 draw(seat);
 // Evaluate the exact render transform for ALL skinned mesh vertices. The
 // max opening ceiling cannot hide a hovering actor or a false pickup.
 let sitBottom=ext().mi.y;
 let still=pose(3450);
 draw(still);
 const standingBottom=ext().mi.y;
 assert(Math.abs(standingBottom-home.y-.009)<.002,[standingBottom,home.y]);
 assert(Math.abs(sitBottom-home.y-.009)<.09,[sitBottom,home.y]);
 const p1=g.openingChairPose(marks,home,1610),p2=g.openingChairPose(marks,home,2820);
 assert(p1.stage.seated<.02&&p2.stage.seated===1&&p2.x>p1.x+.09);
 assert(pose(560).stage.seated>.32&&pose(560).stage.seated<.75);
 assert(pose(times.rise).stage.seated===0&&pose(times.rise).stage.seatPlant===1);
 // Check mount position as uploaded to GL, not just in IK computations:
 // before and on acquisition, the same final vertex range must stay put.
 const parts=[];
 const origDraw=gl.drawArrays;gl.drawArrays=(type,off,len)=>{parts.push([off*12,(off+len)*12]);origDraw();};
 function sortedParts(spot){
  parts.length=0;draw(spot);
  return parts.map(r=>ext(r));
 }
 for(const [id,t] of [['sword',times.sword],['shield',times.shield]]){
  const before=sortedParts(pose(t-.001)),after=sortedParts(pose(t));
  const m=rack[id];
  const candidates=after.map((b,i)=>({b,i,d:Math.min(Math.abs(b.mi.x-m.x),Math.abs(b.ma.x-m.x))+Math.min(Math.abs(b.mi.z-m.z),Math.abs(b.ma.z-m.z))}))
   .filter(o=>o.b.ma.x>m.x-.16 && o.b.mi.x<m.x+.16 && o.b.ma.z>m.z-.15 && o.b.mi.z<m.z+.15 && o.b.ma.y>m.y-.075&&o.b.mi.y<m.y+.075)
   .sort((a,b)=>a.d-b.d);
  assert(candidates.length,id+' is at the real peg height');
  for(const {b,i} of candidates.slice(0,1))assert(b.mi.distanceTo(before[i].mi)<.004&&b.ma.distanceTo(before[i].ma)<.004,id+' mounted and carried mesh meet at contact');
 }
 // The corner must actually be behind the pillow and frame both the
 // sleeper and Uncle in landscape and a narrow Android portrait.
 const subject=pose(0);
 const overhead=g.openingStageCamera(marks,home,layout,'begin',0,0,null,subject,false);
 const corner=g.openingStageCamera(marks,home,layout,'zelda',0,0,null,subject,false);
 assert(Math.hypot(overhead.target[0]-layout.x,overhead.target[2]-layout.z)<.09);
 assert(corner.eye[0]<layout.x&&corner.eye[2]<layout.z-.5);
 const visible=(s,p,aspect)=>{
  const {eye,yaw,pitch,lens}=g.orientOpeningShot(s);
  const [x,y,z]=p.map((v,i)=>v-[eye.x,eye.y,eye.z][i]);
  const u=Math.sin(yaw),v=Math.cos(yaw),c=Math.cos(pitch),n=Math.sin(pitch);
  const depth=-(x*u*c+z*v*c-y*n);
  return depth>.09&&Math.abs((x*v-z*u)*lens/Math.max(1,aspect))/depth<.92
   &&Math.abs((x*u*n+z*v*n+y*c)*lens*Math.min(1,aspect))/depth<.91;
 };
 for(const aspect of [.47,.66,1.78]){
  assert(visible(corner,[layout.x,layout.bedY+.21,layout.z-.12],aspect),'Link within corner frame '+aspect);
  assert(visible(corner,[subject.x,home.y+.57,subject.z],aspect),'Uncle within corner frame '+aspect);
 }
 // Soft assets do not stand in for door geometry or animation. Take the
 // actual Studio hinge and inspect the real skinned mesh as it reaches.
 const asset=(await readFile(new URL('asset-studio/studio.json',dir),'utf8'));
 const hinge=JSON.parse(asset).door.hinge;
 const data=JSON.parse(await readFile(new URL('asset-studio/door-geometry.json',dir),'utf8')).trial;
 const origin=g.openingDoorGrip(home,hinge,0);
 let latchSamples=0;
 for(let i=data.panelWoodEnd;i<data.p.length;i+=3){
  if(Math.abs(data.p[i+2]+.0985)>1e-4||data.c[i]<.70)continue;
  const [x,y]=data.p.slice(i,i+2);
  if(Math.abs(x-.2295)<.03&&Math.abs(y-.272)<.01)latchSamples++;
 }
 assert(latchSamples>=12,'selected real latch face vertices');
 const start=pose(g.PREP_MS), depart=t=>g.stormUnclePath(start,home,t,hinge,g.world.height);
 const last=depart(g.OPENING_DEPARTURE_MS), first=depart(0);
 assert.equal(first.x,start.x);assert.equal(first.z,start.z);assert.equal(first.yaw,start.yaw);
 assert.equal(last.leaf,1);assert(last.z>home.front+1.3);
 assert(!last.stage.latch);
 const filmDoor=g.makeLinkHomeDoor();
 let crossed=0;
 for(let t=12;t<=g.OPENING_DEPARTURE_MS;t+=12){
  const a=depart(t),b=depart(t-12),d=Math.hypot(a.x-b.x,a.z-b.z);
  assert(d<.031,['Uncle does not warp',t,d]);
  assert(Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw)))<.20,['yaw is continuous',t]);
  assert(a.leaf>=b.leaf);
  if(a.z<home.door-.045)assert(!g.linkHomeFloorBlocked(home,a.x,a.z,.15),['path goes around actual furniture',t,a.x,a.z]);
  if(b.z<home.door&&a.z>=home.door){
   assert(a.leaf>.94&&Math.abs(a.x-home.x)<home.half-.26,['opens before step through',t,a.leaf,a.x]);crossed++;
  }
  if(a.z>home.front+.31)assert(g.world.canStand(a.x,a.z,.115),['outside exit stays on the grounds',t,a.x,a.z]);
  filmDoor.stage(a.leaf,t);
  assert.equal(filmDoor.state(t),a.leaf);
 }
 assert.equal(crossed,1);assert(filmDoor.passable(g.OPENING_DEPARTURE_MS));
 filmDoor.stage(0,6800);assert(!filmDoor.passable(6800));
 // Doesn't change the modular door's ordinary player-operated animation.
 filmDoor.toggle(7000);assert.equal(filmDoor.state(7000),0);assert(filmDoor.passable(7480));
 const geom=new T.Vector3();const handGaps=[];
 for(let t=g.openingUnlatchAt;t<=g.openingReleaseAt;t+=28){
  const s=depart(t),st=s.stage.latch;
  rig.pose(.22,s.moving,s.walkMix,s.walkTime,false);
  let floor=Infinity;
  for(const m of rig.skin){
   const a=m.geometry.attributes.position;
   for(let j=0;j<a.count;j++){geom.fromBufferAttribute(a,j);m.applyBoneTransform(j,geom);geom.applyMatrix4(m.matrixWorld);floor=Math.min(floor,geom.y);}
  }
  const roof=rig.stage(s,floor),pal=at('RightHand').lerp(at('RightHandMiddle1'),.61)
   .sub(roof.hip).multiplyScalar(S).applyAxisAngle(V(0,1,0),s.yaw).add(V(s.x,roof.baseY,s.z));
  const gap=pal.distanceTo(V(st.x,st.y,st.z));handGaps.push(+gap.toFixed(3));
  assert(gap<.080,['palm meets moving latch',t,gap,pal.toArray(),[st.x,st.y,st.z]]);
 }
 const stages=[['begin',0],['establish',g.ESTABLISH_MS],['zelda',0],['wake',0],['prepare',g.PREP_MS],['uncle',0],['departure',g.OPENING_DEPARTURE_MS],['ready',0],['getup',0]];
 const camera=(k,t)=>g.openingStageCamera(marks,home,layout,k,t,t,null,depart(t),false);
 for(const [a,b] of [[0,1],[1,2],[2,3],[4,5],[5,6],[6,7],[7,8]]){
  const sa=stages[a],sb=stages[b],one=camera(...sa),two=camera(...sb);
  if(a===0)assert.deepEqual(one,camera('establish',0));
  else if(a===5)assert.deepEqual(one,camera('departure',0));
  else assert.deepEqual(one,two,sa[0]+' into '+sb[0]);
 }
 assert.deepEqual(camera('prepare',0),camera('wake',0));
 for(let t=0;t<g.OPENING_DEPARTURE_MS;t+=110){
  const s=camera('departure',t),a=depart(t);
  for(const asp of [.47,.66,1.78]){
   assert(visible(s,[layout.x,layout.bedY+.23,layout.z-.10],asp),['Link foreground',t,asp]);
   if(t<5670)assert(visible(s,[a.x,a.y+.59,a.z],asp),['Uncle stays within frame',t,asp]);
   assert(visible(s,[home.x,home.y+.89,home.door],asp),['door remains visible as he exits',t,asp]);
  }
 }
 assert(origin.z<home.door&&depart(g.openingReleaseAt).stage.latch.z<origin.z-.145);
 console.log({openingSingleShot:true,latchVertexMatches:latchSamples,handGaps,unbrokenDoorCrossing:crossed});
 console.log({standingBottom,sitBottom,floor:home.y,cam:'sleeper and Uncle in the rear corner',contact:'same mounted prop on release'});
 draw({x:1,y:0,z:2,yaw:0,fallen:true,equipped:true});
 const down=mesh;
 const drawnGear=groups;
 draw({x:1,y:0,z:2,yaw:0,fallen:true,equipped:false});
 assert(groups<drawnGear,'old cellar mode can still hide inherited gear');
 assert.deepEqual(mesh,down,'cellar position and collapsed geometry do not change when gear is hidden');
 assert.equal(rig.sword.parent,rig.bone('LeftHand'));assert.equal(rig.shield.parent,rig.bone('RightForeArm'));
 console.log('Verified real uncle rig, calibrated leg articulation, fixed wall rack, same sword and shield transfers, and fallen-cellar draw through importUncle().');
}finally{await rm(temp,{recursive:true,force:true});}
