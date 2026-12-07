import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root='kakariko-connected/live-house/';
const app=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/index.html','utf8');
const {followPreset,followEye}=vm.runInNewContext(fs.readFileSync(root+'play/follow-camera.js','utf8')+'\n({followPreset,followEye})');
const w={x:89.25,z:-12.75,y:.23};
const axis=p=>[0,-Math.sin(p),Math.cos(p)];
const tight=followPreset(false),classic=followPreset(false,true);
assert.equal(followPreset(true),classic,'rooms preserve their existing boom and focus');
const eye=style=>followEye(w,w.y,axis(style.pitch),style,0,()=>false);
const a=eye(tight),b=eye(classic);
assert(b.z-a.z>1.00&&b.z-a.z<1.15,'new eye is roughly a third closer');
assert(b.y-a.y>1.00&&b.y-a.y<1.12,'new eye is lower, not merely angled upward');
assert(tight.pitch>classic.pitch&&tight.pitch<0);
assert(Math.abs(a.x-w.x-.15)<1e-8&&b.x===w.x);
const side=followEye(w,w.y,axis(tight.pitch),tight,0,(x)=>x>w.x+.10);
assert(side.x<a.x&&side.z<a.z,'wall shoulder probe pulls toward Link, not through the wall');
// Use the actual perspective projection on a tall phone viewport. The
// top and feet should stay in-frame with useful space in front of Link.
function portrait(style,y) {
 const c=Math.cos(style.pitch),s=Math.sin(style.pitch),q=eye(style);
 const Y=w.y+y-q.y,Z=w.z-q.z;
 const screen=(Y*c+Z*s)*(.46/Math.tan(Math.PI/6))/(-(Y*-s+Z*c));
 return screen;
}
const size=style=>portrait(style,1.08675)-portrait(style,0);
assert(size(tight)>size(classic)*1.48&&size(tight)<size(classic)*1.90);
assert(portrait(tight,1.08675)<.50&&portrait(tight,0)>-.65);
const aspect=9/19.5, depth=(a.z-w.z)*Math.cos(tight.pitch);
const linkScreenX=.5+(w.x-a.x)/(2*depth*Math.tan(Math.PI/6)*aspect);
assert(linkScreenX>.34&&linkScreenX<.40,'shoulder places Link just left of center in portrait');
const inspect=(release)=>followEye(w,w.y,axis(tight.pitch),tight,release,(_x,z)=>z>w.z+1.20);
assert(inspect(0).z<w.z+1.20,'camera stops before a wall');
assert(inspect(.5).z>inspect(0).z&&inspect(.5).z<a.z,'existing cottage release remains continuous');
assert.equal(inspect(1).z,a.z);
const sampled=[];
followEye(w,w.y,axis(tight.pitch),tight,0,(_x,z)=>{sampled.push(z);return false;});
assert.equal(sampled.at(-1),a.z,'the desired eye itself is also tested');
const match=app.match(/yaw=linkYaw-Math.PI;pitch=activeFollow\(\).pitch;updateGroundCamera\(\)/);
assert(match,'Z center returns to the same closer follow framing');
assert(app.includes("pitch=s?.type==='room'?-.46:activeFollow().pitch;"));
assert(app.includes("pitch=mode==='third'?activeFollow().pitch:0"));
assert(app.includes("else if(cameraMode==='fps')eye={x:walker.x,y:visualHeight(walker)+.966,z:walker.z}"));
assert(app.includes("start==='castle-hedges'"));
assert(app.includes("start==='castle-south-gate'")&&app.includes("start==='castle-east-review'"));
const src=app.slice(app.indexOf('const WIDE_LIGHT='),app.indexOf('const conn=(()=>{',app.indexOf('const WIDE_LIGHT=')));
const bytes=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/world/light-field.bin');
const world=vm.runInNewContext(src+'\nmakeWideLight(WIDE_LIGHT,bytes);',{bytes});
assert(world.canStand(95.75,5.35,.23),'south screenshot viewpoint remains reachable');
assert([[106.3,-13.8],[106.25,-13.4],[107.8,-13.8]].some(([x,z])=>world.canStand(x,z,.23)),'east screenshot has a safe launch');
console.log({classicEyeHeight:b.y-w.y,closeEyeHeight:a.y-w.y,classicOffset:b.z-w.z,closeOffset:a.z-w.z,wallClearance:true,interiorFallback:true});
