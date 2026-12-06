import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
const {route,make}=vm.runInNewContext(fs.readFileSync(new URL('player.js',import.meta.url),'utf8')+'\n({route:romRouteCue,make:makeRomPlayer});');
const dir=process.env.KAKARIKO_TEST_AUDIO_DIR?pathToFileURL(process.env.KAKARIKO_TEST_AUDIO_DIR.replace(/\/$/,'')+'/'):new URL('../../../kakariko-reference/private-site/dist/connected-village/rom-audio/',import.meta.url);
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
test('original effects use an independent bus and only play validated, enabled cues',async()=>{
 const makeFx=vm.runInNewContext(fs.readFileSync(new URL('effects.js',import.meta.url),'utf8')+';makeRomEffects;');
 const manifestFx=JSON.parse(fs.readFileSync(new URL('effects.json',dir)));
 const cues=manifestFx.cues;
 assert.equal(manifestFx.romSha1,manifest.romSha1);
 const original=['sword.swish','shield.block'];
 const gear=Object.entries({'sword.draw':0x1803,'sword.stow':0x1802,'shield.raise':0x181f,'shield.lower':0x1826});
 assert.deepEqual(original.map(k=>[cues[k].apuPort,cues[k].command]),[[2,1],[2,6]]);
 assert.notEqual(cues['sword.swish'].pcmHash,cues['shield.block'].pcmHash);
 assert.deepEqual(Object.keys(cues).sort(),[...original,...gear.map(g=>g[0])].sort());
 for(const [name,command] of gear){
  const c=cues[name],wav=fs.readFileSync(new URL(c.file,dir));
  assert.equal(c.game,'Ocarina of Time (N64)');assert.equal(c.command,command);
  assert.equal(createHash('sha256').update(wav).digest('hex'),c.wavSha256);
  assert.equal(wav.subarray(0,4).toString(),'RIFF');assert.equal(wav.subarray(8,12).toString(),'WAVE');
  assert.ok(c.seconds>.2&&c.seconds<.65);
 }
 const {ctx,sources}=harness(),effects=makeFx(ctx,cues,async file=>{
  const d=fs.readFileSync(new URL(file,dir));assert.ok(d.length>300);assert.equal(d.subarray(0,4).toString(),file.endsWith('.wav')?'RIFF':'OggS');return d;
 });
 await effects.preload();assert.equal(effects.play('sword.swish'),false);
 await ctx.resume();assert.equal(effects.play('missing.cue'),false);assert.equal(effects.play('sword.swish'),true);
 effects.setEnabled(false);assert.equal(effects.play('shield.block'),false);assert.equal(effects.play('shield.raise'),false);
 effects.setEnabled(true);assert.equal(effects.play('shield.block'),true);
 for(const [name] of gear)assert.equal(effects.play(name),true);
 assert.equal(sources.length,6);
});
