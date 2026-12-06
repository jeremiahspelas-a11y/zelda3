import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const H=JSON.parse(fs.readFileSync(new URL('../../atlas/water-evidence.json',import.meta.url),'utf8'));
const src=fs.readFileSync(new URL('shoreline.js',import.meta.url),'utf8');
const render=vm.runInNewContext(src+`
 function mesh(s){
   const out=[];drawDrainage(s,(verts,n,col,k)=>out.push({verts,n,k,cols:verts.map((_,i)=>typeof col==='function'?col(i):col)}));
   return out;
 }
 mesh;`,{HYDRO:H,smooth:x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}});
const area={id:34,ox:32,oz:0},water=render(area);
const tiles=new Map();const corners=new Map();let brightest=0,darkest=1;
for(const {verts,k,cols,n} of water){
 const [x,y,z]=verts[0],i=(x-area.ox)*2,j=(z-area.oz)*2,body=Number(H.bodies[34][64*j+i]);
 assert.equal(k,6);assert.equal(y,H.surfaces[body]);
 assert.ok(verts.every(v=>v[1]===y)&&n.join()==='0,1,0');assert.ok(body);
 assert.equal(verts.map(v=>[v[0]-x,v[2]-z].join()).join('|'),'0,0|0,0.5|0.5,0.5|0.5,0');
 tiles.set(i+','+j,body);
 verts.forEach(([x,y,z],i)=>{
  const c=cols[i],key=[x,y,z].join(),fingerprint=c.join();
  if(corners.has(key))assert.equal(corners.get(key),fingerprint);
  corners.set(key,fingerprint);
  assert.ok(c.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  if(body===3)assert.equal(fingerprint,[71/255,125/255,157/255].join());
  if(body===4&&z===0)assert.equal(fingerprint,[.17,.37,.45].join());
  if(body===4){brightest=Math.max(brightest,c[1]);darkest=Math.min(darkest,c[1]);}
 });
}
for(let j=0;j<64;j++)for(let i=0;i<64;i++)assert.equal(tiles.get(i+','+j)||0,Number(H.bodies[34][j*64+i]));
assert.ok(brightest-darkest>.11,{brightest,darkest});
for(const {cols} of render({id:26,ox:32,oz:-32}))assert.ok(cols.every(c=>c.join()===cols[0].join()));
console.log('Smithy water: original footprint, flat levels, exact vertex weld and shore tint', {faces:water.length,corners:corners.size,brightest,darkest});
