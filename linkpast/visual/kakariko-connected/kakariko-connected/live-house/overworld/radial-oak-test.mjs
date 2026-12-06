import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const d='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(d+'index.html','utf8');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const p=meta.radialOak;
assert.equal(p.screen,27);
assert.deepEqual(p.placement,[87,-10.25]);
assert.equal(p.tips.length,3);
assert.match(html,/get\('roots'\)==='radial'/);
const root=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/environment/radial-oak.js','utf8')+'\nradialOakStudy;');
const wood=[],leaf=[];
root(p,0,0,0,()=>0,(q,n,c,m)=>{
 for(const [i,v] of q.entries()){
  assert(v.every(Number.isFinite)&&c[i].every(Number.isFinite));
  assert(Math.abs(Math.hypot(...n[i])-1)<1e-6);
 }
 (m===5?wood:leaf).push(...q);
});
const rim=wood.filter(v=>Math.abs(v[1]+.024)<1e-6 && Math.hypot(v[0],v[2])>.01);
const radii=new Map(rim.map(([x,y,z])=>[Math.round((Math.atan2(z,x)+Math.PI*2)/(Math.PI*2)*72)%72,Math.hypot(x,z)]));
assert.equal(radii.size,72);
for(const [u,v] of p.tips) for(const s of [-1,1]){
 const angle=Math.atan2(s*v,u),i=(72+Math.round(angle/(Math.PI*2)*72))%72;
 assert(Math.abs(radii.get(i)-Math.hypot(u,v)/16)<.08);
}
assert([...radii.values()].filter(r=>r<.35).length>15,'actual valleys between roots; no solid skirt');
const stem=wood.filter(v=>Math.abs(v[1]-.796)<1e-6);
assert(stem.length>=72&&stem.every(([x,y,z])=>Math.abs(Math.hypot(x,z)-.37)<1e-6),'roots blend back into one lathed trunk');
for(const [h,r] of p.crown)assert(leaf.filter(v=>v[1]===h&&Math.hypot(v[0],v[2])>.001).every(([x,y,z])=>Math.abs(Math.hypot(x,z)-r/16)<1e-9));
console.log('Radial oak: three native front roots and three mirrored rear roots, separated valleys, continuous stem, and concentric crown profile verified.');
