import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
const site=pathToFileURL(process.argv[2]+'/');
// Node captures the actual Three.js skinned mesh; texture decoding is not under test.
const three=new URL('young/vendor/three.module.min.js',site).href;
registerHooks({resolve:(s,c,next)=>s==='three'?{url:three,shortCircuit:true}:next(s,c)});
const net=globalThis.fetch;
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:64,height:64});
globalThis.ProgressEvent=class {constructor(type,p){Object.assign(this,p);this.type=type;}};
globalThis.fetch=async(input,...extra)=>{
 const url=new URL(input?.url??input);
 if(url.protocol!=='file:')return net(input,...extra);
 const b=await fs.readFile(url);
 return new Response(b,{headers:{'Content-Length':String(b.length)}});
};


const T=await import(three);
const {importUncle}=await import(new URL('uncle-equipment/uncle_actor.js',site));
let captured,drawn=0,visible=[];
const gl=new Proxy({
 createTexture:()=>({}),getAttribLocation:()=>0,bufferData(_target,v){captured=v.slice();},
 drawArrays(_t,first,count){drawn+=count;for(let j=first*12;j<(first+count)*12;j+=12)visible.push([...captured.slice(j,j+3)]);}
},{get:(t,p)=>t[p]??(()=>{})});
const u=await importUncle(gl,{},[],()=>{});
assert.equal(u.triangles,9966);
assert.equal(u.rig.skin[0].skeleton.bones.length,66);
assert.equal(u.rig.clips,15);
assert.equal(u.rig.sword.parent.name,'mixamorigLeftHand');
assert.equal(u.rig.shield.parent.name,'mixamorigRightForeArm');
// Project the actual fixed arched frame along the direction of travel.
// Sampling the whole animated silhouette includes the sword and shield.
const {trial:frame}=JSON.parse(await fs.readFile(new URL('asset-studio/door-geometry.json',site)));
const step=.003,minX=-.66,W=441,H=468,grid=new Uint8Array(W*H);
const cross=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
for(let i=0;i<frame.movingStart;i+=9){
 const v=[0,3,6].map(j=>[1.26*frame.p[i+j],1.26*frame.p[i+j+1]]);
 if(Math.abs(cross(v[0],v[1],...v[2]))<1e-10)continue;
 const xs=v.map(p=>p[0]),ys=v.map(p=>p[1]);
 const a=Math.max(0,Math.ceil((Math.min(...xs)-minX)/step));
 const b=Math.min(W-1,Math.floor((Math.max(...xs)-minX)/step));
 const lo=Math.max(0,Math.ceil(Math.min(...ys)/step));
 const hi=Math.min(H-1,Math.floor(Math.max(...ys)/step));
 for(let y=lo;y<=hi;y++)for(let x=a;x<=b;x++){
  const t=v.map((p,j)=>cross(p,v[(j+1)%3],minX+x*step,y*step));
  if(t.every(p=>p>=0)||t.every(p=>p<=0))grid[y*W+x]=1;
 }
}
let tallest=0,widest=0;
for(let j=0;j<96;j++){
 visible=[];u.draw(10+j/15,{x:0,y:0,z:0,yaw:0,moving:true,walkTime:j/15,walkMix:1});
 const vertices=visible;
 for(const [x,y,z] of vertices){
  tallest=Math.max(tallest,y);widest=Math.max(widest,Math.abs(x));
  // Ignore the floor: the frame opening is tested independently of foot contact.
  const u=Math.round((x-minX)/step),v=Math.round(y/step);
  assert(Number.isFinite(z)&&u>0&&u<W-1&&v>=0&&v<H-1);
  if(y>.022)assert(!grid[v*W+u],`Equipped uncle must clear the original arch: ${x} ${y} at pose ${j}`);
 }
}
assert(tallest<1.33&&widest<.45);
console.log('96 equipped walking poses clear the unchanged arch:',{tallest,widest});
