import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],html=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
let now=0;
const app=vm.runInNewContext([
 cut('const WIDE_LIGHT=','const conn=(()=>{'),
 cut(' function findLinkHome(){',' function shellInside(){'),
 'const wideLight=makeWideLight(WIDE_LIGHT,bytes),scene=null,linkHomeDoor=makeLinkHomeDoor(),linkHomeStudio={},cameraMode="third";',
 'let cottageShells=null,walker,linkYaw=Math.PI,dirty=false;const refresh=()=>{};',
 'const room=findLinkHome();',
 'walker={x:room.x,z:room.front+.648,y:wideLight.height(room.x,room.front+.648)};',
 '({room,door:linkHomeDoor,mesh:linkHomeDoorMesh,floor:linkHomeFloor(room),blocked:linkHomeFloorBlocked,initial:walker,action:()=>linkHomeDoorAction(),set:p=>{walker=p},face:v=>{linkYaw=v},inside:p=>exteriorCottages().inside(p),step:(p,dx,dz)=>exteriorCottages().move(p,dx,dz,wideLight.step)})'
].join('\n'),{bytes,performance:{now:()=>now}});
const {room,door,floor}=app;
assert.equal(room.binding.room,260);
assert.equal(room.binding.entry,1);
assert.equal(app.action().label,'Open door');
app.face(0);assert.equal(app.action(),null,'Door does not steal A when Link faces away');app.face(Math.PI);
const step=(p,dz,n=1)=>{for(let i=0;i<n;i++)p=app.step(p,0,dz);return p;};
const at=step(app.initial,-.065,22);
assert.equal(at.reason,'Door closed'); assert(!app.inside(at));
assert(app.action().call());
now=220;
assert(door.state(now)>0&&door.state(now)<.75);
assert.equal(step(at,-.07).reason,'Door closed');
now=500;
assert(door.passable(now));
const inside=step(at,-.065,18);
assert(app.inside(inside)?.binding.room===260&&inside.reason==='');
assert.equal(inside.y,room.y);
const png=fs.readFileSync(site+'/world/'+floor.image);
assert.equal(png.readUInt32BE(16),224);assert.equal(png.readUInt32BE(20),176);
const [x,z,w,h]=floor.rect;const px=(u,v)=>[x+w*(u-272)/224,z+h*(v-320)/176];
assert(Math.abs(px(384,490)[0]-room.x)<1e-8);
assert(app.blocked(room,...px(435,395),.145));
assert(app.blocked(room,...px(320,366),.145));
assert(!app.blocked(room,...px(384,475),.145));
const out=step(inside,.065,34);
assert(!app.inside(out)&&out.z>room.front&&out.reason==='');
app.set({...app.initial});
assert.equal(app.action().label,'Close door');
assert(app.action().call());
now=1000;assert.equal(step(app.initial,-.065,22).reason,'Door closed');
const m=JSON.parse(fs.readFileSync(site+'/asset-studio/door-geometry.json')).trial;
const hinge=JSON.parse(fs.readFileSync(site+'/asset-studio/studio.json')).door.hinge;
const leaf=()=>new Float32Array((m.p.length-m.movingStart)/3*10);
const closed=app.mesh(room,m,hinge,0,leaf(),m.movingStart,m.p.length);
const open=app.mesh(room,m,hinge,1,leaf(),m.movingStart,m.p.length);
const bounds=(v,j)=>{let lo=Infinity,hi=-Infinity;for(let i=j;i<v.length;i+=10){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i]);}return [lo,hi];};
assert(bounds(closed,0)[0]<room.x-.52&&bounds(closed,0)[1]>room.x+.52);
assert(bounds(open,0)[1]<room.x-.35,'Open leaf clears central walking line');
assert(bounds(open,2)[0]<room.door-.7,'Door swings inward');
assert(open.every(Number.isFinite));
console.log({entrance:room.binding.entry,room:room.binding.room,inside:inside.z,exit:out.z,closedAndDuringSwingBlocked:true,originalModularVertices:m.p.length/3,map:'224×176 lit ROM room'});
