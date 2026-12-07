import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2]??'kakariko-reference/private-site/dist/connected-village';
const src=fs.readFileSync(process.argv[3]??site+'/index.html','utf8');
const start=src.indexOf('const WIDE_LIGHT='),end=src.indexOf('const conn=(()=>{',start);
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const {world,shells,mesh}=vm.runInNewContext(src.slice(start,end)+`
 const world=makeWideLight(WIDE_LIGHT,bytes);
 ({world,shells:makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,world.height),mesh:cottageRoomMesh})
`,{bytes});
assert.equal(shells.limits.length,4);
assert.deepEqual(Array.from(shells.limits,p=>p.binding.room).sort((a,b)=>a-b),[260,265,287,290]);
for(const room of shells.limits){
 const {x,x0,x1,front,back,door}=room;
 let q={x,z:front+.61,y:world.height(x,front+.61)};
 assert(world.canStand(q.x,q.z,.145),'outside approach: '+room.model.id+' '+JSON.stringify(q));
 const origin={...q},step=(p,dx,dz)=>shells.move(p,dx,dz,world.step);
 for(let i=0;i<24;i++){
  q=step(q,0,-.07);
  assert(!q.reason,room.model.id+' '+JSON.stringify(q));
 }
 assert.equal(shells.inside(q).binding.entry,room.binding.entry);
 assert.equal(q.y,room.y);
 assert(Array.from({length:5},(_,i)=>world.staticSolid(x0+.35+i*.23,back+.56)).some(Boolean),'native wall masks remain present under the house');
 const recordedZ=q.z;
 for(let i=0;i<90;i++)q=step(q,(x0+x1)/2>x?.055:-.055,0);
 assert(q.reason&&q.z===recordedZ&&q.x>x0&&q.x<x1,'side walls block an attempted escape');
 q={x,z:recordedZ,y:room.y};
 for(let i=0;i<24;i++)q=step(q,0,.07);
 assert(!q.reason&&!shells.inside(q)&&Math.abs(q.z-origin.z)<1e-6&&Math.abs(q.y-origin.y)<.13,'return across the same threshold');
 const inside=mesh(room);
 assert(inside.v.every(Number.isFinite)&&inside.slices.map(a=>a.side).includes('floor'));
 assert(inside.slices.every(a=>a.count>0));
 assert(door>back);
 console.log(room.model.id,room.binding,origin);
}
assert(src.includes('if(shell){drawCottageRoom(gl,attr,restore,shell);return true;}'));
console.log('Fourth-wall cutaways, four native door IDs and exact physical round trips passed.');
