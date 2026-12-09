import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const dir=process.argv[2]??'/tmp/zelda-cinematic-audio-check';
const html=fs.readFileSync(dir+'/index.html','utf8');
const weather=vm.runInNewContext(fs.readFileSync(dir+'/opening-storm.js','utf8')+'\nLightWorldStorm');
const make=weather.makeStormTimeline;
function collect(values,reduced=false,condition=()=>true){
 let offset=0;
 const beat=make(()=>values[offset++%values.length]/10);
 const events=[];
 let prior=-1;
 for(let f=0;f<2600;f++){
  const b=beat(f,condition(f),reduced);
  if(b.thunder&&b.cycle!==prior){
    events.push([f,b.cycle,b.strength,b.bolt,b.delay]);prior=b.cycle;
  }
 }
 return events;
}
const a=collect([1,9,4,2,8,3,0,7,5]),b=collect([8,0,7,1,4,9,6,5,2]);
assert.ok(a.length>3&&b.length>3);
assert.notEqual(a[0][0],b[0][0]);
assert.ok(new Set(a.slice(1).map((e,i)=>e[0]-a[i][0])).size>1);
for(const e of a)assert.ok(e[2]>0&&e[3]===e[2]&&e[4]>=0&&e[4]<.6);
const gentle=collect([1,9,4,2,8,3,0,7,5],true);
assert.deepEqual(gentle.map(e=>[e[0],e[1],e[4]]),a.map(e=>[e[0],e[1],e[4]]));
for(const e of gentle)assert.ok(e[2]<=.12&&e[3]===0);
const indoors=collect([2,6,7],false,f=>f>250&&f<600||f>900);
assert.ok(indoors.every(e=>e[0]>325&&e[0]<600||e[0]>975));
const slept=make(()=>0);
slept(0,true);
assert.ok(slept(76,true).thunder);
assert.ok(!slept(2400,true).thunder);
assert.ok(!slept(2401,false).on);
assert.ok(!slept(2402,true).thunder);
assert.match(html,/organicOpeningWeather\?\.\(clock,outside,[^)]+\)/);
assert.match(html,/openingStormBeat\.cycle!==thunderFrame\)\{\s*thunderFrame=openingStormBeat\.cycle;stormCue\('thunder',openingStormBeat\.delay\)/);
assert.match(html,/thunder:'opening-thunder\.opus'/);
assert.match(html,/indoor:'opening-indoor-rain\.opus',outdoor:'opening-rain\.opus'/);

const begin=html.indexOf(' let openingRainSoundAt='),end=html.indexOf(' const label=(s=player?.status())',begin);
const listeners={},updates=[];
let activation=false, resolved=null,resumes=[], rainListener=null;
const mock=class{
 state='suspended';
 resume(){
  resumes.push(activation);
  return new Promise(resolve=>{resolved=()=>{this.state='running';resolve();};});
 }
};
const c=vm.createContext({
 window:{AudioContext:mock}, document:{documentElement:{dataset:{romOpening:true}},addEventListener:(n,fn)=>listeners[n]=fn},
 bytes(){}, conn:{rainAudible(){},stormAudioState:()=>({active:true,inside:true})},
 performance:{now:()=>42}, makeRomEffects:()=>({setEnabled(){},async preload(){}}),effects:null,
 makeRomStorm:(audio,bytes,onRain)=>{rainListener=onRain;return {preload(){},update:u=>updates.push([u.active,u.inside,u.enabled])};},
 makeRomPlayer:()=>({preload(){},status:()=>({enabled:true})}),player:null,
 fxEnabled:true,armed:true,audio:null,storm:null,SNES_MUSIC:{tracks:[]},
 label(){},start(){},markCue(){},console,
});
const audioHarness=html.slice(begin,end);
for(const [,name] of audioHarness.matchAll(/\.\.\.([A-Z_]+(?:FX|EFFECTS))/g))c[name]={};
vm.runInContext(audioHarness,c);
assert.equal(c.window.startOpeningAudio({isTrusted:false}),false);
assert.deepEqual(resumes,[]);
listeners['rom-storm-cue']({detail:'start'});
assert.deepEqual(resumes,[false]);
assert.equal(c.window.openingAudioStatus().contextRunning,false);
activation=true;
assert.equal(c.window.startOpeningAudio({isTrusted:true}),true);
activation=false;
assert.deepEqual(resumes,[false,true]); // resume was called synchronously in the click.
assert.equal(c.window.openingAudioStatus().rainStartedAt,null);
resolved();await new Promise(resolve=>setImmediate(resolve));
assert.deepEqual(updates,[[true,true,true]]);
rainListener();
assert.equal(c.window.openingAudioStatus().rainStartedAt,42);
assert.equal(c.window.openingAudioStatus().contextRunning,true);
console.log('Variable flash intervals; phase-aligned delayed native thunder; no missed backlog; Reduced Motion; autoplay attempt and synchronous Start retry.');
