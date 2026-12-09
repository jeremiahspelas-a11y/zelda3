import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2]??'dist/connected-village/index.html','utf8');
const source=fs.readFileSync(new URL('./route-stream.js',import.meta.url),'utf8');
const a=html.indexOf(' const worldTextures=new Set(),routeBackdrops');
const b=html.indexOf(' function ensureAreaTexture(gl,image,mask,atlasRegion){',a);
assert(a>0&&b>a);
const scope=vm.createContext({console});
vm.runInContext(source+'\n'+html.slice(a,b)+`
 const segments=Array.from({length:64},(_,id)=>({id,type:'wide',base:{image:'s'+id},ox:-32+(id%8)*32,oz:-128+Math.floor(id/8)*32}));
 const legacy=40,wideLight={segments,height:(x,z)=>1+(x+z)/1000,at:(x,z)=>z<-17?8:0,waterAt:(x,z)=>z<222?-.85:null,deep:k=>k===8,moat:{waterAt:()=>false}};
 const WIDE_LIGHT={legacy:[legacy]},areaScenes=[{...segments[legacy],type:'area'}];
 const chunks=new Map(),wideBuffers=new Map(),a=[];
 function ensureWideMesh(gl,s){wideBuffers.set(s.id,{});a.push(s.id);}
 function ensureChunk(gl,s){chunks.set(s.base.image,{});a.push(s.id);}
 function chunkTexture(gl,s){return {image:s.base.image};}
 const gl={deleteBuffer(){}},worldBoxVisible=(box,view)=>!view||box[0][0]<view.limitX;
 let walker={x:108,z:48,y:0},cameraMode='third',dirty=false;
 const indoors=()=>false, queue=[];
 const requestAnimationFrame=f=>queue.push(f);
 function tick(){const f=queue.shift();if(f)f();}
 this.api={segments,wideLight,a,queue,prewarm:view=>prewarmWorld(gl,view),ready:worldIsResident,tick,
  move:(x,z)=>{walker={x,z,y:0};},rank:(s,p,v)=>routeLoadScore(s,p,v,worldBoxVisible),verts:routeBackdropVerts};
`,scope);
const x=scope.api;
x.prewarm({origin:[108,4,48],limitX:170});
assert.equal(x.ready(),false);
x.tick();
assert.deepEqual(Array.from(x.a),[44]);
assert.equal(x.ready(),true,'The bed/door sector alone is enough to reveal the prologue');
assert.equal(x.queue.length,1);
x.prewarm({origin:[108,4,48],limitX:170});assert.equal(x.queue.length,1,'Do not stack frame loops');
x.move(120,-22);x.prewarm({origin:[120,3,-22],limitX:165});x.tick();
assert.equal(x.a.at(-1),28,'First new sector follows the meaningful move to the secret passage');
assert.equal(x.ready(),true);
for(let i=0;i<70;i++)x.tick();
assert.equal(new Set(x.a).size,64,'all real sectors eventually replace the backdrop');
assert.equal(x.queue.length,0);
const w=x.wideLight, vertices=x.verts(w,x.segments[44]), adjacent=x.verts(w,x.segments[45]);
assert.equal(vertices.length/10,384);
assert(vertices.every(Number.isFinite));
const edge=(v,px)=>new Set(Array.from({length:v.length/10},(_,i)=>v.slice(i*10,i*10+3)).filter(([x,y,z])=>x===px).map(p=>p.join(',')));
const end=x.segments[44].ox+32;
assert.deepEqual(edge(vertices,end),edge(adjacent,end),'Relief sampled from shared world coordinates has no seam');
const wet={...w,at:x=>x<end?8:0,waterAt:()=>-.85};
assert.deepEqual(edge(x.verts(wet,x.segments[44]),end),edge(x.verts(wet,x.segments[45]),end),'Even the temporary shoreline shares a boundary across sectors');
assert.match(html,/if\(sectors\)\{candidates\.push\(\{s,record:ensureWideMesh/);
assert.match(html,/renderRouteBackdrop\(gl,s,attr,frame,restore\)/);
assert.doesNotMatch(html,/prewarmWorld\(gl\);if\(!worldIsResident\(\)\)return/);
const s=html.indexOf('do {work[cursor++');assert.equal(s,-1,'Removed all-sector preload from the rendering gate');
const scripts=Array.from(html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g)).filter(m=>m[1]!=='importmap');
for(const m of scripts)new vm.Script(m[2]);
console.log('Route stream: spawn chunk first, moving focus reprioritizes, one actual upload per frame, shared horizon seam, all 64 completed, and unchanged exact shaft path.');
