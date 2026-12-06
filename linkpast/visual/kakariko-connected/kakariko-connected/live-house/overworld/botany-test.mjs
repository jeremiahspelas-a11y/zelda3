import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const p='kakariko-connected/live-house/',d='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const b=fs.readFileSync(d+'world/light-field.bin'),prev=execFileSync(
 'git',['-C','kakariko-reference/private-site','show','f97972111601ebff6b99dc329baca3cd30b54932:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(b,prev);
const {field,drawMeadowFlowers,drawCourtyardProps,environmentKit}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/courtyard.js','environment/kit.js','environment/meadow-flowers.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({field:makeWideLight(meta,b),drawMeadowFlowers,drawCourtyardProps,environmentKit})',{meta,b});
const a=meta.annotations,s=field.segments[27];
assert.equal(a.screen,27);
assert.deepEqual(a.counts,{flower:17,tree:2,bush:13,boulder:2,gold:8,post:19,rail:1});
assert.equal(a.fenceAudit.preferred,'kakariko-wood-fence');
assert(a.fenceAudit.queued.length>1);
assert(Object.keys(a.layers).length===5&&Object.values(a.layers).every(v=>v.length));
const did=new Set();let faces=0;
for(const [u,v] of a.flowers){
 const x=u/16-32,z=v/16-128,y=field.height(x,z);
 assert.equal(field.at(x,z),0x48);assert(!field.solid(field.at(x,z))&&Number.isFinite(y));
 assert(!did.has([u,v].join(',')));did.add([u,v].join(','));
 const old=faces;
 drawMeadowFlowers([[u,v]],field.height,(p,n,c,m)=>{
  assert(p.flat().every(Number.isFinite));
  assert(p.every(([a,b,d])=>Math.abs(a-x)<.15&&Math.abs(d-z)<.15&&b>=y-1e-7&&b<y+.35));
  faces++;
 });
 assert(faces-old===37);
}
const c=meta.courtyard;
const toLocal=([x,z])=>[x-(s.ox+32)*16-4,z-(s.oz+128)*16-13];
const fence={posts:c.props.filter(p=>p.kind==='post').map(p=>toLocal(p.foot)),rails:c.rails.map(pair=>pair.map(toLocal))};
const rendered=[];let woody=0;
drawCourtyardProps(c,field.height,(q,n,col,m)=>{if(m===5)woody++;},true);
assert.equal(woody,0,'legacy variant must not render under the shared kit');
environmentKit(s,fence,rendered,(q,n,col,m)=>{assert.equal(m,5);woody++;},null,field.height).fence();
assert(woody===19*18+6&&rendered.length>500,'render the existing Kakariko profile');
assert(field.canStand(83.5,-11.15,.29)&&html.includes("start==='castle-garden'"));
assert.match(html,/drawMeadowFlowers\(a.flowers,wideLight.height,put\)/);
console.log({annotatedProps:a.notes.length,flowers:a.counts.flower,bushesKept:a.counts.bush,sharedPosts:fence.posts.length,sharedRails:fence.rails.length});
