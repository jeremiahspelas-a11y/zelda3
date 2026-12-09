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
const point={x:0,y:0,z:0};
const pot={x:.16,y:0,z:.91,kind:'pot'},side={x:.61,y:0,z:.58,kind:'pot'};
const api=runInNewContext(text('function liftIntent(','const castleSoldierSystem=')+'\n({liftIntent,chooseLiftIntent,liftContactPath})');
const opts={range:1.15,clear:()=>true};
assert.equal(U.aimHeading(.15,.10),null);
assert.equal(api.chooseLiftIntent(point,U.aimHeading(.09,1),[side,pot],opts).prop,pot);
assert.equal(api.chooseLiftIntent(point,Math.PI,[side,pot],opts),null);
assert.equal(api.chooseLiftIntent(point,.12,[{...pot,y:.55}],opts),null);
assert.equal(api.chooseLiftIntent(point,.12,[pot],{...opts,clear:()=>false}),null);
assert(Math.abs(U.turnToward(.6,0,1/60))<.6);
const n=U.approach(point,pot,1/30,.53);
assert(!n.done&&n.dx>0&&n.dz>n.dx&&Math.hypot(n.dx,n.dz)<.08);
assert(U.approach({x:.16,z:.26},pot,.02,.4).done);
const p={kind:'bush',x:0,y:0,z:.72,rec:['bush'],screen:28},thuds=[];
const context={
  globalThis:{LinkPickup:U}, ph:p,thuds,performance:{now:()=>2000},
  propHeld:null,propPending:{mode:'lift',o:p},shaftLiftBrake:{arm:()=>thuds.push('shaft brake')},
  wideLight:{clearProp:()=>{thuds.push('ground removed');return true;}},
  confirmOutdoorLift:()=>true,isPalaceBush:o=>o===p,openingPlaythrough:true,
  lightSave:{get:()=>({data:{}})},writeAdventure:o=>thuds.push(o),
  trailWalk:null,rollingUntil:0,invalidatePropOwner:()=>thuds.push('draw invalidated'),
  touchActor:{setCarrying:b=>thuds.push(b),holdPoint:{x:0,y:.34,z:.44}},
  dungeonCue:e=>thuds.push(e),refresh:()=>{},msg:()=>{},dirty:false,
  spawnOriginalDrop:()=>thuds.push('regular drop'),pickupGrip:()=>({height:.33}),pickup:U
};
const branches=text(' function eraseProp(',' function addPropBreak(');
const witness=runInNewContext(branches+"\npropCue('prop.lift',touchActor.holdPoint);propCue('prop.lift',touchActor.holdPoint);propHeld;",context);
assert.equal(witness.rec,p.rec,'carry the same catalog mesh');
assert(witness.skipDraw,'do not draw a second instance in the static grasp frame');
assert.equal(thuds.filter(x=>x==='ground removed').length,1);
assert.equal(thuds.filter(x=>x==='secret.revealed').length,1);
assert(thuds.includes('shaft brake')&&!thuds.includes('outdoor.lift')&&!thuds.includes('regular drop'));
assert(thuds.some(x=>x?.palaceBushCleared===true));
assert.equal( readFileSync(dir+'rom-audio/secret-reveal-effect.json','utf8').includes('"command":27'),true);
assert(readFileSync(dir+'rom-audio/secret-revealed.opus').includes(Buffer.from('OpusHead')));
assert.match(html,/if\(conn.pickupTick\(dt\)\)return;/);
assert.match(html,/if\(!rolling&&!houseAssist&&guard===null\)conn.pickupFace\(x,z,dt\)/);
assert.match(html,/const q=walk\(walker,step.dx,step.dz\);/);
assert.match(html,/mesh.pottery\(p,room===260\?\.70:room===47\?\.85:1\)/);
assert.match(html,/dungeonObjMesh\(put\).pottery\(p,o.scale\)/);
assert.match(html,/confirmPotLift\(a.p,1.04\)\)removeDungeonPot\(a.p,true,profile/);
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
let release=null;
for(let i=0;i<40;i++)rig.draw(time+=.016,{...base,onEvent:(e,hp)=>{if(e==='prop.throw'){release=hp;rig.setCarrying(false);}}});
assert(release&&Number.isFinite(release.y));
console.log('Stick targeting, occlusion, short physical approach, one ROM chime and removal, real Young Link grasp, continuous same-model lift and exact throw socket verified.');
