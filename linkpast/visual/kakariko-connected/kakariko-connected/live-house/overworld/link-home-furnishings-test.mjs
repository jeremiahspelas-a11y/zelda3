import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [site,dump]=process.argv.slice(2),html=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const get=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const {room,plan,model,floor,walls,blocked}=vm.runInNewContext(
 get('const WIDE_LIGHT=','const conn=(()=>{')+String.raw`
 const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==='link-home');
 ({room,plan:linkHomePlan(room),model:linkHomeFurniture(room),floor:linkHomeFloor(room),walls:cottageRoomMesh(room),blocked:linkHomeFloorBlocked})
 `,{bytes});
assert.equal(floor.image,'link-home-floorboards.png');
assert.deepEqual([...new Set(Array.from(floor.v).filter((v,i)=>i%10===6))],[58,5]);
assert.deepEqual([...new Set(model.parts.map(p=>p.kind))],['bed','pot','table','stool','chest','shelf','hearth','wall-trim']);
assert.equal(model.parts.filter(p=>p.kind==='table').length,2);
assert.equal(model.parts.filter(p=>p.kind==='stool').length,2);
assert.equal(model.parts.filter(p=>p.kind==='pot').length,3);
assert(model.v.every(Number.isFinite)&&model.parts.every(p=>p.count>50));
assert(model.v.length/10<32000,'Maintain mobile geometry budget');
for(const a of model.parts){
 const ys=Array.from(model.v.slice(a.start*10,(a.start+a.count)*10)).filter((v,i)=>i%10===1);
 assert(Math.max(...ys)-Math.min(...ys)>.15,a.kind);
}
assert(plan.sources.filter(p=>p.kind==='shelf'||p.kind==='hearth').every(p=>p.n===plan.N),'Fixtures anchor to the north wall');
assert(!blocked(room,room.x,room.door-.3,.145),'Flush walk line into the room');
for(const a of plan.sources.filter(p=>!['shelf'].includes(p.kind)))
 assert(blocked(room,(a.l+a.r)/2,(a.n+a.contactEnd)/2,.145),a.kind);
const outdoor=get(' function renderOutdoor(gl',' let linkHomeGL');
assert(outdoor.includes('drawWideLight')&&outdoor.includes('drawLinkHomeFloor')&&outdoor.includes('drawLinkHomeFurnishings'));
const roomRender=get(' function render(gl,program,attr,restore){\n  const shell',' const worldTextures=');
assert(roomRender.includes("shell.model.id!=='link-home'"),'Starter house remains in the world renderer');
assert(html.includes("conn.shellInside().model.id!=='link-home'"),'Starter house does not conceal the rest of the world');
if(dump){
 const v=Float32Array.from([...floor.v,...model.v,...walls.slices.filter(x=>['north','east','west'].includes(x.side))
    .flatMap(x=>Array.from(walls.v.slice(x.start*10,(x.start+x.count)*10)))]);
 fs.writeFileSync(dump,Buffer.from(v.buffer));
}
console.log({nativeRoom:room.binding.room,geometryVertices:model.v.length/10,objects:model.parts.length,continuousOutdoorRenderer:true});
