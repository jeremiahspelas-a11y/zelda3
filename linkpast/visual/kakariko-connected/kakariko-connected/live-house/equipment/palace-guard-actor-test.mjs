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

const T=await import(three),{importPalaceGuard}=await import(new URL('palace-guards/palace-guard-actor.js',site));
let captured,drawn=0,uploads=0;
const gl=new Proxy({
 createTexture:()=>({}),getAttribLocation:()=>0,
 bufferData(_target,data){captured=data.slice();},texImage2D(){uploads++;},
 drawArrays(_t,first,count){drawn+=count;}
},{get:(t,p)=>t[p]??(()=>{})});
const u=await importPalaceGuard(gl,{},[],()=>{});
assert.equal(u.triangles,4188);assert.equal(u.rig.skin[0].skeleton.bones.length,58);assert.equal(u.rig.clips,12);assert.equal(uploads,1);
const post={x:10,y:2,z:-4,yaw:0,alert:false};
u.draw(0,post);const original=captured.slice();
assert.equal(drawn,4188*3);
for(let t=0;t<6;t+=.125){
 drawn=0;u.draw(t,{...post,alert:t>=3});
 assert.equal(drawn,4188*3);
 assert(captured.every(Number.isFinite));
 const y=captured.filter((_,i)=>i%12===1);
 assert(Math.abs(Math.min(...y)-post.y-.009)<1e-5);
 assert(Math.max(...y)<post.y+2.25);
}
u.draw(0,{...post,x:13,z:-8,yaw:Math.PI/2});
for(let i=0;i<captured.length;i+=12){
 assert(Math.abs(captured[i]-13-(original[i+2]+4))<1e-5);
 assert(Math.abs(captured[i+2]+8+(original[i]-10))<1e-5);
}
const head=u.rig.root.getObjectByName('mixamorigHead');
const front=u.rig.root.getObjectByName('headfront');
assert(front.getWorldPosition(new T.Vector3()).z>head.getWorldPosition(new T.Vector3()).z,'The actor faces +Z at yaw zero');
u.draw(0.5,post);const rest=captured.slice();
u.draw(0.5,{...post,alert:true});
assert(captured.some((v,i)=>Math.abs(v-rest[i])>.01),'Alert must change the actual skinned pose');
console.log('Golden Sentinel: 4,188 triangles, 58 joints, 12 clips, base texture upload, planted idle/alert and +Z facing verified.');
