import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],html=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const copy=JSON.parse(fs.readFileSync(site+'/world/link-home-prologue.json'));
const start=html.indexOf('const WIDE_LIGHT='),end=html.indexOf('const conn=(()=>{',start);
assert(start>=0&&end>start);
const g=vm.runInNewContext(html.slice(start,end)+
 'const w=makeWideLight(WIDE_LIGHT,bytes),doors=cottageDoorRegistry(makeLinkHomeDoor()),kit=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height,doors,()=>now.v),room=kit.limits.find(r=>r.model.id==="link-home");'+
 '({w,doors,kit,room,layout:linkOpeningLayout(room,linkHomePlan(room)),makeLinkOpening,openingQuilt,blocked:linkHomeFloorBlocked})',{bytes,now:{v:2000}});
assert.deepEqual(copy.map(c=>c.rom),[31,13]);
assert(copy[0].text.includes('My name is Zelda')&&copy[1].text.includes('leave the house'));
const {room,layout}=g;assert(layout,'clear bed and release point');
assert(g.kit.inside(layout.floor)?.model.id==='link-home');
assert(!g.blocked(room,layout.floor.x,layout.floor.z,.145));
assert(layout.bedY>room.y+.33&&layout.bedY<room.y+.47);
const run=g.makeLinkOpening(layout,copy);
const first=run.sample(1000);
assert.equal(first.stage,0);assert.equal(first.pose.tilt,-Math.PI/2);
assert(copy[0].pages.length>=4,'Native dialogue waits are preserved');
for(const [i,page] of copy[0].pages.entries()){
 const view=run.sample(1001+i);
 assert.equal(view.card.text,page);assert.equal(view.stage,0);assert.equal(run.cue,0);assert(run.next(1002+i));
}
const awake=run.sample(1801);
assert.equal(awake.stage,1);assert.equal(run.cue,3);
assert(run.next(1850));assert.equal(run.next(1900),false,'No skipped departure beat on double tap');
assert.equal(run.sample(6640).stage,2);assert.equal(run.sample(6650).stage,3);assert(run.next(6660));
const middle=run.sample(7050),final=run.sample(7600);
assert(middle.pose.rise>0&&middle.pose.rise<1);assert.equal(final.stage,5);
assert.equal(run.active,false);assert.equal(Math.abs(final.pose.tilt),0);
for(const k of ['x','y','z'])assert(Math.abs(final.pose[k]-layout.floor[k])<1e-8);
const a=g.openingQuilt(layout,first.pose),b=g.openingQuilt(layout,final.pose);
assert(a.every(Number.isFinite)&&b.every(Number.isFinite));
let draped=0;for(let i=0;i<a.length;i+=10){assert(a[i+8]>0.05);if(a[i+1]>b[i+1]+.05)draped++;}
assert(draped>100);
let q={...layout.floor};
for(let i=0;i<20&&q.x<room.x-.04;i++)q=g.kit.move(q,.04,0,g.w.step);
assert(!q.reason,'Dismount connects to center aisle');
const actor=fs.readFileSync(site+'/young/actor.js','utf8');
assert(actor.includes('(!storyPose||!a.gear)')&&actor.includes('data[k+2]=z+sin*Y+cos*Z'));
if(process.argv[3])fs.writeFileSync(process.argv[3],Buffer.from(a.buffer));
console.log({romMessages:copy.map(c=>c.rom),nightTrack:3,clearDismount:true,quiltTriangles:a.length/30,quiltDrapedVertices:draped,stageHandoff:final.stage,layout});
