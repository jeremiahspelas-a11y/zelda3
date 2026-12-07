import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const root='kakariko-connected/live-house/',site='kakariko-reference/private-site/dist/connected-village/';
const bytes=fs.readFileSync(site+'world/light-field.bin');
const meta=JSON.parse(fs.readFileSync(site+'index.html','utf8').match(/const WIDE_LIGHT=(.*);/)[1]);
const groups=JSON.parse(execFileSync('python',['-c',String.raw`
from pathlib import Path
from PIL import Image
from collision.compile import compiler
from overworld.orange_caps import compile_orange_caps
import numpy as np,json
root=Path("../..").resolve()
rom,=root.glob(".rom-verify.*/input/Zelda_Extracted_From_Upload.sfc")
read=compiler(root/"kak-source",rom)
world=root/"kakariko-reference/private-site/dist/connected-village/world"
b=np.fromfile(world/"light-field.bin",np.uint8).reshape(6,512,512)
groups=compile_orange_caps(read,b[0],b[5])
im=Image.open(world/"overworld-light.png").convert("RGB")
for a,b in groups:
    x,z=a%512*8,a//512*8
    colors=set(im.crop((x,z,x+8,z+16)).get_flattened_data())
    assert {(206,132,57),(239,173,74),(255,214,214)}<=colors
print(json.dumps(groups))
`],{cwd:root,encoding:'utf8'}));
if(meta.orangeCaps)assert.deepEqual(meta.orangeCaps,groups);
assert.equal(meta.orangeCapProfile.length,11);
assert.deepEqual(meta.orangeCapProfile.find(r=>r[0]===6),[6,4,7]);
assert.deepEqual(groups.map(([a])=>[a%512*.5-31.75,(a>>9)*.5-127.5]),[[104.25,-4.5],[105.75,-4.5],[104.25,-2.5],[105.75,-2.5]]);
const own=new Set(groups.flat()),N=512;
const source=['underlay/sanctuary.js','overworld/rose-hedges.js','overworld/orange-caps.js','overworld/field.js'].map(f=>fs.readFileSync(root+f,'utf8')).join('\n');
const {world,old,inspect}=vm.runInNewContext(source+'\n({world:makeWideLight({...meta,orangeCaps:groups},bytes),old:makeWideLight({...meta,orangeCaps:null},bytes),inspect:ground=>makeOrangeCaps(groups,-32,-128,ground,meta.orangeCapProfile)})',{meta,bytes,groups});
const gather=(fld)=>{
 let generic=0;const tiles=new Map(),blooms=[];
 fld.mesh(fld.segments[28],(q,n,c,m)=>{
  const a=q[0],b=q[3],x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
  const i=Math.floor((x+32-n[0]*.004)*2),j=Math.floor((z+128-n[2]*.004)*2);
  const id=j*N+i;
  if(n[1]>.99)tiles.set(id,[q,n,c,m]);
  if(m===11&&n[1]===0&&own.has(id))generic++;
 },(q,n,c,m)=>{
  if(m===0&&c[0]>.8&&c[1]>.5&&c[1]<.70&&c[2]<.35)
   blooms.push(q);
 });
 return {tiles,generic,blooms};
};
const a=gather(old),b=gather(world);
assert(a.generic>=12&&b.generic===0,'only the old vertical visual collision boxes are gone');
assert(b.blooms.length>=350,'all four native stems get amber bloom detail');
const goldX=b.blooms.flatMap(q=>q.map(p=>p[0]));
assert(goldX.every(x=>x<=104.5||x>=105.5),'the outward visual offset keeps gold off the mint path');
for(const side of [goldX.filter(x=>x<105),goldX.filter(x=>x>105)])
 assert(Math.max(...side)-Math.min(...side)>.79&&Math.max(...side)-Math.min(...side)<.94,
 'projected gold width follows the 14-pixel sprite span, not the half-cell collision width');

const pigment=[];
inspect(world.height).draw({id:28},(q,n,c)=>{if(n[1]>.5&&c[1]>.80&&c[2]>.80)pigment.push(q);});
assert(pigment.length>=96,'the rounded crown retains a source-pink center highlight');
for(const [cx,cz] of [[104.25,-4.5],[105.75,-4.5],[104.25,-2.5],[105.75,-2.5]]){
 const local=pigment.flat().filter(([x,y,z])=>Math.abs(x-cx)<.72&&Math.abs(z-cz)<.60);
 const ground=world.height(cx,cz), h=Math.max(...local.map(v=>v[1]))-ground;
 assert(h>.62&&h<.69,'individual cap volume rises .66 above the native anchor, not on a tall stem');
}

for(const id of own){
 const x=id%N*.5-31.75,z=(id>>9)*.5-127.75;
 const path=id+(x<105?1:-1);
 assert.equal(b.tiles.get(id)[3],0);
 assert.equal(a.tiles.get(path)[3],2);
 assert.deepEqual(b.tiles.get(path),a.tiles.get(path),'native mint half-stamp preserved byte for byte in the mesh');
 assert(!world.canStand(x,z)&&!old.canStand(x,z),'original plant collision remains');
}
for(let z=-5;z<-2;z+=.05)assert(world.canStand(105,z,.16),'mint passage stays open');
console.log({stems:groups.length,unchangedSolidFootprints:own.size,removedFakePanels:a.generic,amberQuads:b.blooms.length});
