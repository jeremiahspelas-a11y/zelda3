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
const {importYoungLink}=await import(new URL('young/actor.js',site));
let capture,visible;
const gl=new Proxy({createTexture:()=>({}),getAttribLocation:()=>0,bufferData(_t,v){capture=v.slice();},drawArrays(_t,a,n){visible.push(...capture.slice(a*12,(a+n)*12));}},
 {get:(t,p)=>t[p]??(()=>{})});
const actor=await importYoungLink(gl,{},[],()=>{},1.08675);
for(const [state,tilt,x,y,z] of [['sleep',-Math.PI/2,106.12109,1.54955,45.390475],['awake',-Math.PI/2+.16,106.12109,1.57955,45.390475],['stand',0,107.29983,.990264,45.390475]]){
 visible=[];actor.draw(1,{x,y,z,yaw:0,storyPose:{tilt,breath:0}});
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<visible.length;i+=12)for(let j=0;j<3;j++){const v=visible[i+j];assert(Number.isFinite(v));lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v);}
 assert.equal(visible.length/36,676,'The original skeleton renders without premature equipment');
 if(state==='stand')assert(hi[1]-lo[1]>.97,'Standing keeps full original height');
 else assert(hi[2]-lo[2]>.95&&hi[1]-lo[1]<.56,'The rig lies along the mattress, not through a wall');
 console.log(state,lo,hi,visible.length/36);
 if(process.argv[3])await fs.writeFile(process.argv[3]+'/'+state+'.bin',Buffer.from(new Float32Array(visible).buffer));
}
