import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script} from 'node:vm';
const dir=resolve(process.argv[2]||'dist/connected-village')+'/';
const html=readFileSync(dir+'index.html','utf8');
const js=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function selectSwordTechnique'));
new Script(js);
const rules=readFileSync(dir+'duel-rules.mjs','utf8');
assert(js.includes(rules.replaceAll('export ','')),'runtime is the same tested module');
assert.match(js,/path:\(m,kind\)=>m.variant\?soldierActor\?\.blade\(m.variant,kind\):knifeActor\?\.attackPath/);
const url=pathToFileURL(dir);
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
const T=await import('three');
const {importSoldier,makeKnifeMotionDirector}=await import(new URL('castle-soldier/actor.mjs',url));
const {makeCastleDuels,DUEL_STYLE,SWORD_TECHNIQUES,swordTechniqueTime,duelDistanceToBlade,duelBlade}=await import(new URL('duel-rules.mjs',url));
let floats;
const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),bufferData(_,data){floats=data.slice();}},{get:(t,p)=>t[p]??(()=>{})});
const actual=await importSoldier(gl,{},[],()=>{},'green-soldier');
const origin={x:0,y:0,z:0,yaw:0};
const paths=actual.attackPaths;
assert.equal(paths.sweep.length,13);
assert.equal(paths.thrust.length,13);
assert(paths.sweep.flat().concat(paths.thrust.flat()).every(Number.isFinite));
for(const path of Object.values(paths)){
 for(let i=1;i<path.length;i++)
  assert(Math.hypot(...path[i].map((v,j)=>v-path[i-1][j]))<.55,'blade must not flip between frames');
}
assert(Math.max(...paths.thrust.map(row=>row[3]))>Math.max(...paths.sweep.map(row=>row[3]))+.10);
const min=(kind,x,z)=>Math.min(...Array.from({length:37},(_,i)=>{
 const u=(kind==='thrust'?.28:0)+(i/36)*(kind==='thrust'?.72:1);
 return duelDistanceToBlade(origin,{x,z},duelBlade(paths[kind],u));
}));
assert(min('sweep',.76,.78)<.25);
assert(min('sweep',-.76,.78)<.25);
assert(min('thrust',0,1.34)<.17);
assert(min('thrust',.52,1.12)>.17 && min('thrust',-.52,1.12)>.17);
const dirn=makeKnifeMotionDirector(actual.rig.durations),pos=new T.Vector3(),a=new T.Vector3();
function apply(kind,stage,progress){
 actual.rig.pose(0,false,[{name:SWORD_TECHNIQUES[kind].clip,time:swordTechniqueTime(kind,stage,progress),weight:1}],{kind,stage,progress,weight:1});
 const hand=actual.rig.root.getObjectByName('mixamorigRightHand').getWorldPosition(pos);
 const hip=actual.rig.hip.getWorldPosition(a);
 const center=hand.clone().sub(hip);
 const axis=new T.Vector3(0,1,0).transformDirection(actual.rig.sword.matrixWorld);
 return {center:center.toArray(),axis:axis.toArray()};
}
const p=apply('thrust','tell',.92);
const q=apply('sweep','tell',.92);
assert(Math.abs(p.axis[2])>.88 && Math.abs(q.axis[0])>.90,'windups read differently in silhouette');
const oracle=apply('thrust','swing',.54);
for(let i=0;i<5;i++){apply('sweep','recover',.15);apply('thrust','tell',.8);}
const fixed=apply('thrust','swing',.54);
assert(Math.hypot(...fixed.center.map((x,i)=>x-oracle.center[i]))<.0005,'procedural pose cannot accumulate transforms');
for(const [i,kind] of ['sweep','thrust'].entries()){
 for(let frame=0;frame<18;frame++){
  const stage=frame<6?'tell':frame<12?'swing':'recover',progress=(frame%6)/5,time=swordTechniqueTime(kind,stage,progress);
  const spot={...origin,variant:'green-soldier',index:i,motion:'stance',duel:{kind,stage,progress,time}};
  const director=dirn(1+frame*.05,spot);
  assert.notEqual(director.technique,null);
  actual.draw(1+frame*.05,spot);assert(floats.every(Number.isFinite));
 }
}
function run(p,wanted,{evade=null,wallAt=Infinity,seed=null}={}){
 const d=makeCastleDuels(),m={...origin,variant:'green-soldier',index:1,hp:4,duelLast:seed};
 const setup=DUEL_STYLE[wanted==='sweep'?'sword':'thrust'];
 const marks=[],hits=[];
 for(let t=0;t<=setup.wind+setup.active+setup.rest+100;t+=10){
  const q=evade?.(t,setup)??p;
  d.step(t,q,[m],{
   path:(_,k)=>paths[k],
   clear:()=>t<wallAt,
   hit:(_,at)=>{hits.push(at);return 20;},
   notice:(e,m)=>marks.push([e,m.duel?.kind]),
  });
 }
 assert.deepEqual(marks[0],['tell',wanted]);
 return {hits,marks};
}
const close={x:0,y:0,z:.89},far={x:0,y:0,z:1.34};
assert.equal(run(close,'sweep').hits.length,1);
assert.equal(run(far,'thrust').hits.length,1);
assert.equal(run(close,'thrust',{seed:'sweep'}).hits.length,1);
assert.equal(run(far,'thrust',{wallAt:350}).hits.length,0);
for(const x of [-.56,.56])
 assert.equal(run(far,'thrust',{evade:t=>t<270?far:{x,y:0,z:1.20}}).hits.length,0);
assert.equal(run(close,'sweep',{evade:t=>t<410?close:{x:0,y:0,z:1.72}}).hits.length,0);
for(const x of [-.72,.72])
 assert.equal(run(close,'sweep',{evade:t=>t<350?close:{x,y:0,z:.74}}).hits.length,1);
console.log('Actual green guard draws two different windups, uses a narrow long thrust and broad sweep, and gives different spacing answers. Confirmed continuous blade path, stable bone solve, assigned reach, alternating pattern, one contact, and wall rejection.');
