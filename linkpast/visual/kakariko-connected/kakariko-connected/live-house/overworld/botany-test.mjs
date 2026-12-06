import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const p='kakariko-connected/live-house/',d='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const b=fs.readFileSync(d+'world/light-field.bin'),prev=execFileSync(
 'git',['-C','kakariko-reference/private-site','show','f97972111601ebff6b99dc329baca3cd30b54932:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(b,prev);
const {field,drawMeadowFlowers,drawCourtyardProps,environmentKit,villageBushKit,alignNativeBushes,nativeBushStudy}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/courtyard.js','environment/kit.js','environment/meadow-flowers.js','environment/bush-kit.js','collision/placement.js','environment/sprite-bush.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({field:makeWideLight(meta,b),drawMeadowFlowers,drawCourtyardProps,environmentKit,villageBushKit,alignNativeBushes,nativeBushStudy})',{meta,b});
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
// Recover the actual source and the same village runtime placement plan. Height does
// not affect the template offsets; zero makes the translation check independent.
const data=JSON.parse(html.match(/^const data=(.*?);const material=/m)[1]);
const plans=JSON.parse(html.match(/alignNativeBushes\(data\.parts,(\[\[.*?\]\]),preliminary\.height\)/)[1]);
alignNativeBushes(data.parts,plans,()=>0);
const source=data.parts.filter(p=>p[7]==='us-rom-bush').slice(0,13);
assert.equal(source.length,13);
const kit=villageBushKit(data.parts),placements=[];
drawCourtyardProps(c,field.height,(q,n,col,m)=>assert.notEqual(m,8),true,(i,x,y,z)=>{
 const out=[];kit.place(i,x,y,z,out);
 const [name,mesh,tri,rgb,,,base]=source[i];
 assert.equal(out.length,tri.length*30);
 assert.equal(field.at(x,z),0x50);
 assert.equal(y,field.height(x,z));
 const verts=tri.flat();
 for(let v=0;v<verts.length;v++){
  const actual=out.slice(v*10,v*10+10);
  for(let k=0;k<3;k++)assert(Math.abs(actual[k]-(mesh[verts[v]][k]-base[k]+[x,y,z][k]))<1e-9,name);
  assert.deepEqual(actual.slice(3,7),[...rgb.map(c=>c/255),8]);
  assert(Math.abs(Math.hypot(...actual.slice(7))-1)<1e-9);
  assert(Math.abs(actual[0]-x)<=.471&&Math.abs(actual[2]-z)<=.471);
 }
 placements.push([x,z]);
});
assert.equal(placements.length,13);
assert.equal(new Set(placements.map(p=>p.join(','))).size,13);
assert(a.notes.filter(p=>p.kind==='bush').every(p=>p.asset==='Kakariko village bush'));
assert.match(html,/const bushes=villageBushKit\(data.parts\)/);
const study=nativeBushStudy(a.bushStudy);
let tops=0;const ys=[];
const [sx,sz]=placements[0],sy=field.height(sx,sz);
study.place(sx,sy,sz,(q,n,c,m)=>{
 assert.equal(m,8);
 assert(q.flat().every(Number.isFinite));
 if(n[1]>0){tops++;ys.push(...q.map(p=>p[1]));}
});
assert(field.canStand(83.5,-14.375,.29)&&html.includes("start==='castle-foliage'"));
assert.equal(tops,210,'exact non-grass source pixel count');
assert(Math.max(...ys)-Math.min(...ys)>.16,'reconstruct height rather than slap on a plane');
assert.match(html,/get\('bush'\)==='sprite'\?nativeBushStudy/);
const rendered=[];let woody=0;
drawCourtyardProps(c,field.height,(q,n,col,m)=>{if(m===5)woody++;},true);
assert.equal(woody,0,'legacy variant must not render under the shared kit');
environmentKit(s,fence,rendered,(q,n,col,m)=>{assert.equal(m,5);woody++;},null,field.height).fence();
assert(woody===19*18+6&&rendered.length>500,'render the existing Kakariko profile');
assert(field.canStand(83.5,-11.15,.29)&&html.includes("start==='castle-garden'"));
assert.match(html,/drawMeadowFlowers\(a.flowers,wideLight.height,put\)/);
console.log({annotatedProps:a.notes.length,flowers:a.counts.flower,exactVillageBushCopies:placements.length,sharedPosts:fence.posts.length,sharedRails:fence.rails.length});
