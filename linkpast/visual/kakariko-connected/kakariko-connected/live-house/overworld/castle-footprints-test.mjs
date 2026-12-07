import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root='kakariko-reference/private-site/dist/connected-village/';
const src=fs.readFileSync(root+'index.html','utf8'),a=src.indexOf('const WIDE_LIGHT='),b=src.indexOf('const conn=(()=>{',a);
const bytes=fs.readFileSync(root+'world/light-field.bin');
const {w,native,feet,draw,meta}=vm.runInNewContext(src.slice(a,b)+`
({w:makeWideLight(WIDE_LIGHT,bytes,()=>null,null,null,{...CASTLE_ROOM_DATA.vestibule,upper:true,footprint:true}),
native:makeWideLight(WIDE_LIGHT,bytes),feet:WIDE_LIGHT.castleFootprints,draw:drawCastleMasonry,meta:WIDE_LIGHT})`,{bytes});
assert.equal(feet.screens.join(','),'27,28,35,36');
assert.equal(feet.plinths.length,4);
assert.equal(feet.fenceFeet.length,5);
assert.equal(feet.oakFeet.length,4);
for(const {axis:[x,z],front:[a,b],width,row} of feet.plinths){
 assert.equal(x,a);assert.equal(z+.53,b);assert.equal(row,288);assert.equal(width,2);
 assert(w.staticSolid(x,z),'pillar base still collides on source wall');
 const i=Math.floor((x+32)*2),j=Math.floor((b-.25+128)*2);
 assert(native.castleStoneAt(i,j)&&!w.castleStoneAt(i,j),'old obscuring wall patch removed only in preview');
 const faces=[];draw(w.segments[w.idAt(x,z)],meta.masonry,w,(q,n,c,k)=>faces.push([q,n,c,k]));
 assert(faces.some(([q,n])=>n[2]===1&&q.every(v=>v[2]===b)&&
 Math.min(...q.map(v=>v[0]))===x-1&&Math.max(...q.map(v=>v[0]))===x+1),'measured plinth edge built in the actual scene');
}
for(const d of w.castleUpper.doors){
 const f=feet.upper.find(g=>g.id===d.id);
 assert.deepEqual([d.x,d.z],Array.from(f.front));assert.equal(f.mouth[1]-f.mouth[0],48);
 let p={x:d.x,z:d.z+1.25,y:w.height(d.x,d.z+1.25)};
 for(let i=0;i<90;i++)p=w.step(p,0,-.035);
 assert(!p.reason&&p.z<d.z-1.0&&p.y===1.92);
}
assert(src.includes('castleRaster&&WIDE_LIGHT.castleFootprints.screens.includes(s.id)'));
assert(src.includes('castleBase?[0,0,0,0]'));
assert(src.includes('terrain:atlasOn?\'sprites\':castleRaster?\'castle-sprites\''));
console.log('Sprite footprint survey: all 4 chunks, 4 column plinths, 3 upper-door centers, 5 fence roots and 4 oak roots.');
