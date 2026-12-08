import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const [site]=process.argv.slice(2),html=fs.readFileSync(site+'/index.html','utf8');
const ref=JSON.parse(fs.readFileSync(site+'/world/link-home-story-reference.json'));
const manifest=JSON.parse(fs.readFileSync(site+'/rom-audio/opening-storm.json'));
assert.equal(ref.rom_sha1,manifest.romSha1);
const code=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
const game=vm.runInNewContext(code+`
const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");
const plan=linkHomePlan(room),layout=linkOpeningLayout(room,plan),uncle=linkHomeUncleSpot(room,plan);
({room,layout,uncle,story:makeStormOpening(ref,layout),path:t=>stormUnclePath(uncle,room,t),blocked:linkHomeFloorBlocked})
`,{ref,bytes:new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'))});
const s=game.story;
assert.equal(s.frame(100).label,'');assert.equal(s.cue,0);
let t=200;
assert.equal(s.advance(t),'begin');assert(s.frame(t).pose.sleepEyes);
assert.equal(s.advance(t+1),'reveal','Continue reveals only the current text window when tapped early');
assert(s.frame(t+1).label==='Continue');
assert.equal(s.advance(t+1),'text');
function finishDialogue(stage){
 let n=0;
 for(let i=0;i<1400;i++){
  const v=s.frame(t);
  if(v.stage!==stage)return n;
  if(v.label==='Continue'){const action=s.advance(t);assert(action);if(action==='text')n++;}
  t+=50;
 }
 throw Error('Dialogue did not finish');
}
assert.equal(finishDialogue('zelda'),5); // five ROM key stops and one close.
assert.equal(s.cue,0);const wake=s.frame(t+500);assert.equal(wake.stage,'wake');
t+=1200;assert.equal(s.frame(t).stage,'uncle');assert.equal(s.cue,3);
assert.equal(finishDialogue('uncle'),1);
assert.equal(s.frame(t+200).stage,'departure');
let opened=null,threshold=null,closed=null;
for(let x=0;x<4800;x+=10){
 const p=game.path(x);
 if(p.door==='open'&&opened===null)opened=x;
 if(p.z>=game.room.door&&threshold===null)threshold=x;
 if(p.door==='close'&&closed===null)closed=x;
 if(p.z<game.room.door)assert(!game.blocked(game.room,p.x,p.z,.20),'Native turn path clears furniture');
}
assert(opened!==null&&threshold-opened>=350&&closed>threshold&&closed<4800);
t+=4800;assert.equal(s.frame(t).stage,'ready');
assert.equal(s.advance(t),'getup');
assert(s.frame(t+600).pose.rise>0);
assert.equal(s.frame(t+1000).stage,'play');assert.equal(s.active,false);
for(const [name,port,cmd] of [['rain',1,1],['indoor-rain',1,3],['thunder',2,54],['message',3,36],['glyph',3,12],['door',3,21]]){
 const a=manifest.cues[name];assert.equal(a.apuPort,port);assert.equal(a.command,cmd);
 assert(fs.statSync(site+'/rom-audio/'+a.file).size>750);
}
const storm=vm.runInNewContext(html.slice(html.indexOf('function makeRomStorm('),html.indexOf('const GAME_EFFECTS='))+'\nmakeRomStorm');
const sources=[];
const gain=()=>({value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(v){this.value=v;}});
const audio={state:'running',currentTime:0,destination:{},decodeAudioData:async(name)=>({name}),createGain:()=>({gain:gain(),connect(){},disconnect(){}}),
 createBufferSource:()=>({connect(){},disconnect(){},start(){sources.push(this)},stop(){this.stopped=true}})};
const fx=storm(audio,async name=>name);await fx.preload();
const tick=()=>new Promise(r=>setImmediate(r));
fx.update({active:true,inside:true,enabled:true});await tick();
assert.equal(sources.length,1);assert(sources[0].loop);assert.equal(sources[0].buffer.name,'opening-indoor-rain.opus');
fx.update({active:true,inside:false,enabled:true});await tick();assert.equal(sources.length,2);
assert.equal(sources[1].buffer.name,'opening-rain.opus');assert(sources[0].stopped);
fx.update({active:true,inside:false,enabled:false});assert(sources[1].stopped);
console.log({sourceText:true,wake:true,romDepartureMs:4800,opensBeforeCrossMs:threshold-opened,doorCloses:true,nativeIndoorAndOutdoorRain:true});
