import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const html=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/index.html','utf8');
const terrain=JSON.parse(fs.readFileSync('kakariko-reference/verify-data.json','utf8'));
const ledge=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]);const overlay=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
const c=vm.createContext({sourceLedges:ledge,parts:terrain.parts.map(p=>[p[0],p[1],overlay.test(p[0])?[]:p[2],p[3]]),console,performance:{now:()=>1500}});
vm.runInContext(html.slice(html.indexOf('function buildWalkWorld('),html.indexOf('const walkWorld='))+
'const walkWorld=buildWalkWorld(parts,new Set());\n'+html.slice(html.indexOf('const SWEEPER_FIT='),html.indexOf('const conn=(()=>{'))+'\nthis.game={walkWorld,nativeHouse,SWEEPER_FIT};',c);
const {walkWorld:w,nativeHouse:h,SWEEPER_FIT:d}=c.game;
const move=(p,x,z)=>h.step(p,x-p.x,z-p.z,w.step);
const route=(start,way)=>{
 let p=start;for(const [x,z] of way){p=move(p,x,z);assert.ok(!p.reason,JSON.stringify([p,[x,z]]));assert.ok(Math.hypot(p.x-x,p.z-z)<1e-5);}return p;
};
const start=h.anchor();assert.ok(w.at(start.x,start.z),'village approach physical solid');
assert.equal(h.inside(start),0);
const main=route(start,[[h.mid,9.87],[h.mid,9.12]]);assert.equal(h.inside(main),1);
// Match consecutive runtime walk ticks to catch elevation discontinuities at both ends.
const stepHeights=[];
let walker={...start};
for(const direction of [-1,1]){
 for(let i=0;i<24;i++){
  const next=h.step(walker,0,.08*direction,w.step);
  assert.ok(!next.reason&&!next.drop,JSON.stringify(next));
  assert.ok(Math.abs(next.y-walker.y)<.13,JSON.stringify([walker,next]));
  stepHeights.push(next.y);walker=next;
 }
 assert.equal(h.inside(walker),direction<0?1:0);
}
console.log('Continuous floor elevation through both crossings:',Math.min(...stepHeights),Math.max(...stepHeights));

assert.equal(move(w.at(-8.55,11.95),-8.55,10.0).reason.includes('wall'),true);
assert.equal(move(main,-6.97,6.8).reason,'furniture');
const locked=move({x:-4.72,y:.035,z:h.join},-3.94,h.join);assert.equal(locked.reason,'wall');assert.equal(h.inside(locked),1);
assert.equal(h.nearSecret(locked),true);assert.equal(h.toggle(),true);assert.equal(h.toggle(),false);
let path=d.tests[1].points.slice(1);
const inside=route(main,path);assert.equal(h.inside(inside),2);
const back=route(inside,[...d.tests[1].points.slice(0,-1).reverse(),[h.mid,9.97],[h.mid,11.95]]);
assert.equal(h.inside(back),0);
assert.equal(h.visible('SW cottage roof'),true);
h.insideCheck(main);assert.equal(h.cameraRelease(main),1);
assert.equal(h.cameraRelease({x:h.mid,z:h.front-.00001}),1);
assert.ok(h.cameraRelease({x:h.mid,z:h.front+.00001})>.9999);
assert.equal(h.cameraRelease({x:h.mid,z:h.front+.72}),0);
assert.equal(h.cameraRelease(start),0);
assert.equal(h.wallHeight(2,h.wallSlice(0)),.28);
assert.equal(h.wallHeight(0,h.wallSlice(Math.PI)),.28);
assert.equal(h.wallHeight(1,h.wallSlice(-Math.PI/2)),.28);
assert.equal(h.wallHeight(8,h.wallSlice(Math.PI/2)),.28);
assert.match(html,/if\(!cottageCutaway\)\{drawVisible\(\)/);
assert.match(html,/if\(!conn.indoors\(\)&&!cottageCutaway&&!walker.tunnel\)drawSky\(/);
assert.doesNotMatch(html,/nativeHouse\.(?:drawView|indoorCamera)/);
assert.match(html,/const b=basis\(yaw,pitch\),f=1/);
assert.equal(h.visible('SW cottage door'),false);
h.insideCheck(back);assert.equal(h.visible('SW cottage roof'),true);
const still=w.at(3,-3),actual=h.step(still,.1,0,w.step),want=w.step(still,.1,0);assert.deepEqual(actual,want);
console.log('Passed: real exterior-to-interior step, blocked wall/furniture, locked secret, open/cross/return, same projection, camera clearance, scenery isolation, unchanged village walking.');
// Physical scale regression: check the exact on-screen animation asset, not the source render alone.
const fit=h.measure(),sp=fit.profile;
assert.equal(fit.clearHeight,2.08);assert.equal(fit.width,1.2);assert.equal(sp.height,1.08675);assert.equal(sp.scale,.7245);assert.ok(Math.abs(sp.height/.945-1.15)<1e-9);assert.ok(sp.height/fit.clearHeight<.53);
assert.ok(h.doorFits(sp));assert.ok(h.doorFits(sp,.075));assert.ok(h.doorFits(sp,.13));assert.ok(!h.doorFits(sp,.25));
assert.ok(h.doorFits({halfWidth:.27,headRadius:.14,walkHeight:1.90},.16));
assert.ok(fit.clearHeight-1.90>=.17,'adult headroom at arch center');
assert.match(html,/const FOLLOW_CLASSIC=Object.freeze\({boom:3.25,focus:1.02/);
assert.match(html,/const FOLLOW_CLOSE=Object.freeze\({boom:2\.04,focus:\.76/);
assert.match(html,/visualHeight\(walker\)\+\.966/);
assert.ok(!h.doorFits({halfWidth:.23,headRadius:.14,walkHeight:2.09}));
assert.ok(!h.doorFits({halfWidth:.61,headRadius:.14,walkHeight:1.35}));
const frameBytes=()=>Buffer.from(h.frameMesh().buffer);
const stable=frameBytes();h.insideCheck(main);assert.deepEqual(frameBytes(),stable);h.insideCheck(back);assert.deepEqual(frameBytes(),stable);
const verts=h.frameMesh(), ys=Array.from({length:verts.length/10},(_,i)=>verts[i*10+1]);
assert.ok(Math.abs(Math.min(...ys)-.035)<1e-5);
assert.ok(Math.abs(Math.max(...ys)-(.035+2.08+.085))<1e-5);
const assetDir='kakariko-reference/private-site/dist/connected-village/';
const glb=fs.readFileSync(assetDir+'young/oot-22deba2f42229ddd.glb');
const gltf=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
assert.equal(gltf.skins[0].joints.length,21);
assert.equal(gltf.animations.length,573);
for(const mode of ['wait','walk','run','landing_roll'])assert.ok(gltf.animations.some(x=>x.name===`gPlayerAnim_link_normal_${mode}_free`));
assert.doesNotMatch(html,/Link-Kakariko-Preview|link-poses\.json|loadLinkRig|drawRiggedLink|linkMatrices|wantsOcarina|link-sculpt/);
for(const name of fs.readdirSync(assetDir))assert.ok(!/^Link-.*\.(glb|blend)$|^link-poses\.json$/i.test(name));
assert.ok(/if\(cameraMode==='third'&&!interior\)\{[^{}]{0,300}if\(!ocarinaActor\)loadYoungLink/.test(html),'the sole player actor loads in the third-person render path');
console.log('Passed: only Young Link can load, with his 21 bones and 573 original clips; doorway clearance and frame geometry preserved.');
assert.deepEqual(Array.from(d.pixelRegistration.threshold),[128,492]);
const [mainGuide,annexGuide]=d.rooms.map(r=>r.guide);
assert.equal(mainGuide.axes[0].world[1],h.mid);
assert.equal(mainGuide.axes[1].world[2],h.front);
assert.equal(mainGuide.axes[0].world[2],annexGuide.axes[0].world[0]);
assert.equal(mainGuide.axes[1].world[1],annexGuide.axes[1].world[1]);
for(const r of d.rooms){
 const f=fs.readFileSync(assetDir+r.guide.texture);
 assert.equal(f.readUInt32BE(16),r.guide.axes[0].source.at(-1)-r.guide.axes[0].source[0]);
 assert.equal(f.readUInt32BE(20),r.guide.axes[1].source.at(-1)-r.guide.axes[1].source[0]);
 for(const o of r.items)assert.ok(o.rect[0]>=r.guide.rect[0]&&o.rect[1]>=r.guide.rect[1]&&o.rect[2]<=r.guide.rect[2]&&o.rect[3]<=r.guide.rect[3]);
}
const remain=h.measure();assert.equal(h.flipPixels(),true);assert.equal(h.pixels(),true);assert.equal(h.flipPixels(),false);assert.deepEqual(h.measure(),remain);
console.log('Registered both pixel maps to the same door/seam anchors as furnishing bounds; pixel switch preserves doorway geometry.');
const items=d.rooms.flatMap(r=>r.items), kinds=Object.fromEntries([...new Set(items.map(x=>x.kind))].map(k=>[k,items.filter(x=>x.kind===k).length]));
assert.equal(kinds.Barrel,24);assert.equal(kinds.Stool,2);assert.equal(kinds.Bed,1);assert.equal(kinds['Table / Rock'],1);assert.equal(kinds.Pot,1);assert.equal(kinds.Chest,1);
assert.equal(d.cuccos.length,4);
for(const i of items){const [x,y,z]=i.pivot;assert.equal(y,.035);assert.ok(i.outline.length>=8);assert.ok(i.dims.every(t=>t>0));assert.ok(i.rect[0]<x&&x<i.rect[2]&&i.rect[1]<z&&z<i.rect[3]);if(i.kind==='Stool'||i.kind==='Bed'||i.kind==='Table / Rock')assert.equal(i.feet.length,4);}
const prop=h.propMesh();assert.ok(prop.every(Number.isFinite)&&prop.length>10000);
const startState=h.outlines();h.flipOutlines();assert.notEqual(h.outlines(),startState);h.flipOutlines();assert.equal(h.outlines(),startState);
console.log('Room 264 props:',kinds,'four grounded Cuccos; example base W×D×H (meters):',d.rooms[0].items.slice(0,5).map(o=>[o.label,o.dims]));
