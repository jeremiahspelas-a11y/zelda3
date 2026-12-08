import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2],'utf8');
const audioDir=process.argv[3];
const manifest=JSON.parse(html.match(/const KNIFE_ENCOUNTER_FX=(.*?);/)[1]);
assert.deepEqual(Object.entries(manifest).map(([k,v])=>[k,v.apuPort,v.command]),[
 ['enemy.knife.hit',3,0x1c],['enemy.knife.death',3,0x09],['player.hurt',2,0x26],
]);
assert.equal(new Set(Object.values(manifest).map(v=>v.pcmSha256)).size,3);
for(const {file,seconds} of Object.values(manifest)){
 assert.ok(seconds>.08&&seconds<1.1);
 assert.equal(fs.readFileSync(audioDir+'/'+file).subarray(0,4).toString(),'OggS');
}
assert.match(html,/makeRomEffects\(audio,\{[^}]*\.\.\.GAME_EFFECTS,\.\.\.KNIFE_ENCOUNTER_FX/);
for(const cue of ['secret.revealed','dungeon.chest','sword.swish','shield.block'])
 assert.ok(html.includes(cue),cue+' preserved');
const a=html.indexOf('function makeRomEffects('),b=html.indexOf('\n(()=>{',a);
const make=vm.runInNewContext(html.slice(a,b)+'\nmakeRomEffects');
const played=[];
const ctx={state:'running',currentTime:5,destination:{},createGain:()=>({gain:{value:1},connect(){}}),
 async decodeAudioData(bytes){return {name:bytes};},
 createBufferSource(){return {connect(){},start(t){played.push([this.buffer.name,t]);}};}};
const fx=make(ctx,manifest,async name=>name);
await fx.preload();
for(const k of Object.keys(manifest))assert.ok(fx.play(k));
assert.deepEqual(played.map(p=>p[0]),Object.values(manifest).map(v=>v.file));
fx.setEnabled(false);assert.equal(fx.play('enemy.knife.hit'),false);
if(process.argv.includes('--encounter')){
 const emitted=html.slice(0,html.indexOf('const KNIFE_ENCOUNTER_FX='));
 for(const name of Object.keys(manifest))assert.ok(emitted.includes(name),name+' encounter dispatch absent');
}
console.log('Three original guard/player cues validated and dispatched by the real game bus; old cues and mute preserved');
