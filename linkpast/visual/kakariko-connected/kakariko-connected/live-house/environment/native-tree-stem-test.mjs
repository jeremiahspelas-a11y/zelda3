import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const d='kakariko-reference/private-site/dist/connected-village/world';
const f=JSON.parse(fs.readFileSync(d+'/native-forest.json')), cells=new Set(f.coreCells.map(v=>v.join(',')));
const {stem,dims,allow}=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/environment/village-trees.js','utf8')+'\n({stem:nativeTreeStem,dims:forestDimensions,allow:treeStemAllowance})');
const blocked=(x,z)=>cells.has([Math.floor(x*2)/2,Math.floor(z*2)/2].join(','));
const large=[],small=[];
for(const [id,x,z,family] of f.trees.filter(t=>[24,25,32,33].includes(t[0]))){
 const p=stem({x,z,family},blocked,()=>0);
 assert.equal(p.x,x);
 if(p.z!==z)assert([-0.14,0,.14].every(dx=>blocked(x+dx,p.z)));
 if(family==='oak'){assert(p.z-z>=0&&p.z-z<=17/16);large.push(p.z-z);}
 else{assert.equal(p.z,z-2.5/16);small.push(p.z-z);}
}
assert.equal(small.length,14);assert(large.some(d=>d===17/16));
assert(large.some(d=>d>0&&d<17/16));
assert(large.some(d=>d===0));
const oak={x:12,z:15,family:'oak'};
assert.equal(stem(oak,()=>true,()=>0).z,oak.z+17/16);
assert.equal(stem(oak,()=>true,(_,z)=>z>15?1:0).z,oak.z,'no stem crosses height break');
assert.equal(stem(oak,()=>false,()=>0).z,oak.z,'no stem moves into open collision route');
const core=t=>[24,25,32,33].includes(t.id),nominal=dims(f);
const moved=nominal.map(t=>({...t,...(core(t)?stem(t,blocked,()=>0,allow(t,nominal)):{})}));
let clearance=Infinity;
for(const [i,t] of moved.entries())for(const q of moved.slice(i+1))
 clearance=Math.min(clearance,Math.hypot(t.x-q.x,t.z-q.z)-t.radius-q.radius);
assert(clearance>=.05);
assert.equal(moved.filter((t,i)=>t.family==='cherry'&&t.z!==nominal[i].z).length,13);
assert(moved.filter((t,i)=>t.family==='oak'&&t.z!==nominal[i].z).length>=10);
console.log('Native stem fit: all pink sprites register on blocked trunk shoulders, and fitted neighbors retain',clearance.toFixed(3),'units of clearance.');

