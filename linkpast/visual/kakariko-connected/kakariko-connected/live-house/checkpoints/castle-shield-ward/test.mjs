import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script,runInNewContext} from 'node:vm';
const dir=resolve(process.argv[2]||'dist/connected-village')+'/';
const h=readFileSync(dir+'index.html','utf8');
const js=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function updateGuardWard'));
new Script(js);
assert(js.includes(readFileSync(dir+'duel-rules.mjs','utf8').replaceAll('export ','')));
const url=pathToFileURL(dir);
const {makeCastleDuels,updateGuardWard,duelGuardParry}=await import(new URL('duel-rules.mjs',url));
const p={x:0,y:0,z:1.11};
for(const variant of [null,'green-soldier','blue-soldier']){
 const m={x:0,y:0,z:0,yaw:0,duelAware:true,hp:4,variant};
 const slash={key:'slash'};
 updateGuardWard(m,40,p,true);
 updateGuardWard(m,80,p,true);
 assert(m.shieldBrace<.80&&!duelGuardParry(m,p,slash));
 updateGuardWard(m,204,p,true);
 assert(m.shieldBrace>.99&&duelGuardParry(m,p,slash));
 assert(!duelGuardParry(m,{...p,z:-1},slash)&&!duelGuardParry(m,{...p,x:.84,z:.12},slash));
 assert(!duelGuardParry(m,{...p,y:1},slash)&&!duelGuardParry(m,p,{key:'jumpCut'}));
 updateGuardWard(m,709,p,true);
 assert.equal(m.shieldBrace,0);assert(!duelGuardParry(m,p,slash));
 const arena=makeCastleDuels(),mob={x:0,y:0,z:0,yaw:0,hp:4,index:1,variant};
 const close={...p,z:.78};
 const timeline=[];
 for(let at=0;at<=1050;at+=20)
  arena.step(at,close,[mob],{clear:()=>true,hit:()=>16,shieldThreat:true,path:()=>[[0,0,0,1],[0,0,0,1]],notice:(what)=>timeline.push([what,at])});
 assert(timeline.some(([what,t])=>what==='tell'&&t>=(variant?665:545)),'ward must end, leaving a genuine AI attack');
}
const blockSrc=js.slice(js.indexOf(" const [rBtn,rCaption]=padded('Block'"),js.indexOf(' const [cBtn,cCaption]'));
const listeners=new Map(),btn={setAttribute(){},addEventListener(type,fn){listeners.set(type,fn)},setPointerCapture(id){this.held=id}};
const ctx={guardPointer:null,keyboardGuardUntil:0,padded:(label,_,__,caption,click)=>{assert.equal(label,'Block');assert.equal(caption,'Hold');btn.click=click;return [btn,{}]},performance:{now:()=>1000},turnGuardOn:()=>true,stopGuard:()=>{ctx.guardPointer=null;}};
runInNewContext(blockSrc,ctx);
const event=id=>({button:0,pointerId:id,isPrimary:false,preventDefault(){}});
listeners.get('pointerdown')(event(5));assert.equal(ctx.guardPointer,5);assert.equal(btn.held,5);
listeners.get('pointerdown')(event(9));listeners.get('pointerup')(event(9));assert.equal(ctx.guardPointer,5);
listeners.get('pointercancel')(event(5));assert.equal(ctx.guardPointer,null);
listeners.get('pointerdown')(event(5));listeners.get('lostpointercapture')(event(5));assert.equal(ctx.guardPointer,null);
btn.click({detail:0});assert.equal(ctx.keyboardGuardUntil,1680);
registerHooks({resolve:(s,c,next)=>s==='three'?{url:new URL('young/vendor/three.module.min.js',url).href,shortCircuit:true}:next(s,c)});
const net=globalThis.fetch;globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:64,height:64});
globalThis.ProgressEvent=class{constructor(type,p){Object.assign(this,p);this.type=type;}};
globalThis.fetch=async(input,...extra)=>{
 const file=new URL(input?.url??input);
 if(file.protocol!=='file:')return net(input,...extra);
 const b=await readFile(file);return new Response(b,{headers:{'Content-Length':String(b.length)}});
};
const T=await import('three');
const {importSoldier}=await import(new URL('castle-soldier/actor.mjs',url));
const {importPalaceGuard}=await import(new URL('castle-knife-guard/knife-guard-actor.js',url));
let mesh;
const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),bufferData(_x,d){mesh=d.slice()}},{get:(t,p)=>t[p]??(()=>{})});
for(const variant of ['knife-guard','green-soldier','blue-soldier']){
 const a=variant==='knife-guard'?await importPalaceGuard(gl,{},[],()=>{}):await importSoldier(gl,{},[],()=>{},variant);
 const {rig}=a, v=()=>new T.Vector3();
 const sample=(weight,time=.35)=>{
  rig.pose(0,false,[{name:'Combat_Stance',time,weight:1}],null,null,weight);
  const data=['LeftArm','LeftForeArm','LeftHand'].map(n=>rig.root.getObjectByName('mixamorig'+n).getWorldPosition(v()));
  const hip=rig.hip.getWorldPosition(v());
  return {z:(rig.shield.getWorldPosition(v()).z-hip.z)*rig.scale,normal:new T.Vector3(0,0,1).transformDirection(rig.shield.matrixWorld).z,
    lengths:[data[0].distanceTo(data[1]),data[1].distanceTo(data[2])],hand:data[2]};
 };
 for(const time of [.10,.35,.65,1]){
  const neutral=sample(0,time),raised=sample(1,time),reset=sample(0,time);
  assert(raised.z>.29&&raised.normal>.85,variant+' front shield '+JSON.stringify(raised));
  assert(neutral.hand.distanceTo(reset.hand)<1e-5);
  assert(neutral.lengths.every((n,i)=>Math.abs(n-raised.lengths[i])<1e-5));
 }
 for(let i=0;i<=20;i++){
  a.draw(1+i*.05,{x:0,y:0,z:0,yaw:0,index:1,motion:'stance',shieldBrace:Math.sin(i/20*Math.PI)});
  assert(mesh.every(Number.isFinite));
 }
}
console.log('Touch shield ownership and release, actual three guard rigs, front and flank behavior, varied ward/recovery, and resumed AI attacks verified.');
