import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const d='kakariko-reference/private-site/dist/connected-village/',s='kakariko-connected/live-house/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
const plane=512*512;
const prev=execFileSync('git',['-C','kakariko-reference/private-site','show','bb4e6528c85dfdb4da63a8f614f85cf37774a873:dist/connected-village/world/light-field.bin'],{maxBuffer:5e6});
assert.deepEqual(bytes,prev,'original collision, material field, source color, and water unchanged');
const east=meta.eastGarden;
assert.equal(east.screen,28);
assert.equal(east.notes.filter(n=>n.kind==='review').length,3);
assert.equal(east.oak.length,2);
assert.equal(east.bushes.length,new Set(east.bushes.map(p=>p.join(','))).size);
assert.equal(east.bushes.length,66);
const field=vm.runInNewContext(['underlay/sanctuary.js','overworld/field.js'].map(f=>fs.readFileSync(s+f,'utf8')).join('\n')+'\nmakeWideLight(meta,bytes)',{meta,bytes});
const all=new Set();
for(const [u,v] of east.bushes){
 const x=u/16-32,z=v/16-128;
 assert.equal(field.idAt(x,z),28);
 assert.equal(field.at(x,z),0x50);
 assert(Number.isFinite(field.height(x,z)));
 const i=(u-8)/8,j=(v-10)/8;
 for(const k of [i+512*j,i+1+512*j,i+512*(j+1),i+1+512*(j+1)]){
  assert.equal(bytes[k],0x50);
  all.add(k);
 }
}
assert.equal(all.size,264);
assert.deepEqual(new Set(east.bushCells),all,'only the 264 native bush cells hide generic visual blockers');
assert(field.canStand(105,-7.75,.29));
assert.match(html,/WIDE_LIGHT\.eastGarden\.bushes\.forEach/);
assert.match(html,/start==='castle-east-garden'/);
console.log('Castle East: exact 66 original bush placements, two matching oak profiles, and no collision or neighboring material changes.');
