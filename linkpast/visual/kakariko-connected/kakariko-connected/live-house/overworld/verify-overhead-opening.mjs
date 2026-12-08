import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [site,dump]=process.argv.slice(2),html=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const core=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
const basis=html.match(/function basis\(y,p\)\{[^\n]+\}/)[0];
const game=vm.runInNewContext(basis+'\n'+core+`
const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");
const layout=linkOpeningLayout(room,linkHomePlan(room)),uncle=linkHomeUncleSpot(room,linkHomePlan(room));
const shell=[],furniture=linkHomeFurniture(room,true).v,floor=linkHomeFloor(room).v,q=openingQuilt(layout,sleepingLinkPose(layout,0));
emitSpriteBuilding(room.model,w.height,(p,n,c,k)=>{for(const i of [0,1,2,0,2,3])shell.push(...p[i],...c,k,...n);},'opening');
({room,layout,uncle,shell,furniture,floor,q,frame:a=>overheadOpeningFrame(room,a)})
`,{bytes});
const {room,layout,uncle,shell}=game;
assert.equal(room.binding.room,260);
for(let i=0;i<shell.length;i+=10){
 assert(![3.25,60,61].includes(shell[i+6]),'The renderer must not submit roof or rafters in the first shot');
 assert(Number.isFinite(shell[i+1]));
}
assert(html.includes('if(k===61)return; // Remove the exposed rafter meshes'));
assert(html.includes("const cut=openingOverhead()?'opening':linkHomeRoofCut"));
assert(html.includes("homeOpening.advance(now);\n  updateLinkOpening(now);"));
assert(!html.includes("if(stage==='begin')label='Begin'"));
const snap=(v,f)=>f.b.right.map((_,i)=>v[i]-f.origin[i]);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
for(const aspect of [390/844,360/780,1,16/9]){
 const f=game.frame(aspect);
 assert.equal(f.perspective,false);
 assert(f.b.back[1]>.94&&f.b.up[2]<-.94);
 for(const [x,z] of [[room.x0,room.back],[room.x1,room.back],[room.x0,room.front],[room.x1,room.front],
                     [layout.x,layout.z],[uncle.x,uncle.z]]){
  const d=snap([x,room.y,z],f);
  assert(Math.abs(dot(d,f.b.right)/f.halfX)<.97);
  const y=dot(d,f.b.up)/f.halfY;
  assert(y>-.87&&y<.96,'Room stays in the viewport: '+aspect+' / '+y);
 }
}
if(dump){
 fs.mkdirSync(dump,{recursive:true});
 fs.writeFileSync(dump+'/camera.json',JSON.stringify({camera:game.frame(390/844),room,layout,uncle}));
 fs.writeFileSync(dump+'/room.bin',Buffer.from(Float32Array.from([...shell,...game.furniture,...game.floor,...game.q]).buffer));
}
console.log('Auto-start gate, 3D cutaway, no rafters, and 4 viewport ratios verified.');
