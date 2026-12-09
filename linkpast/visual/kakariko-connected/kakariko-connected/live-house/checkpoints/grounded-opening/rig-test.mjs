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
  ({home,plan,layout,marks,openingStagePose,openingChairPose,openingStageCamera,orientOpeningShot,linkHomeFloorBlocked,linkHomeRack,openingGearTimes,PREP_MS})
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
