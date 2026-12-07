import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base='kakariko-reference/private-site/dist/';
const {parse}=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/play/world-launch.js','utf8')+
 '\n({parse:(s)=>JSON.stringify(romWorldLaunch(new URLSearchParams(s)))})',{URLSearchParams});
const whole={play:'light-world',start:'world-atlas',whole:true};
for(const url of ['', '?play=light-world','?play=world-atlas','?start=world-atlas','?play=light-world&start=world-atlas'])
 assert.deepEqual(JSON.parse(parse(url)),whole);
assert.deepEqual(JSON.parse(parse('?play=light-world&start=castle-footprints')),{play:'light-world',start:'castle-footprints',whole:false});
assert.deepEqual(JSON.parse(parse('?lab=1')),{play:null,start:null,whole:false});
assert.deepEqual(JSON.parse(parse('?trail=33-34-0')),{play:null,start:null,whole:false});
const root=fs.readFileSync(base+'index.html','utf8');
const html=fs.readFileSync(base+'connected-village/index.html','utf8');
assert(root.includes("new URL('./connected-village/',location.href)")&&!root.includes('Kakariko'));
assert(html.includes("const requestedPlay = romWorldLaunch(new URLSearchParams(location.search)).play"));
assert(html.includes("romWorldFinish?.(true)")&&html.includes("if(global&&ready&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map')"));
assert(html.includes('[-32,-128,256,256]:ATLAS_BOX'));
assert(html.includes("atlasOn=overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas)"));
assert(html.includes("if(start==='world-atlas'&&!query.has('screen'))throw"));
console.log('Plain, old whole-world, and canonical URLs launch one ROM atlas; saved diagnostic starts remain explicit.');
