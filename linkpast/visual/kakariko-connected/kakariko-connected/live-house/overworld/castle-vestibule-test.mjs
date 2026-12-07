import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site='kakariko-reference/private-site/dist/connected-village/';
const src=fs.readFileSync(site+'index.html','utf8'),a=src.indexOf('const WIDE_LIGHT='),b=src.indexOf('const conn=(()=>{',a);
const packed=src.slice(a,b), bytes=fs.readFileSync(site+'world/light-field.bin');
const {world,legacy,source,drawCastleMasonry,plan}=vm.runInNewContext(packed+`
({world:makeWideLight(WIDE_LIGHT,bytes,()=>null,null,null,CASTLE_ROOM_DATA.vestibule),
legacy:makeWideLight(WIDE_LIGHT,bytes),source:CASTLE_ROOM_DATA.vestibule,
drawCastleMasonry,plan:WIDE_LIGHT.masonry})`,{bytes});
const m=world.castleVestibule;
assert.equal(source.room,97);
assert.deepEqual(Array.from(source.pixelSpan),[184,328]);
assert.equal(world.height(96,-16.01),legacy.height(96,-15.99));
assert(!legacy.canStand(96,-18)&&world.canStand(96,-18,.23));
assert(!world.canStand(91.6,-18)&&!world.canStand(100.4,-18));
assert(!world.canStand(93,-16.03)&&world.canStand(96,-16.03,.23));
assert.equal(m.camera(96,-18,1.25),false);
assert.equal(m.camera(96,-18,2.29),true);
assert.equal(m.camera(91.6,-18,1.25),true);
assert.equal(world.height(96,-21),legacy.height(96,-21)); // outside slice
const faces=[];
m.emit({id:27},(...face)=>faces.push(face));
assert(faces.length>=100&&faces.flat(2).filter(x=>typeof x==='number').every(Number.isFinite));
const slate=faces.filter(([,n,,k])=>n[1]===1&&k===49);
assert.equal(slate.length,1,'no seam between the east and west render buffers');
assert(slate[0][0].some(p=>p[0]<96)&&slate[0][0].some(p=>p[0]>96));
const masonry=w=>{
 const f=[];drawCastleMasonry({id:27},plan,w,(...q)=>f.push(q));return f;
};
assert.equal(masonry(legacy).length-masonry(world).length,5,'only the old rear closure changes');
assert.match(src,/get\('start'\)==='castle-vestibule'\?CASTLE_ROOM_DATA.vestibule:null/);
assert.match(src,/p.id===4&&wideLight.castleVestibule/);
if(process.env.CASTLE_PROOF)fs.writeFileSync(process.env.CASTLE_PROOF,JSON.stringify([...faces,...masonry(world)]));
console.log('Vestibule floor, walls, ceiling and source slate verified; legacy entrance unchanged.');
