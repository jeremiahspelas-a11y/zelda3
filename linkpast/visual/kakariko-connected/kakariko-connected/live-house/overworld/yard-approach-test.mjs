import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],fixed=fs.readFileSync(site+'/index.html','utf8');
const previous=fs.readFileSync(process.argv[3],'utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function runtime(html){
 const slice=(a,b,start=0)=>{const from=html.indexOf(a,start);return html.slice(from,html.indexOf(b,from));};
 const props=html.slice(html.indexOf('const ROM_PROP='),html.indexOf('\n}',html.indexOf('function romPropForArea'))+2);
 const field=slice('const WIDE_LIGHT=','const conn=(()=>{');
 const actorWalk=slice(' function walk(p,dx,dz){',' // Flight state lives on the same player.');
 const actualRoute=slice(' function wideBridge(x,z){','// Keep the scouting camera separate from Link');
 const propsGuard=slice(' function cannotStepProp(p,dx,dz){',' function renderProps(gl');
 const context={bytes,URLSearchParams,location:{search:''},Math};
 return vm.runInNewContext([props,field,actorWalk,actualRoute,propsGuard,
  "const wideLight=makeWideLight(WIDE_LIGHT,bytes,()=>null,null,ROM_PROP);",
  "const mountainPassage=null,indoors=()=>false,trainingVisible=()=>false,propPending=null,propInVillage=()=>false;",
  "function outdoorStep(){throw Error('Yard route unexpectedly fell back to the old outdoor movement');}",
  "const home=WIDE_LIGHT.atlasStart;",
  "const spawn=[.50,.75,1,1.25,1.75].flatMap(d=>[0,-.25,.25,-.5,.5].map(dx=>[home.x+dx,home.toe+d])).find(([x,z])=>wideLight.idAt(x,z)===home.screen&&wideLight.canStand(x,z,.27));",
  "({w:wideLight,walk,spawn:{x:spawn[0],z:spawn[1],y:wideLight.height(...spawn)}})"
 ].join('\n'),context);
}
const before=runtime(previous),after=runtime(fixed);
function straight(run,p,dx,dz,n=200){
 let q=p;
 for(let i=0;i<n;i++){
  q=run.walk(q,dx,dz);
  if(q.reason)return q;
 }
 return q;
}
const blocked=straight(before,before.spawn,0,.042);
assert.equal(blocked.reason,'Native wall, bank or blocked edge');
assert(blocked.z>53.2&&blocked.z<53.55,'Reproduce the early stop from the real spawn');
const touch=straight(after,after.spawn,0,.042);
assert(['Hill edge','Hold toward the edge to drop'].includes(touch.reason));
assert(touch.z>55.54&&touch.z<55.64,'Only the visible cliff and player radius should stop the approach');
for(const x of [106.35,106.75,107.4,108.35]){
 const z=51.15,q=straight(after,{x,z,y:after.w.height(x,z)},0,.045);
 assert(['Hill edge','Hold toward the edge to drop'].includes(q.reason));assert(q.z>55.52&&q.z<55.66);
}
const toe=straight(after,{x:108,z:56.85,y:after.w.height(108,56.85)},0,-.042);
assert.equal(toe.reason,'Hill edge');assert(toe.z>56.14&&toe.z<56.25);
const rock=straight(after,{x:109.5,z:51.15,y:after.w.height(109.5,51.15)},0,.047);
assert.equal(rock.reason,'Rock','The new rock still blocks on its real outline');
const wall=straight(after,{x:109,z:49.635,y:after.w.height(109,49.635)},0,-.045);
assert(wall.reason,'Do not remove the actual house wall');
let changed=0;
for(let z=-127.75;z<127;z+=1)for(let x=-31.75;x<223;x+=1)if(before.w.canStand(x,z)!==after.w.canStand(x,z)){
 changed++;assert(x>84&&x<117&&z>37&&z<58,'Collision changes must stay inside Link’s yard');
}
assert(changed>8&&changed<100);
console.log({old:blocked,new:touch,roadSide:toe,rock,changed,drive:'real spawn / conn.walk / held input'});
