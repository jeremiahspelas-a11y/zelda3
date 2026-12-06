import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import vm from 'node:vm';
const d='kakariko-reference/private-site/dist/connected-village/';
const path='kakariko-connected/live-house/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
const prior=execFileSync('git',['-C','kakariko-reference/private-site','show','687d2a9a81c002d8a0a17327c6f085b033b918b3:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
const baseline=execFileSync('git',['-C','kakariko-reference/private-site','show','9d10c59de5a9c9b8ed1857543b0f201f5beed466:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(bytes.subarray(0,512*512),prior.subarray(0,512*512));
assert.equal(bytes.length,baseline.length);
assert.deepEqual(bytes.subarray(0,5*512*512),baseline.subarray(0,5*512*512));
let changed=0;
for(let n=5*512*512;n<bytes.length;n++)if(bytes[n]!==baseline[n]&&bytes[n]!==8){
 const q=n-5*512*512,i=q%512,j=Math.floor(q/512);
 assert.equal(Math.floor(i/64)+8*Math.floor(j/64),27);
 assert.equal(bytes[n],7);changed++;
}
assert(changed>100);
const {w,drawCourtyardProps}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/courtyard.js'].map(f=>fs.readFileSync(path+f,'utf8')).join('\n')+
 '\n({w:makeWideLight(meta,bytes),drawCourtyardProps})',{meta,bytes});
const {courtyard}=meta;
assert.equal(courtyard.screen,27);
assert.deepEqual(courtyard.props.reduce((n,p)=>(n[p.kind]=(n[p.kind]??0)+1,n),{}),{bush:13,boulder:2,gold:8,post:19});
const anchors=new Set();
for(const a of courtyard.props){
 const [px,pz]=a.foot,x=px/16-32,z=pz/16-128;
 assert.equal(w.idAt(x,z),27);
 assert(!anchors.has(a.foot.join(',')));
 anchors.add(a.foot.join(','));
 assert(Number.isFinite(w.height(x,z)));
 for(const [i,j] of a.cells){
  assert(w.solid(w.at(64+(i+.5)/2,-32+(j+.5)/2)));
  assert.equal(w.feature(i+192,j+192),7);
 }
}
assert.equal(courtyard.rails.length,1);
assert(courtyard.rails.flat().every(p=>anchors.has(p.join(','))));
let faces=0;
drawCourtyardProps(courtyard,w.height,(verts,n,col,m)=>{
 assert(verts.flat().every(Number.isFinite)&&col.every(x=>x>=0&&x<=1));faces++;
 for(const [x,y,z] of verts)assert(w.idAt(x,z)===27&&y>=w.height(x,z)-.051,JSON.stringify({x,y,z,ground:w.height(x,z),area:w.idAt(x,z)}));
});
assert.equal(faces,2*40+8*40+19*40+6);
const stand=[[85,-13],[85.75,-12],[81.5,-12]].find(([x,z])=>w.canStand(x,z,.32));
assert(stand);
assert.match(html,/start==='west-courtyard'/);
console.log({faces,changedVisualTiles:changed,entry:stand,courtyardOnlyOutsideSharedTerrace:true});
