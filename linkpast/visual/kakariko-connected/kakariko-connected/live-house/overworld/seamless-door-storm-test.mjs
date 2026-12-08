import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const site=process.argv[2],html=fs.readFileSync(site+'/index.html','utf8');
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const core=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
const basis=html.match(/function basis\(y,p\)\{[^\n]+\}/)[0];
const g=vm.runInNewContext(basis+'\n'+core+`
const W=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,W.height).limits.find(p=>p.model.id==='link-home');
const plan=linkHomePlan(room),layout=linkOpeningLayout(room,plan),uncle=linkHomeUncleSpot(room,plan),sleep=sleepingLinkPose(layout,0);
const vertices=linkHomeFurniture(room,true).v;
const shell=[],floor=linkHomeFloor(room).v,quilt=openingQuilt(layout,sleep);
emitSpriteBuilding(room.model,W.height,(p,n,c,k)=>{if(k!==61)for(const i of [0,1,2,0,2,3])shell.push(...p[i],...c,k,...n);},null);
({room,plan,layout,uncle,sleep,vertices,shell,floor,quilt,basis,blendOpeningFilm,sample:(stage,t,age=3000,r=false)=>{
 const path=stage==='departure'?stormUnclePath(uncle,room,t):null;
 const shot=openingShot(room,layout,uncle,stage,t,age,sleep,path,r);
 return {camera:orientOpeningShot(shot),uncle:path??uncle,stage,t};
}})
`,{bytes});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function project(p,c,aspect){
 const b=g.basis(c.yaw,c.pitch),d=sub(p,[c.eye.x,c.eye.y,c.eye.z]),depth=-dot(d,b.back);
 return [dot(d,b.right)/depth*c.lens/Math.max(1,aspect),dot(d,b.up)/depth*c.lens*Math.min(1,aspect),depth];
}
function hitsGeometry(a,p,data){
 const d=sub(p,a);
 for(let i=0;i<data.length;i+=30){
  const u=Array.from(data.slice(i,i+3)),v=Array.from(data.slice(i+10,i+13)),w=Array.from(data.slice(i+20,i+23));
  const e=sub(v,u),f=sub(w,u),h=cross(d,f),den=dot(e,h);
  if(Math.abs(den)<1e-8)continue;
  const s=sub(a,u),r=dot(s,h)/den;
  if(r<0||r>1)continue;
  const q=cross(s,e),t=dot(d,q)/den;
  if(t<0||t+r>1)continue;
  const along=dot(f,q)/den;
  if(along>.025&&along<.967)return true;
 }
 return false;
}
const frame=(p,c)=>{for(const ar of [360/800,390/844,1,16/9]){
 const [x,y,z]=project(p,c,ar);
 assert(z>.46&&Math.abs(x)<.94&&y<.94&&y>-.54,JSON.stringify({p,c,ar,res:[x,y,z]}));
}};
const L=g.sleep;
for(const age of [0,400,1200,2400,5000])for(const reduced of [false,true]){
 const {camera:c,uncle:u}=g.sample('zelda',0,age,reduced);
 assert(c.pitch<-.13&&c.pitch>-.9,'Low downward angle');
 assert(c.eye.y>g.room.y+1.25&&c.eye.y<g.room.y+1.85);
 assert(c.eye.x>g.plan.L&&c.eye.x<g.plan.R&&c.eye.z>g.plan.N&&c.eye.z<g.plan.F);
 for(const p of [[L.x,L.y+.04,L.z-.39],[u.x,u.y+1.28,u.z]]){frame(p,c);assert(!hitsGeometry([c.eye.x,c.eye.y,c.eye.z],p,g.shell),'Sightline intersects building');}
}
for(const [stage,t] of [['wake',530],['uncle',0],['uncle',1400],['uncle',5000],
 ['departure',0],['departure',510],['departure',1040],['departure',1070],['departure',1700],['departure',2600],['departure',3900],['departure',4600]]){
 const {camera:c,uncle:u}=g.sample(stage,t);
 assert(c.eye.x>g.plan.L&&c.eye.x<g.plan.R&&c.eye.z>g.plan.N&&c.eye.z<g.plan.F,'Eye stays in the room');
 const head=[u.x,u.y+1.25,u.z],eye=[c.eye.x,c.eye.y,c.eye.z];
 frame(head,c);
 assert(!hitsGeometry(eye,head,g.vertices),stage+' '+t+' furniture hides face');
 if(t<3900)assert(!hitsGeometry(eye,head,g.shell),stage+' '+t+' walls hide face');
}
const play={eye:{x:107.9,y:1.98,z:45.4},yaw:1.22,pitch:.4,lens:1/Math.tan(Math.PI/6)};
const cinematic=g.sample('getup',715).camera;
const end=g.blendOpeningFilm(cinematic,play,1);
for(const k of ['x','y','z'])assert(Math.abs(end.eye[k]-play.eye[k])<1e-12);
assert(Math.abs(Math.sin(end.yaw-play.yaw))<1e-12&&end.lens===play.lens);
assert(html.includes("if(stage==='getup'&&!reduce)")&&html.includes("filmLens=null;yaw=1.22;pitch=activeFollow().pitch"));
assert.match(html,/const cut=storyRoute&&homeOpening\?\.active\?null:linkHomeRoofCut/);
assert.match(html,/if\(otherRoom&&otherRoom.model.id!=='link-home'\)drawCottageRoom/);
assert.match(html,/rainAudibleAt\?t-rainAudibleAt>=580/);
assert.match(html,/if\(n\)\{dungeonCue\('bush.cut'\)/);
assert.match(html,/function viewCastleCeiling\(\)\{\s+if\(castleRoofMode==='cut'\)return false;\s+if\(castleRoofMode==='full'\)return true;\s+return true;/);
for(const [key,port,command] of [['bush.cut',2,21],['bush.break',2,30],['outdoor.lift',2,29],['cottage.door',3,21]]){
 const cue=JSON.parse(fs.readFileSync(site+'/rom-audio/threshold-effects.json')).cues[key];
 assert.equal(cue.apuPort,port);assert.equal(cue.command,command);
 assert.equal(fs.readFileSync(site+'/rom-audio/'+cue.file).subarray(0,4).toString(),'OggS');
}
console.log('Opening framing at four aspect ratios; uncle sightline through turn and walk; bounded cinematic handoff passed.');

if(process.argv[3]){
 const out=process.argv[3];fs.mkdirSync(out,{recursive:true});
 const shots=[g.sample('zelda',0,0),g.sample('uncle',2100),g.sample('departure',2900)];
 fs.writeFileSync(out+'/shots.json',JSON.stringify({shots,link:g.sleep}));
 for(const k of ['vertices','shell','floor','quilt'])fs.writeFileSync(out+'/'+k+'.bin',Buffer.from(Float32Array.from(g[k]).buffer));
}
