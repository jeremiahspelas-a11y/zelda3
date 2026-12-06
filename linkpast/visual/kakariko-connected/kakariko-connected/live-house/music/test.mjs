import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('score.js',import.meta.url),'utf8');
const {create,kZone,atLake}=vm.runInNewContext(code+'\n({create:createKakarikoScore,kZone:kakarikoMusicZone,atLake:kakarikoAtLake});');
class Param{
 value=0; events=[];
 setValueAtTime(v,t){this.events.push(['value',v,t]);}
 setTargetAtTime(v,t,tau){this.events.push(['target',v,t,tau]);}
 linearRampToValueAtTime(v,t){this.events.push(['linear',v,t]);}
 exponentialRampToValueAtTime(v,t){this.events.push(['exponential',v,t]);}
 cancelScheduledValues(t){this.events.push(['cancel',t]);}
 cancelAndHoldAtTime(t){this.events.push(['hold',t]);}
}
function harness(){
 const voices=[],timers=new Map(),nodes=[];
 const mixNode=()=>{const n={gain:new Param(),connect(){},disconnect(){}};nodes.push(n);return n;};
 const ctx={state:'suspended',currentTime:0,destination:{},createGain:mixNode,
  createBiquadFilter:()=>({...mixNode(),frequency:new Param()}),
  createOscillator:()=>({frequency:new Param(),connect(){},disconnect(){},start(t){this.when=t;voices.push(this);},stop(t){this.end=t;}}),
  async resume(){this.state='running';}};
 let id=0;
 const score=create(ctx,{setInterval(f){timers.set(++id,f);return id;},clearInterval(k){timers.delete(k);}});
 return {ctx,score,timers,voices,nodes};
}
test('silent until unlock; composed layers stay on the same beat grid across regions',async()=>{
 const {score,ctx,voices,timers,nodes}=harness();
 assert.equal(score.snapshot().playing,false);
 assert.equal(voices.length,0);
 assert.equal(await score.play(),true);
 const {beat,epoch}=score.snapshot(),count=voices.length;
 assert.ok(count>0);assert.equal(timers.size,1);
 ctx.currentTime=.4;
 score.setZone('lake');
 assert.equal(score.snapshot().epoch,epoch);
 assert.ok(nodes.some(n=>n.gain.events.some(e=>e[0]==='target'&&e[1]===.96&&e[3]===.43)));
 score.pump();
 assert.ok(voices.length>count);
 assert.ok(voices.every(v=>Math.abs(Math.round((v.when-epoch)/(beat/2))-(v.when-epoch)/(beat/2))<1e-7));
 assert.ok(voices.every(v=>v.end>v.when));
 ctx.currentTime=.7;score.setZone('interior');
 assert.equal(score.snapshot().epoch,epoch);
 assert.ok(nodes.some(n=>n.gain.events.some(e=>e[0]==='target'&&e[1]===.94&&e[3]===.43)));
});
test('mute stops scheduling, resume preserves phase and does not replay missed notes',async()=>{
 const {score,ctx,voices,timers}=harness();
 await score.play();const epoch=score.snapshot().epoch,count=voices.length;
 score.mute();assert.equal(timers.size,0);
 ctx.currentTime=19;score.pump();assert.equal(voices.length,count);
 await score.play();
 assert.equal(score.snapshot().epoch,epoch);
 assert.ok(voices.length-count<12);
 assert.ok(voices.slice(count).every(v=>v.when>=19));
 score.dispose();assert.equal(timers.size,0);
});
test('region classification honors interior, original lake rim, and fields',()=>{
 const rows=[[0,31,2,38,2],[10,30,2,39,2]];
 assert.ok(atLake(35,5,rows));assert.ok(atLake(25.9,10,rows));assert.ok(!atLake(36,15,rows));
 assert.equal(kZone(34,false,true),'lake');assert.equal(kZone(34,false,false),'fields');
 assert.equal(kZone(26,false,false),'woods');assert.equal(kZone(18,false,false),'lake');
 assert.equal(kZone(24,false,false),'village');assert.equal(kZone(24,true,true),'interior');
});
