import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const dir='kakariko-reference/private-site/dist/connected-village/',src='kakariko-connected/live-house/';
const html=fs.readFileSync(dir+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const bytes=fs.readFileSync(dir+'world/light-field.bin');
const before=execFileSync('git',['-C','kakariko-reference/private-site','show','ee32aa866003f207dedeba277150579a9aded956:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
const atlas=JSON.parse(fs.readFileSync(dir+'world/overworld-light.json','utf8'));
const t=meta.terrace,P=512*512;
assert.deepEqual(t.screens,atlas.screens.filter(s=>s.owner===t.owner).map(s=>s.id));
assert.equal(t.owner,27);
assert.deepEqual(bytes.subarray(0,5*P),before.subarray(0,5*P));
const cells=[];
for(let q=0;q<P;q++){
 if(before[5*P+q]===bytes[5*P+q])continue;
 assert.equal(before[5*P+q],0);assert.equal(bytes[5*P+q],8);assert.equal(bytes[q],0);
 const i=q%512,j=q>>9,id=(i>>6)+8*(j>>6);assert(t.screens.includes(id));cells.push([i,j]);
}
assert.equal(cells.length,t.cells);assert.equal(t.cells,1236);
const names=['underlay/sanctuary.js','overworld/field.js','overworld/terrace.js'];
const {f,castleTerraceFace}=vm.runInNewContext(names.map(n=>fs.readFileSync(src+n,'utf8')).join('\n')+
 '\n({f:makeWideLight(meta,bytes),castleTerraceFace})',{meta,bytes});
const point=(i,j)=>({x:-31.75+i/2,z:-127.75+j/2,y:t.height});
const cell=(x,z)=>[Math.floor((x+32)*2),Math.floor((z+128)*2)].join(',');
const [px,pz]=t.landings[0].foot;
assert(f.canStand(px,pz,.26)&&f.height(px,pz)===t.height,JSON.stringify(t.landings[0]));
assert(f.canStand(px,pz+.5,.26)&&f.height(px,pz+.5)===t.height);
const start=[Math.floor((px+32)*2),Math.floor((pz+128)*2)];
let transitions=0,ledges=0;const visited=new Set([start.join(',')]),queue=[start];
for(let n=0;n<queue.length;n++){
 const [i,j]=queue[n],p=point(i,j);
 for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const a=i+dx,b=j+dz,k=[a,b].join(','),target=point(a,b);
  const next=f.step(p,dx*.5,dz*.5);
  if(f.feature(a,b)!==8){
   assert(next.reason,JSON.stringify({p,target,next}));ledges++;continue;
  }
  assert.equal(next.reason,'');assert(Math.abs(next.y-t.height)<1e-7);
  if(f.idAt(p.x,p.z)!==f.idAt(target.x,target.z)){
   transitions++;
   const left=f.surface(i,j),right=f.surface(a,b);
   const side=(p,axis,v)=>p.filter(q=>q[axis]===v).map(q=>q.join(',')).sort();
   const axis=dx?0:2,value=dx?(p.x+target.x)/2:(p.z+target.z)/2;
   assert.deepEqual(side(left,axis,value),side(right,axis,value));
  }
  if(!visited.has(k)){visited.add(k);queue.push([a,b]);}
 }
}
assert.equal(visited.size,1236);
assert(ledges>150&&transitions>=16,JSON.stringify({ledges,transitions}));
for(const {foot:[x,z]} of t.landings){assert(f.canStand(x,z,.18)&&visited.has(cell(x,z)));assert.equal(f.height(x,z),t.height);}
assert.deepEqual(t.landings.map(d=>[d.id,d.room]),[[3,96],[5,98],[36,224]]);
assert(f.height(95.25,-14.75)<.4,'the separate lower entrance must remain on the courtyard level');
assert(cells.every(([i,j])=>f.waterAt(i,j)===null));
let facades=0;
for(const id of t.screens)castleTerraceFace(f.segments[id],t,(q,n,c,m)=>{assert(q.flat().every(Number.isFinite));facades++;});
assert(facades>=40);
console.log({terraceCells:cells.length,reachableFromWestLanding:visited.size,seamCrossings:transitions,blockedEdges:ledges,buildOnlyDoors:facades});
