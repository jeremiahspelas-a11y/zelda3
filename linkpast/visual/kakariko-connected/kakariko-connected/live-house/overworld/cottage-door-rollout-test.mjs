import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [site]=process.argv.slice(2),bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const html=fs.readFileSync(site+'/index.html','utf8'),start=html.indexOf('const WIDE_LIGHT=');
let t=0;
const q=vm.runInNewContext(html.slice(start,html.indexOf('const conn=(()=>{',start))+
 'const w=makeWideLight(WIDE_LIGHT,bytes),doors=cottageDoorRegistry(makeLinkHomeDoor());'+
 '({w,doors,kit:makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height,doors,now),'+
 ' sill:cottageDoorSill,style:linkHomeDoorMesh,plan:linkHomePlan,mesh:linkHomeFurniture,hearth:linkHomeHearth})',{bytes,now:()=>t});
const {w,doors,kit}=q,{trial}=JSON.parse(fs.readFileSync(site+'/asset-studio/door-geometry.json')),
 {door:{hinge}}=JSON.parse(fs.readFileSync(site+'/asset-studio/studio.json'));
const step=(p,dz,n)=>{for(let i=0;i<n;i++)p=kit.move(p,0,dz,w.step);return p;};
for(const room of kit.limits){
 const origin={x:room.x,z:room.front+.61,y:w.height(room.x,room.front+.61)};
 const state=doors.doorFor(room.model.id);
 assert.equal(step(origin,-.065,23).reason,'Door closed');
 state.toggle(t);t+=510;
 for(const other of kit.limits.filter(p=>p!==room))assert(!doors.doorFor(other.model.id).passable(t));
 const inside=step(origin,-.065,21);
 assert(!inside.reason&&kit.inside(inside)?.model.id===room.model.id);
 const outside=step(inside,.065,23);assert(!kit.inside(outside)&&!outside.reason);
 state.toggle(t);t+=510;assert(!state.passable(t));
 const sill=q.sill(room),points=Array.from(sill).reduce((a,v,i)=>{if(i%10===2)a.push([sill[i-2],sill[i-1],v]);return a;},[]);
 assert(points.some(([x,y,z])=>Math.abs(y-room.y)<.004&&z<room.door&&x<room.x-room.half));
 assert(points.some(([x,y,z])=>y>room.y+.06&&z>room.door&&x>room.x+room.half));
 const opened=q.style(room,trial,hinge,1,new Float32Array((trial.p.length-trial.movingStart)/3*10),trial.movingStart,trial.p.length);
 assert(opened.every(Number.isFinite));
 assert(opened.filter((x,i)=>i%10===0).every(x=>x<room.x-.25));
}
const home=kit.limits.find(r=>r.model.id==='link-home'),plan=q.plan(home),model=q.mesh(home),hearth=q.hearth(home);
assert.deepEqual(Array.from(plan.sources.filter(p=>p.sprite).map(p=>p.sprite)),
 ['DD-Table / Rock [4-way]','123-Table','F99-Chest']);
let reaches=0;
for(let i=0;i<model.v.length;i+=10){
 const [x,y,z]=model.v.slice(i,i+3);
 if(x>hearth.l&&x<hearth.r&&z>hearth.inner+.07&&y>home.y+2.29)reaches++;
}
assert(reaches>4,'Interior masonry reaches the sloped soffit instead of stopping at the wall top');
console.log({workingCottages:kit.limits.length,independentHinges:true,continuousSills:true,nativeFurnitureIDs:3,chimneyFollowsRoof:true});
