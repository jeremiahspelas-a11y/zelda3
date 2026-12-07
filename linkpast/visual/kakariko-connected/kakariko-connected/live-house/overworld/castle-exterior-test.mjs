import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root='kakariko-connected/live-house/',d='kakariko-reference/private-site/dist/connected-village/';
const meta=JSON.parse(fs.readFileSync(d+'index.html','utf8').match(/^const WIDE_LIGHT=(.*);$/m)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
const source=['overworld/field.js','underlay/sanctuary.js','overworld/masonry.js','overworld/castle-upper.js','overworld/castle-exterior.js']
  .map(n=>fs.readFileSync(root+n,'utf8')).join('\n');
const {f,plan,draw}=vm.runInNewContext(source+
 '\n({f:makeWideLight(meta,bytes),plan:castleExteriorPlan,draw:drawCastleExterior})',{meta,bytes});
const parts=plan(meta,f);
assert.equal(parts.length,10,'all masonry-supported masses and supported overhead pieces present');
const stair=[[80.4,85.1,-30.1,-27.9],[106.4,111.1,-30.1,-27.9],[93.4,98.1,-30.1,-24.9],[80.4,111.1,-32.1,-29.9]];
let atSeam=0,underside=0;
const counts={};
for(const s of f.segments){
 counts[s.id]=0;
 draw(s,meta,f,(q,n,c,k)=>{
  counts[s.id]++;
  assert([45,46].includes(k)&&q.flat().every(Number.isFinite)&&c.every(a=>a>=0&&a<=1));
  assert(q.every(([x,y,z])=>x>=s.ox-1e-8&&x<=s.ox+32+1e-8&&z>=s.oz-1e-8&&z<=s.oz+32+1e-8),'components clip per owner buffer');
  assert(!q.every(([x])=>x===s.ox+32),'no duplicate plane on halfway cut');
  if(q.some(([x])=>x===96))atSeam++;
  const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),zs=q.map(v=>v[2]);
  const reaches=([a,b,c,d])=>Math.min(...xs)<b&&Math.max(...xs)>a&&Math.min(...zs)<d&&Math.max(...zs)>c;
  if(stair.some(reaches))assert(Math.min(...ys)>=4.67,'never intrudes into gallery door or hall volume');
  if(n[1]<0){underside++;assert(Math.min(...ys)>=4.67&&Math.max(...ys)<4.85);}
  assert(!reaches([94,98,5,14]),'south gate still has its own original passage');
  assert(!reaches([94.5,97.5,-16,-13]),'no added wall in Central landing');
 });
}
assert(Object.entries(counts).filter(([id,n])=>n>0).map(([id])=>+id).join(',')==='27,28,35,36');
assert(atSeam>=20&&underside>0,'cross-chunk crown keeps a solid soffit, with no face duplications');
const span=parts.find(v=>v.id==='tower-bridge'),crown=parts.find(v=>v.id==='tower-crest');
for(const id of ['west-turret','east-turret']){
 const r=parts.find(v=>v.id===id);
 assert(r.top>span.base,'span physically lands on both supports');
 assert(r.bounds[0]<span.bounds[1]&&r.bounds[1]>span.bounds[0],'no floating tower');
}
assert.equal(crown.base,span.top);
const rear=parts.find(v=>v.id==='rear-keep'),axis=meta.castleFootprints.upper.find(d=>d.id===36).front[0];
assert.deepEqual(Array.from(rear.bounds),[80.5,111,-32,-30]);
assert.equal((crown.bounds[0]+crown.bounds[1])*.5,axis,'tower axis corresponds to measured native doorway');
assert(crown.top>8&&crown.bounds[1]-crown.bounds[0]>8&&crown.bounds[3]-crown.bounds[2]>3.5);
assert(rear.base-.016>=4.67-1e-8,'rear mass bears on the existing gallery roof and not the room floor');
const legacy=plan({...meta,castleFootprints:null},f);
assert.equal(legacy.length,9,'without footprint evidence, leave old build envelope in place');

const vestibule=(x,z)=>92.5<=x&&x<99.5&&-20<=z&&z<-17.5;
const fitted={...f,staticSolid:(x,z)=>!vestibule(x,z)&&f.staticSolid(x,z),castleWallTop:(x,z)=>vestibule(x,z)?null:f.castleWallTop(x,z)};
assert(!plan(meta,fitted).some(s=>s.id==='court-facade'),'without a verified support, leave the carved volume clear');
fitted.castleExteriorBase=(i,j)=>vestibule(i*.5-31.75,j*.5-127.75)?2.48:null;
assert(plan(meta,fitted).some(s=>s.id==='court-facade'),'consume explicitly recorded bearing height of fitted roof');
console.log({parts:parts.length,bufferFaces:[27,28,35,36].map(k=>counts[k]),seamFaces:atSeam,soffitFaces:underside});
