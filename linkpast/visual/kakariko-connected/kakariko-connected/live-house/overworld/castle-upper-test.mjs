import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root='kakariko-reference/private-site/dist/connected-village/';
const src=fs.readFileSync(root+'index.html','utf8'),a=src.indexOf('const WIDE_LIGHT='),b=src.indexOf('const conn=(()=>{',a);
const bytes=fs.readFileSync(root+'world/light-field.bin');
const {w,legacy,terra,exterior,authored}=vm.runInNewContext(src.slice(a,b)+`
({w:makeWideLight(WIDE_LIGHT,bytes,()=>null,null,null,{...CASTLE_ROOM_DATA.vestibule,upper:true}),
legacy:makeWideLight(WIDE_LIGHT,bytes),terra:WIDE_LIGHT.terrace,exterior:()=>castleExteriorPlan(WIDE_LIGHT,makeWideLight(WIDE_LIGHT,bytes,()=>null,null,null,{...CASTLE_ROOM_DATA.vestibule,upper:true})),authored:typeof drawCastleExterior==='function'})`,{bytes});
const u=w.castleUpper;
const exteriorParts=exterior();
assert(authored&&exteriorParts.length===10&&exteriorParts.some(p=>p.id==='rear-keep'&&p.base>=u.top),'the live field carries all exterior pieces including the supported rear keep');
assert.deepEqual(Array.from(terra.screens),[27,28,35,36]);
assert.deepEqual(u.doors.map(d=>d.id).join(','),'3,5,36');
const walk=(p,x,z)=>{
 for(let i=0;i<900;i++){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  if(d<1e-8)break;
  p=w.step(p,dx*Math.min(1,.045/d),dz*Math.min(1,.045/d));
  assert.ok(!p.reason,`Stopped at ${JSON.stringify(p)} toward ${[x,z]}`);
  assert.equal(p.y,u.y,'second floor through the door and across buffer seam');
 }
 assert.ok(Math.hypot(p.x-x,p.z-z)<1e-7);
 return p;
};
for(const d of u.doors){
 const p={x:d.x,z:d.z+1.25,y:legacy.height(d.x,d.z+1.25)};
 assert.equal(p.y,u.y);
 assert(!legacy.canStand(d.x,d.z-.35),'original mode retains native upper door');
 assert(!w.canStand(d.x+1.07,d.z-.08),'fitted door jamb stays solid');
 const rear=walk(p,p.x,-31);
 walk(rear,p.x,p.z);
}
const [west,east,tower]=u.doors;
let p=walk({x:west.x,z:-26.75,y:u.y},west.x,-31);
p=walk(p,east.x,-31);assert.equal(w.idAt(p.x,p.z),28);
p=walk(p,east.x,-26.75);
p=walk(p,east.x,-31);p=walk(p,tower.x,-31);
p=walk(p,tower.x,-23.75);
assert.equal(w.idAt(p.x,p.z),27);
assert(w.step({x:87,z:-31,y:u.y},0,-1.3).reason);
assert.equal(u.camera(92,-31,u.y+.95),false);
assert.equal(u.camera(92,-31,u.top-.05),true);
assert.equal(u.camera(92,-31,u.top+.21),false);
const mesh={};
for(const id of [27,28]){
 const f=mesh[id]=[];u.draw(w.segments[id],(...face)=>f.push(face));
 assert(f.length>120);
 const tops=f.filter(([p,n,,m])=>m===49&&n[1]===1);
 assert(tops.some(([p])=>p.filter(v=>v[0]===96&&v[1]===u.y).length===2));
 assert(f.every(([q])=>q.flat().every(Number.isFinite)));
}
if(process.env.CASTLE_UPPER_PROOF)fs.writeFileSync(process.env.CASTLE_UPPER_PROOF,JSON.stringify([...mesh[27],...mesh[28]]));
assert(src.includes("if(!wideLight.castleUpper&&WIDE_LIGHT.terrace.screens.includes(s.id))"));
console.log('West, east and tower doors: 3D access and return; indoor west-to-east seam at x=96; all four Castle chunks retained.',{exteriorStylized:authored});
