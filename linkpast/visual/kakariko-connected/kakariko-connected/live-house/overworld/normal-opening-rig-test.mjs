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

let z=45.39; let printed=false;
for(let t=0;t<60;t++) {
 const p=t/59;visible=[];
 const pose={tilt:(-Math.PI/2+.16)*(1-p),breath:0,clip:p>.35?'gPlayerAnim_clink_demo_standup':null,clipProgress:.34+.55*p};
 const a=actor.draw(1+t/60,{x:106.12+1.17*p,y:1.55-.56*p,z,yaw:p*Math.PI/2,storyPose:pose});
 if(a.clip===pose.clip)printed=true;
 assert(visible.every(Number.isFinite));
 assert.equal(visible.length/36,676);
 const upper=visible.filter((v,i)=>i%12===1);
 if(t===59){assert(Math.min(...upper)>=.995);assert(Math.max(...upper)>=1.88);}
}
assert(printed);
console.log('Original stand-up clip blended from bed pose to floor contact.');
