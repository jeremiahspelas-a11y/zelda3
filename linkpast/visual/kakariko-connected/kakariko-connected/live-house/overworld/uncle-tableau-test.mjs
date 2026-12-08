import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const [site,dump]=process.argv.slice(2),html=fs.readFileSync(site+'/index.html','utf8');
const code=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
const g=vm.runInNewContext(code+`
const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");
const plan=linkHomePlan(room),layout=linkOpeningLayout(room,plan),uncle=linkHomeUncleSpot(room,plan);
const pose=sleepingLinkPose(layout,0),inhaled=sleepingLinkPose(layout,640);
({room,layout,uncle,pose,inhaled,blocked:linkHomeFloorBlocked,
 q:openingQuilt(layout,pose),q2:openingQuilt(layout,inhaled),
 cams:['wide','link','uncle'].map(v=>linkTableauCamera(layout,plan,uncle,v))})
`,{bytes:new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'))});
assert.equal(g.room.binding.room,260);
assert.equal(g.uncle.nativeX,432);assert.equal(g.uncle.nativeZ,376);
assert(!g.blocked(g.room,g.uncle.x,g.uncle.z,.23));
assert.equal(g.pose.tilt,-Math.PI/2);
assert.equal(g.pose.rise,0);
assert(g.inhaled.breath>g.pose.breath);
assert(g.q2.some((v,i)=>v>g.q[i]+.005));
assert(g.cams.every(c=>[...c.target,c.eye.x,c.eye.y,c.eye.z].every(Number.isFinite)));
assert(g.cams[0].eye.z<g.room.door);
assert(html.includes("const tableauRoute=launchPolicy.start==='home-stage'"));
assert(html.includes('if(tableau&&(!openingFrameDrawn||!uncleDrawn))return;'));
assert(html.includes('if(tableauTick(t))return true;'));
assert(html.includes("if(pose&&!conn.tableau())conn.openingReveal();else conn.houseReveal();"));
if(dump){
 fs.writeFileSync(dump+'/scene.json',JSON.stringify({...g,q:undefined,q2:undefined}));
 fs.writeFileSync(dump+'/quilt.bin',Buffer.from(g.q.buffer));
}
console.log({romRoom:g.room.binding.room,uncle:g.uncle,bed:g.pose,views:g.cams.length});
