// Real Three.js mixer + ROM-derived GLB, no UI. WebGL transport and bitmap decoding
// are stubbed only here; the renderer's branch/draw counts are still exercised.
import assert from 'node:assert/strict';
import {cp,mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const source=process.argv[2]??new URL('../../kakariko-reference/private-site/dist/connected-village/young/',import.meta.url);
const tmp=await mkdtemp(join(tmpdir(),'kakariko-actor-'));
try{
 await cp(source,tmp,{recursive:true});
 await writeFile(join(tmp,'package.json'),'{"type":"module"}');
 const alias=join(tmp,'node_modules/three');await mkdir(alias,{recursive:true});
 for(const rel of ['three.module.min.js','three.core.min.js'])await cp(join(tmp,'vendor',rel),join(alias,rel));
 await writeFile(join(alias,'package.json'),'{"type":"module","exports":"./three.module.min.js"}');
 const nativeFetch=globalThis.fetch;
 globalThis.fetch=async (input,opts)=>{
  const url=input.url??input.toString();
  return url.startsWith('file:')?new Response(await readFile(new URL(url))):nativeFetch(input,opts);
 };
 globalThis.self=globalThis;
 globalThis.createImageBitmap=async()=>({width:64,height:64});
 globalThis.ProgressEvent=class{constructor(type,props){Object.assign(this,{type,...props});}};
 let triangles=0;
 const gl=new Proxy({drawArrays(m,start,verts){triangles+=verts/3;},getAttribLocation(){return 4;}},{
  get(obj,key){return obj[key]??(/^[A-Z]/.test(key)?0:()=>({}));}
 });
 const {importYoungLink}=await import(pathToFileURL(join(tmp,'actor.js')).href);
 const actor=await importYoungLink(gl,{},[],()=>{},.945);
 assert.equal(actor.stats.height,.945);
 assert.equal(actor.stats.animations,573);
 assert.equal(actor.stats.swordTriangles,114);
 assert.equal(actor.stats.shieldTriangles,26);
 let clock=1,info;
 const events=[],strikeProfiles=[];
 function advance(seconds,opts={}){
  for(let i=0;i<Math.ceil(seconds*30);i++){
   clock+=1/30;triangles=0;
   info=actor.draw(clock,{x:0,y:0,z:0,yaw:0,moving:false,running:false,drop:false,onEvent:(e,profile)=>{if(e!=='sword.stow.complete')events.push(e);if(profile)strikeProfiles.push(profile);},...opts});
  }
  return info;
 }
 const stowedClip=advance(.1).clip,stowedTriangles=triangles;
 assert.equal(actor.swordDrawn,false);
 assert.equal(info.shieldPlacement,'back');assert.equal(info.swordPlacement,'scabbard');
 assert.equal(stowedTriangles,696+26);
 assert(actor.action('swing')>0);advance(.1);assert.equal(actor.swordDrawn,false);
 const heldClip=advance(.5).clip,drawnTriangles=triangles;
 assert.equal(actor.swordDrawn,true);assert.equal(actor.canStow,true);
 assert.notEqual(heldClip,stowedClip);assert.equal(drawnTriangles,696-20+114+26);
 assert.equal(info.shieldPlacement,'hand');assert.equal(info.swordPlacement,'hand');
 assert.match(advance(.26,{moving:true}).clip,/normal_walk$/);
 assert.match(advance(.25,{moving:true,running:true}).clip,/fighter_run$/);
 assert.equal(triangles,drawnTriangles);
 assert(actor.action('swing')>0);advance(.55);
 assert.deepEqual(events,['sword.draw','sword.swish','sword.contact']);
 assert.equal(triangles,drawnTriangles);
 actor.guard(true);advance(.85);assert.equal(actor.guardReady,true);
 assert.equal(triangles,drawnTriangles);actor.guard(false);advance(.85);assert.equal(triangles,drawnTriangles);
 assert(actor.action('stow')>0);advance(.12);actor.cancelAction();
 advance(.24);assert.equal(actor.canStow,true);assert.equal(triangles,drawnTriangles);
 assert(actor.action('stow')>0);advance(.85);
 assert.equal(actor.canStow,false);assert.equal(triangles,stowedTriangles);
 assert.equal(info.shieldPlacement,'back');
 actor.guard(true);advance(.85);assert.equal(info.shieldPlacement,'hand');assert.equal(info.swordPlacement,'scabbard');assert.equal(triangles,stowedTriangles);
 actor.guard(false);advance(.85);assert.equal(info.shieldPlacement,'back');assert.equal(triangles,stowedTriangles);
 assert.deepEqual(events,['sword.draw','sword.swish','sword.contact','shield.raise','shield.lower','sword.stow','shield.raise','shield.lower']);
 const dur=actor.action('roll');
 assert(dur>.55&&dur<.67);assert.match(advance(.20).clip,/landing_roll_free/);
 assert.equal(advance(.12,{drop:true}).phase,'fall');assert.match(info.clip,/normal_fall$/);
 actor.land();assert.equal(advance(.10).phase,'land');assert.match(info.clip,/short_landing_free/);
 assert.equal(advance(.30,{moving:true}).phase,'locomotion');assert.match(info.clip,/normal_walk_free$/);
 events.length=0;
 assert(actor.action('propLift')>0);
 assert.match(advance(.10).clip,/normal_carryB_free$/);
 advance(.75);assert.deepEqual(events,['prop.lift'],'only one lift cue plays');
 actor.setCarrying(true);advance(.23);
 const held=actor.holdPoint;assert(held.y>.40&&Number.isFinite(held.x)&&Number.isFinite(held.z),'two animated hands supply carry anchor');
 assert.match(advance(.33,{moving:true}).clip,/_carry_walk/);
 assert.match(advance(.28,{moving:true,running:true}).clip,/_carry_run/);
 assert(!actor.action('swing'));
 assert(actor.action('propThrow')>0);assert.match(advance(.10).clip,/normal_throw_free/);
 advance(.66);assert.deepEqual(events,['prop.lift','prop.throw'],'one throw cue');
 actor.setCarrying(false);advance(.25);assert.equal(actor.holdPoint,null);
 const swordNames={
  slashRight:'fighter_Lside_kiru',slashLeft:'fighter_Rside_kiru',
  overhead:'fighter_normal_kiru',thrust:'fighter_pierce_kiru',
  rightFinish:'fighter_Lside_kiru_finsh',leftFinish:'fighter_Rside_kiru_finsh',
  overheadFinish:'fighter_normal_kiru_finsh',thrustFinish:'fighter_pierce_kiru_finsh',
  jumpCut:'fighter_Lpower_jump_kiru',spinCut:'fighter_rolling_kiru'};
 assert(actor.action('draw')>0);advance(.75);assert(actor.swordDrawn);
 for(const [key,clip] of Object.entries(swordNames)){
  events.length=strikeProfiles.length=0;assert(actor.action(key)>0,key);
  const start=advance(.05);assert.equal(start.clip,'gPlayerAnim_link_'+clip);
  advance(1.45);assert.deepEqual(events,['sword.swish','sword.contact'],key);
  assert.equal(strikeProfiles[0].key,key);assert.equal(strikeProfiles[0].radial,key==='spinCut');
 }
 events.length=strikeProfiles.length=0;
 assert(actor.action('slashRight'));assert(!actor.action('slashLeft'),'cannot interrupt the active blade arc');
 assert(actor.actionPace>0&&actor.actionPace<1);advance(.37);assert(actor.swordCanLink,'recovery provides a legitimate link window');
 assert(actor.action('slashLeft'));advance(.7);
 assert.deepEqual(strikeProfiles.map(p=>p.key),['slashRight','slashLeft']);
 assert(actor.chargeSword());assert.match(advance(.15).clip,/power_kiru_start$/);
 assert.match(advance(.45,{moving:true}).clip,/power_kiru_walk$/);
 assert.match(advance(.12,{moving:true,chargeSide:true}).clip,/power_kiru_side_walk$/);
 assert(actor.finishCharge(false));assert.match(advance(.08).clip,/power_kiru_wait_end$/);
 advance(.65);assert(actor.chargeSword());advance(.7);
 assert(actor.finishCharge(true));assert.equal(advance(.08).phase,'spinCut');
 advance(1.2);assert(actor.chargeSword());advance(.5);
 assert.equal(advance(.1,{drop:true}).phase,'fall');assert(!actor.finishCharge(true));
 console.log('Real GLB/mixer: ten source swings, matching contact profiles, charge and interruption.');
 console.log('Real GLB/mixer pass with lift, carry, throw: draw, carry during walk/run, slash, guard, interrupted stow, and completed stow.');
}finally{await rm(tmp,{recursive:true,force:true});}
