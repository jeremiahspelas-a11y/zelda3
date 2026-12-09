import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import './handoff.js';

const {shape,wipe,center,duration}=globalThis.ZeldaFileHandoff;
for(const [w,h] of [[393,851],[851,393],[1920,1080],[256,224]]){
 const at={x:.28,y:.39};
 const start=shape(w,h,at,0),end=shape(w,h,at,1),middle=shape(w,h,at,.5);
 assert.equal(start.rx,0);
 assert.equal(end.ry*.5,middle.ry);
 for(const x of [0,w])for(const y of [0,h])
  assert.ok(((x-end.x)/end.rx)**2+((y-end.y)/end.ry)**2<1,'Corner must be revealed');
}
const basis={right:[1,0,0],up:[0,1,0],back:[0,0,1]};
const eye={x:0,y:0,z:0};
assert.deepEqual(center({x:0,y:0,z:-1},eye,basis,1,2),{x:.5,y:.5});
assert.deepEqual(center({x:.4,y:.2,z:-1},eye,basis,1,2),{x:.6,y:.4});
assert.deepEqual(center({x:0,y:0,z:1},eye,basis,1,2),{x:.5,y:.5});
assert.equal(duration,583);
function mock(reduce){
 const make=tag=>({tag,children:[],attrs:{},style:{},setAttribute(k,v){this.attrs[k]=v;},
  appendChild(x){this.children.push(x);},
  remove(){this.removed=true;}});
 const body=make('body'),r=[];
 const env={innerWidth:393,innerHeight:851,performance:{now:()=>100},
  matchMedia:()=>({matches:reduce}),
  document:{body,documentElement:{dataset:{}},createElementNS:(_,tag)=>make(tag)},
  requestAnimationFrame:fn=>r.push(fn)};
 return {env,body,r};
}
for(const reduce of [false,true]){
 const {env,body,r}=mock(reduce),html=env.document.documentElement;
 assert.equal(wipe({x:.48,y:.5},env),true);
 assert.equal(wipe({x:.48,y:.5},env),false,'Only one reveal for the same loaded room');
 assert.equal(html.dataset.romIris,'revealing');
 r.shift()(180);
 const svg=body.children[0],ellipse=svg.children[0].children[1];
 assert.ok(reduce?Number(svg.style.opacity)<1:ellipse.attrs.rx>0);
 r.shift()(720);
 assert.equal(html.dataset.romIris,'complete');
 assert.equal(svg.removed,true);
}
const media=fs.readFileSync('dist/title-art/files/menu-audio.js','utf8');
const tasks=[];
const cx={
 state:'running',currentTime:0,destination:{},async decodeAudioData(){return {duration:24};},
 createGain(){return {connect(){},gain:{value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(){}}};},
 createBufferSource(){return {connect(){},start(){},stop(){}};}
};
const box={performance:{now:()=>0},setTimeout:(cb,at)=>{tasks.push({cb,at});return tasks.length;},clearTimeout(){}};
vm.runInNewContext(media,box);
const bank=box.ZeldaMenuAudio.create(cx,async x=>x);
await bank.warm();let times=0;
bank.leave(()=>{times++});bank.leave(()=>{times++});
assert.equal(tasks.length,1);
assert.ok(tasks[0].at>464,'Native confirmation must finish before page destruction');
tasks[0].cb();assert.equal(times,1);
bank.returnToMenu();assert.equal(bank.state().leaving,false);
const game=fs.readFileSync('dist/connected-village/index.html','utf8');
assert.ok(game.includes('handoff.js?v=bed-iris1'));
assert.match(game,/iris\?\.wipe\(iris.center\(point,eye,b,f,cv.clientWidth\/Math.max\(1,cv.clientHeight\)\)\)/);
assert.match(game,/openingRevealed=true;\n  stormStart=introRainAt/);
assert.match(game,/window\.romWorldFinish\?\.\(true\);stormCue\('start'\)/);
assert.match(game,/bedroom-slow-start \.14s 1\.25s/);
console.log('One 583 ms portrait/landscape iris, safe reduced motion, full confirmation, title audio handoff, existing scene gate.');
