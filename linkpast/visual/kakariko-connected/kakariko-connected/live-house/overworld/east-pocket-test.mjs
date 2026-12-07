import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const dir='kakariko-connected/live-house/';
const spec=JSON.parse(execFileSync('python',['-c',String.raw`
from pathlib import Path
from collision.compile import compiler
from overworld.east_pocket import compile_east_pocket
import json
import numpy as np
from PIL import Image
root=Path("../..").resolve()
rom,=root.glob(".rom-verify.*/input/Zelda_Extracted_From_Upload.sfc")
art=np.asarray(Image.open(root/"kakariko-reference/private-site/dist/connected-village/world/overworld-light.png").convert("RGB"))
print(json.dumps(compile_east_pocket(compiler(root/"kak-source",rom),root/"kak-source",art)))
`],{cwd:dir,encoding:'utf8'}));
const source=fs.readFileSync(dir+'overworld/east-pocket.js','utf8');
const pocket=vm.runInNewContext(source+'\nmakeEastPocket(spec,()=>.42)',{spec});
assert.deepEqual(spec.entrance,{id:50,room:85,floor:-1,x:109,z:-18.30,face:'north'});
assert.equal(pocket.entrance(109,-18.33).id,50);
assert.equal(pocket.entrance(108.53,-18.33),null);
assert.equal(pocket.entrance(109,-17.5),null);
assert.equal(pocket.entrance(109,-19.25),null);
assert.equal(pocket.floor(109,-16.99),null);
assert.equal(pocket.floor(108.49,-17.75),null);
assert.equal(pocket.top(109,-17.75),null);
assert(pocket.top(108.18,-17.75)>.42);
const points=[];
for(let i=0;i<6;i++)points.push([109,-17-(i+.5)*.25]);
const floors=points.map(p=>pocket.floor(...p));
assert.deepEqual(floors.map(y=>Math.round(100*y)),[25,8,-9,-26,-43,-60]);
assert(floors.every((y,i)=>Math.abs(y-(i?floors[i-1]:.42))<.24),'all risers below player step limit');
const mesh=[];
pocket.emit({id:27},(...q)=>mesh.push(q));
assert.equal(mesh.length,0);
pocket.emit({id:28},(...q)=>mesh.push(q));
for(const [x,z] of points){
 const y=pocket.floor(x,z);
 assert(mesh.some(([q,n])=>n[1]===1&&q.every(p=>p[1]===y)&&q[0][0]<=x&&q[2][0]>=x&&q[0][2]<=z&&q[2][2]>=z),
        'rendered tread and collision height must be the same surface');
 assert(mesh.some(([q,n])=>n[2]===-1&&Math.abs(q[0][2]-(z+.125))<1e-8&&
  Math.abs(Math.min(...q.map(p=>p[1]))-y)<1e-8&&Math.abs(Math.max(...q.map(p=>p[1]))-y-.17)<1e-8),'every tread has a full-depth attached riser');
}
const fence=spec.fence;
assert.equal(spec.cells.length,24);
assert.equal(spec.fenceCells.length,12);
const worldX=u=>96+(u+4)/16;
const leftStops=fence.rails.map(([,b])=>worldX(b[0])).filter(x=>x<109);
const rightStarts=fence.rails.map(([a])=>worldX(a[0])).filter(x=>x>109);
assert.equal(Math.max(...leftStops),108.375);
assert.equal(Math.min(...rightStarts),109.6875);
assert(fence.rails.every(([a,b])=>(worldX(b[0])<108.5||worldX(a[0])>109.5)&&
 a[1]===b[1]&&[a,b].every(t=>fence.wallEnds.includes(t[0])||fence.posts.some(p=>p[0]===t[0]&&p[1]===t[1]))),
 'continuous side rails leave a full unit northbound after opening the native foliage');
assert(fence.posts.every(([x,z])=>(z+13)/16-32===-14.15625&&x+4>=155&&x+4<=236),
 'every segment stays on the source wood foot centerline');
assert.deepEqual(fence.wallEnds.map(worldX),[105.46875,111.03125]);
assert(fence.rails[0][0][0]===fence.wallEnds[0]&&fence.rails.at(-1)[1][0]===fence.wallEnds[1]);
assert(pocket.fenceHit(105.54,-14.15625)&&pocket.fenceHit(110.96,-14.15625),'timber joins support collision at both wall ends');
assert(!pocket.fenceHit(109.23,-14.15625,.23),'the native trimmed approach stays clear for Link');
assert.deepEqual(fence.nativeFeet,[[164,285.5],[172,285.5],[188,285.5],[228,285.5],[236,285.5]]);
assert.deepEqual(fence.terminals,[151.2,194,215,232]);
assert(fence.terminals.every(x=>fence.posts.some(p=>p[0]===x)));
assert.equal(fence.postStyle.radius,.181);
const kit=fs.readFileSync(dir+'environment/kit.js','utf8');
const stakes=[];
vm.runInNewContext(kit+'\nenvironmentKit({ox:96,oz:-32},spec.fence,stakes,()=>{},null,()=>.42).fence()', {spec,stakes});
const meshVertices=Array.from({length:stakes.length/10},(_,i)=>stakes.slice(i*10,i*10+10));
for(const u of fence.terminals){
 const offset=worldX(u);
 const v=meshVertices.filter(p=>Math.abs(p[0]-offset)<.19&&Math.abs(p[2]+14.15625)<.19);
 assert(v.length>=700,'every fence end has a complete round post');
 assert(v.some(p=>Math.abs(p[2]+14.15625-.181)<1e-7),'uses the wider 24-side stake, not the older .115-radius post');
 assert(v.some(p=>p[1]===.42),'each post roots directly at native terrain grade');
}
const legacy={posts:[[160,272],[168,272],[184,272],[176,288],[184,288]],
 rails:[[[168,272],[184,272]],[[176,288],[184,288]]]};
const notDuplicate=vm.runInNewContext(source+'\nwithoutEastPocketFence(legacy,28,spec)',{spec,legacy});
assert.equal(JSON.stringify(notDuplicate),JSON.stringify({posts:legacy.posts.slice(3),rails:legacy.rails.slice(1)}));
assert.equal(vm.runInNewContext(source+'\nwithoutEastPocketFence(legacy,27,spec)',{spec,legacy}),legacy);
console.log(JSON.stringify({walkableTreads:points.length,masonryQuads:mesh.length,fenceSpans:fence.rails.length,entrance:spec.entrance.id,room:spec.entrance.room}));
