import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],fixed=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function runtime(html){
 const slice=(a,b,start=0)=>{const from=html.indexOf(a,start);return html.slice(from,html.indexOf(b,from));};
 const props=html.slice(html.indexOf('const ROM_PROP='),html.indexOf('\n}',html.indexOf('function romPropForArea'))+2);
 const field=slice('const WIDE_LIGHT=','const conn=(()=>{');
 const actorWalk=slice(' function walk(p,dx,dz){',' // Flight state lives on the same player.');
 const actualRoute=html.includes(' let roofCutaway=false,roofPitch=null;')?
   slice(' function wideBridge(x,z){',' let roofCutaway=false,roofPitch=null;')+
   'let cottageShells=null;const linkHomeDoor=typeof cottageDoorRegistry==="function"?cottageDoorRegistry(makeLinkHomeDoor()):makeLinkHomeDoor();'+
   slice(' function exteriorCottages(){','// Keep the scouting camera separate from Link'):
   slice(' function wideBridge(x,z){','// Keep the scouting camera separate from Link');
 const propsGuard=slice(' function cannotStepProp(p,dx,dz){',' function renderProps(gl');
 let now=0;
 const context={bytes,URLSearchParams,location:{search:''},Math,performance:{now:()=>now},clock:dt=>{now+=dt;}};
 const air=slice('function yardEdgeTakeoff','const WIDE_LIGHT=');
 return vm.runInNewContext([props,field,actorWalk,actualRoute,propsGuard,html.match(/const WELL_G=[\d.]+/)[0]+';',air,
  "const wideLight=makeWideLight(WIDE_LIGHT,bytes,()=>null,null,ROM_PROP);",
  "const mountainPassage=null,indoors=()=>false,trainingVisible=()=>false,propPending=null,propInVillage=()=>false;",
  "function outdoorStep(){throw Error('Yard route unexpectedly fell back to the old outdoor movement');}",
  "const home=WIDE_LIGHT.atlasStart;",
  "const spawn=[.50,.75,1,1.25,1.75].flatMap(d=>[0,-.25,.25,-.5,.5].map(dx=>[home.x+dx,home.toe+d])).find(([x,z])=>wideLight.idAt(x,z)===home.screen&&wideLight.canStand(x,z,.27));",
  "({w:wideLight,walk,clock,edgeTakeoff,edgeTick,spawn:{x:spawn[0],z:spawn[1],y:wideLight.height(...spawn)}})"
 ].join('\n'),context);
}

const game=runtime(fixed);
function untilWall(start,dz){
 let p=start;
 for(let i=0;i<160;i++){
  game.clock(16.7);p=game.walk(p,0,dz);
  if(p.reason||p.drop)return p;
 }
 return p;
}
const edge=untilWall(game.spawn,.042);
assert.equal(edge.reason,'Hold toward the edge to drop');
assert(edge.z>55.54&&edge.z<55.65);
assert(!edge.drop);
game.clock(250);
let p=game.walk(edge,0,.042);
assert(!p.drop,'An interrupted approach should need a fresh hold');
for(let i=0;i<11&&!p.drop;i++){game.clock(16.7);p=game.walk(p,0,.042);}
assert(p.drop?.yard,'Hold forward from the actual spawn to launch');
assert(p.z>56.20&&p.y<edge.y-.65);
const flight=game.edgeTakeoff(edge,p,{dx:0,dz:.042},.0167,game.walk);
assert(flight?.yard&&flight.duration>flight.lead);
assert(fixed.includes("touchActor?.land();")&&fixed.includes("drop:!!walker.drop"));
let last=edge,done=false,crestReached=false,f=flight;
for(let i=0;i<80;i++){
 const now=game.edgeTick(f,.012),q=now.point;
 assert(q.z>last.z-1e-6&&q.y<=last.y+1e-6);
 if(q.z<flight.crest.z-1e-6)assert.equal(q.y,edge.y,'Do not fall through the top before leaving the edge');
 else crestReached=true;
 last=q;if(!now.flight){done=true;break;}f=now.flight;
}
assert(done&&crestReached&&last.z>=p.z);
assert(Math.abs(last.y-game.w.height(last.x,last.z))<.14);
const below=untilWall(last,-.042);
assert.equal(below.reason,'Hill edge');
for(let i=0;i<20;i++){
 game.clock(16.7);const stay=game.walk(below,0,-.042);
 assert.equal(stay.reason,'Hill edge');assert(!stay.drop);assert.equal(stay.y,below.y);
}
const rock=untilWall({x:109.5,z:51.15,y:game.w.height(109.5,51.15)},.042);
assert.equal(rock.reason,'Rock');assert(!rock.drop);
console.log({from:{x:edge.x,z:edge.z,y:edge.y},landing:last,reverseBlocked:below.reason,fromDefaultSpawn:true});
