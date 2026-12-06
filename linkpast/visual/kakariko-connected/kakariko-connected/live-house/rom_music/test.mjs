import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const {route,make}=vm.runInNewContext(fs.readFileSync(new URL('player.js',import.meta.url),'utf8')+'\n({route:romRouteCue,make:makeRomPlayer});');
const dir=new URL('../../../kakariko-reference/private-site/dist/connected-village/rom-audio/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',dir),'utf8'));
const tick=()=>new Promise(r=>setImmediate(r));
class Param {
 value=0; calls=[];
 cancelAndHoldAtTime(t){this.calls.push(['hold',t]);}
 linearRampToValueAtTime(v,t){this.value=v;this.calls.push(['ramp',v,t]);}
}
function harness(){
 const sources=[],gains=[],tasks=new Map(),ctx={state:'suspended',currentTime:0,destination:{},
   createGain(){const a={gain:new Param(),connect(){},disconnect(){}};gains.push(a);return a;},
   createBufferSource(){const s={connect(){},disconnect(){},start(t){this.started=t;},stop(t){this.stopped=t;}};sources.push(s);return s;},
   resume(){this.state='running';},async decodeAudioData(){return {duration:250};}};
 const player=make(ctx,manifest.tracks,id=>new Promise(resolve=>tasks.set(id,resolve)));
 return {ctx,sources,gains,tasks,player};
}
test('34 original cues, decodable files, and real ROM commands for town, woods path, and house',()=>{
 assert.equal(manifest.tracks.length,34);
 for(const a of manifest.tracks){const data=fs.readFileSync(new URL(a.file,dir));assert.ok(data.length>10000);assert.equal(data.subarray(0,4).toString(),'OggS');}
 assert.equal(manifest.tracks[6].name,'Kakariko Village');
 assert.ok(manifest.tracks[6].loopStart>6&&manifest.tracks[6].loopEnd>90);
 assert.equal(route(manifest,24,null).id,7);
 assert.equal(route(manifest,33,null).id,7);
 assert.equal(route(manifest,26,null).id,2);
 assert.deepEqual(JSON.parse(JSON.stringify(route(manifest,24,75))),{id:7,level:.72});
});
test('same cue never restarts; moving to a new cue schedules a crossfade',async()=>{
 const {player,tasks,sources,ctx,gains}=harness();player.choose(7);assert.equal(tasks.size,0);
 await player.play();tasks.get('track-07.opus')(0);await tick();assert.equal(player.status().played,7);assert.equal(sources.length,1);
 player.choose(7,.72);assert.equal(sources.length,1);assert.equal(gains[1].gain.value,.72);
 ctx.currentTime=10;player.choose(2);tasks.get('track-02.opus')(0);await tick();assert.equal(player.status().played,2);
 assert.ok(sources[1].loop);assert.ok(sources[0].stopped>11&&sources[1].started<10.1);
});
test('a late download cannot overwrite a return to the current cue',async()=>{
 const {player,tasks,sources}=harness();player.choose(7);await player.play();
 tasks.get('track-07.opus')(0);await tick();
 player.choose(2);player.choose(7);tasks.get('track-02.opus')(0);await tick();
 assert.equal(player.status().played,7);assert.equal(sources.length,1);
});
