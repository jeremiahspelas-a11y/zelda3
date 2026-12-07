import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const root='kakariko-connected/live-house/',site='kakariko-reference/private-site/dist/connected-village/';
const world='world/',bytes=fs.readFileSync(site+world+'light-field.bin');
const meta=JSON.parse(fs.readFileSync(site+'index.html','utf8').match(/const WIDE_LIGHT=(.*);/)[1]);
const keys=JSON.parse(execFileSync('python',['-c',String.raw`
from pathlib import Path
from PIL import Image
from collision.compile import compiler
from overworld.rose_hedges import compile_rose_hedges
import numpy as np,json
root=Path("../..").resolve()
rom,=root.glob(".rom-verify.*/input/Zelda_Extracted_From_Upload.sfc")
read=compiler(root/"kak-source",rom)
site=root/"kakariko-reference/private-site/dist/connected-village/world"
b=np.fromfile(site/"light-field.bin",np.uint8).reshape(6,512,512)
keys=compile_rose_hedges(read,b[0],b[5])
img=Image.open(site/"overworld-light.png").convert("RGB")
inks=set()
for k in keys:
    x,z=k%512*8,k//512*8
    inks.update(img.crop((x,z,x+8,z+8)).get_flattened_data())
assert {(189,90,90),(222,132,148),(255,214,214)} <= inks
print(json.dumps(keys))
`],{cwd:root,encoding:'utf8'}));
if(meta.roseHedges)assert.deepEqual(meta.roseHedges,keys,'build ships the verified complete original stamp ownership');
assert.equal(keys.length,188,'145 pink interiors and 43 dark fringe cells');
meta.roseHedges=keys;
const source=['underlay/sanctuary.js','overworld/rose-hedges.js','overworld/field.js'].map(f=>fs.readFileSync(root+f,'utf8')).join('\n');
const field=vm.runInNewContext(source+'\nmakeWideLight(meta,bytes)',{meta,bytes});
const old=vm.runInNewContext(source+'\nmakeWideLight({...meta,roseHedges:null},bytes)',{meta,bytes});
const own=new Set(keys),N=512,P=N*N;
for(let k=0;k<P;k++){
 const x=k%N*.5-31.75,z=Math.floor(k/N)*.5-127.75;
 if(!own.has(k)){
  assert.equal(field.hedgeTop(x,z),null);
  assert.equal(field.staticSolid(x,z),old.staticSolid(x,z),'all unrelated native cells unchanged');
 }else{
  assert.equal(bytes[k],2);
  assert(field.hedgeTop(x,z)>field.height(x,z)+.21);
  assert(field.staticSolid(x,z)&&!field.canStand(x,z,0),'documented rose tile retains a solid hedge');
 }
}
const center=x=>[x,-12.25];
assert(field.roseHit(...center(91.1)));
assert(field.hedgeTop(91.25,-11.25)>field.height(91.25,-11.25)+.65);
assert(!field.roseHit(...center(90.53),0),'empty fringe is clear at point radius');
assert(field.roseHit(...center(90.53),.16),'actual leaf-volume edge stops a player-sized disc');
assert(!field.roseHit(...center(90.36),.16),'there is no old invisible box outside leaves');
for(const x of [90.65,91,91.35,91.63])
 for(let z=-12.35;z<=-8.7;z+=.11)
  assert(field.hedgeTop(x,z)>field.height(x,z)+.13,'continuous hedge across original tiles');
for(const z of [-7.9,-7.7,-7.6,-7.3])
 assert(!field.roseHit(91.25,z,.16)&&field.canStand(91.25,z),'original gap stays walkable');
const p={x:89.25,z:-11.25,y:field.height(89.25,-11.25)},walk=field.step(p,3,0);
assert.equal(walk.reason,'Rosehedge');
assert(walk.x>90.25 && walk.x<90.56,'stops at foliage rather than original square cells');
const flowerPalette=new Set(),faces=[];
let wallArtifacts=0;
for(const id of [27,28,36])field.mesh(field.segments[id],(q,n,c,k)=>{
 if(k!==11)return;
 const a=q[0],b=q[3];
 const x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
 const i=Math.floor((x+32-n[0]*.004)*2),j=Math.floor((z+128-n[2]*.004)*2);
 if(own.has(j*N+i))wallArtifacts++;
},(q,n,c,k)=>{
 if(k===0)flowerPalette.add(c.map(t=>Math.round(t*255)).join(','));
 if(k===8||k===0)faces.push(q);
 assert(q.flat().every(Number.isFinite));
});
const spray=vm.runInNewContext(source+
 '\n[...makeRoseHedges(meta.roseHedges,-32,-128,()=>0).blooms.values()];',{meta,bytes});
const flowers=spray.flat();
assert(flowers.length>=650&&flowers.length<1000,'visible cover without repeating a row');
assert(new Set(spray.map(row=>row.length)).size>=8,'density changes in loose clumps');
const axial=new Set(flowers.map(p=>Math.round(((p.x+32)*2%1)*100)));
const along=new Set(flowers.map(p=>Math.round(((p.z+128)*2%1)*100)));
assert(axial.size>80&&along.size>80,'no shared lattice rows');
for(let i=0;i<flowers.length;i++)for(let j=0;j<i;j++){
 const a=flowers[i],b=flowers[j];
 assert(Math.hypot(a.x-b.x,a.z-b.z)+1e-8>=(a.sep+b.sep)*.5,'bloom fit is shared across cell boundaries');
}
assert.equal(wallArtifacts,0,'none of the 188 source cells emits an old generic collider wall');
assert.equal(flowerPalette.size,3);
for(const tone of ['189,90,90','222,132,148','255,214,214'])assert(flowerPalette.has(tone));
assert(faces.length>10000&&faces.length<50000,'leaf and rose detail budget: '+faces.length);
console.log({roseCells:keys.length,matchedPink:keys.filter(i=>bytes[P*5+i]===6).length,leafAndRosePatches:faces.length,flowers:flowers.length,openOriginalGap:true,oldOutlineWalls:wallArtifacts});
