import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script,runInNewContext} from 'node:vm';
const dir=resolve(process.argv[2]||'dist/connected-village')+'/',url=pathToFileURL(dir);
const html=readFileSync(dir+'index.html','utf8');
const text=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j);};
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new Script(m[2]);
await import(new URL('pickup-mechanics.js',url));
const U=globalThis.LinkPickup;
const point={x:0,y:0,z:0},p={...point,z:.72,kind:'bush'};
const code=text('function heldThrowStart(','function dungeonThrowStep');
const {heldThrowStart:start,heldThrowAdvance:step}=runInNewContext(code+'\n({heldThrowStart,heldThrowAdvance})');
for(const kind of ['pot','bush','stone','boulder']){
 const f=start({x:.37,y:1.12,z:1.26},Math.PI/2,kind,1000);
 assert.equal(f.px,.37);assert.equal(f.pz,1.26);assert.equal(f.py,1.12);
 const up=step(f,1100,()=>true,()=>0);assert(up.py>f.py&&up.px>f.px);
 let g=up;
 for(let t=1110;!g.done&&t<3000;t+=12)g=step(g,t,()=>true,()=>0);
 assert.equal(g.hit,'ground');assert.equal(g.py,0);
 let w=step(f,1050,(_q,x)=>x<.40,()=>0);
 assert.equal(w.hit,'wall');assert(w.px<.4&&w.px>=f.px);assert(w.py>1);
}
registerHooks({resolve:(s,c,next)=>s==='three'?{url:new URL('young/vendor/three.module.min.js',url).href,shortCircuit:true}:next(s,c)});
const net=globalThis.fetch;
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:64,height:64});
globalThis.ProgressEvent=class{constructor(type,p){Object.assign(this,p);this.type=type;}};
globalThis.fetch=async(input,...extra)=>{
 const file=new URL(input?.url??input);
 if(file.protocol!=='file:')return net(input,...extra);
 const b=await readFile(file);return new Response(b,{headers:{'Content-Length':String(b.length)}});
};
const {importYoungLink}=await import(new URL('young/actor.js',url));
let mesh;
const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),bufferData(_,values){mesh=values.slice();}},{get:(t,p)=>t[p]??(()=>{})});
const rig=await importYoungLink(gl,{},[],()=>{},1.55);
const base={...point,yaw:0,moving:false,running:false,drop:false};
let time=1;
for(let i=0;i<16;i++)rig.draw(time+=.016,base);
assert(rig.action('propLift')>.60);
const gripTarget={x:0,y:.33,z:.44,spread:.20};
let l,grasp,nr=0,frame,cues=[],prev;
for(let i=0;i<50;i++){
 frame=i;
 rig.draw(time+=.016,{...base,pickupTarget:gripTarget,onEvent:(e,hp)=>{
  cues.push(e);
  if(e==='prop.lift'){
   grasp={i,hp};l=U.latch(p,hp,.33);rig.setCarrying(true);prev=U.follow(l,hp,.175);
   assert.deepEqual(prev,{x:0,y:0,z:.72});
  }
 }});
 assert(mesh.every(Number.isFinite),'skin is finite during each reach frame');
 if(l){
  assert(rig.holdPoint);
  const a=U.follow(l,rig.holdPoint,rig.liftProgress??1);
  assert(a.y>=0&&Math.hypot(a.x-prev.x,a.y-prev.y,a.z-prev.z)<.18,'smooth prop handoff frame to frame');
  prev=a;
  if(i>35)nr++;
 }
}
assert(grasp.i>=6&&grasp.i<=9&&grasp.hp.y<.57&&grasp.hp.z>.26,'grab occurs at the actual crouch, before the overhead lift');
assert(cues.filter(e=>e==='prop.lift').length===1&&prev.y>.92&&nr>1);
assert(rig.action('propThrow')>.3);
let release=null,previous=null,releaseCount=0,windup=null;
for(let i=0;i<40;i++){
 rig.draw(time+=.016,{...base,pickupTarget:gripTarget,onEvent:(e,hp)=>{
  if(e==='prop.throw'){
   release=hp;releaseCount++;rig.setCarrying(false);
   assert(previous!==null&&Math.hypot(hp.x-previous.x,hp.y-previous.y,hp.z-previous.z)<.25,'release crossed cleanly from the last held pose');
  }
 }});
 if(i===4)windup=rig.holdPoint;
 if(!release)previous=rig.holdPoint;
}
assert.equal(releaseCount,1);
assert(release&&Number.isFinite(release.y)&&windup&&windup.z<release.z-.15,'actual animated wrists pull back before release');
console.log({windup,release});
console.log('Verified actual Young Link windup socket and single release; ascending then descending projectile, floor hit, wall stop, prior no-duplicate pickup and finite skin.');
