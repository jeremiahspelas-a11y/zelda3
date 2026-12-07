import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(root+'index.html','utf8'),a=html.indexOf('const WIDE_LIGHT=');
const bytes=fs.readFileSync(root+'world/light-field.bin');
const {w,meta,policy}=vm.runInNewContext(html.slice(a,html.indexOf('const conn=(()=>{',a)) +
  '\n({w:makeWideLight(WIDE_LIGHT,bytes,()=>null,"radial"),meta:WIDE_LIGHT,policy:terrainUnderlayPolicy(WIDE_LIGHT)})',{bytes});
const q=meta.atlasStart;
assert.deepEqual({...q},{screen:44,room:260,entrance:1,x:108,toe:49});
const z=q.toe+.50;
const start={x:q.x,z,y:w.height(q.x,z)};
assert(w.canStand(start.x,start.z,.27)&&w.idAt(start.x,start.z)===44);
const path=[[108.25,49.50],[108.25,49.25],[106.25,49.25],[106.25,51.25],[100.25,51.25],[100.25,52.25],[95.75,52.25]];
function walk(p,[x,z]){
 for(let i=0;i<200;i++){
  const a=x-p.x,b=z-p.z,d=Math.hypot(a,b);
  if(d<1e-6)return p;
  const n=w.step(p,a*Math.min(1,.04/d),b*Math.min(1,.04/d));
  assert(!n.reason,`Native route stops at ${JSON.stringify(n)} toward ${[x,z]}`);
  assert(Math.abs(n.y-p.y)<.24,'cross-screen elevation stays continuous');
  p=n;
 } throw Error('Missing arrival');
}
let p=path.reduce(walk,start);assert.equal(w.idAt(p.x,p.z),43);
p=[...path].reverse().concat([[start.x,start.z]]).reduce(walk,p);
assert.equal(w.idAt(p.x,p.z),44);
assert.equal(w.segments.length,64);
assert(!policy.fallback(27)&&policy.fallback(44));
assert(html.includes("if(start==='world-atlas')")&&html.includes("stitchedAtlas&&underlayPolicy.fallback(s.id)"));
assert(html.includes("overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas)"));
console.log('Sprite-first Light World: 64 registered chunks; original Link’s House outdoor start and tested westward round trip.');
