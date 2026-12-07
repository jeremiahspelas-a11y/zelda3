import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base=process.argv[2]??'kakariko-reference/private-site/dist';
const {parse}=vm.runInNewContext(fs.readFileSync(new URL('./world-launch.js',import.meta.url),'utf8')+
 '\n({parse:(s)=>JSON.stringify(romWorldLaunch(new URLSearchParams(s)))})',{URLSearchParams});
const intro={play:'light-world',start:'prologue',whole:true}, whole={play:'light-world',start:'world-atlas',whole:true};
for(const url of ['', '?play=light-world','?start=prologue','?play=light-world&start=prologue'])
 assert.deepEqual(JSON.parse(parse(url)),intro);
for(const url of ['?play=world-atlas','?start=world-atlas','?play=light-world&start=world-atlas'])
 assert.deepEqual(JSON.parse(parse(url)),whole);
const direct={play:'light-world',start:'cottage-link-home',whole:false};
assert.deepEqual(JSON.parse(parse('?play=light-world&start=cottage-link-home&view=first-person')),direct);
assert.deepEqual(JSON.parse(parse('?play=light-world&start=castle-footprints')),{play:'light-world',start:'castle-footprints',whole:false});
assert.deepEqual(JSON.parse(parse('?screen=24')),{play:'light-world',start:null,whole:false});
assert.deepEqual(JSON.parse(parse('?lab=1')),{play:null,start:null,whole:false});
assert.deepEqual(JSON.parse(parse('?trail=33-34-0')),{play:null,start:null,whole:false});
const root=fs.readFileSync(base+'/index.html','utf8');
const html=fs.readFileSync(base+'/connected-village/index.html','utf8');
assert(root.includes("new URL('./connected-village/',location.href)")&&root.includes('game.search=location.search'));
assert(html.includes("const requestedPlay = romWorldLaunch(new URLSearchParams(location.search)).play"));
assert(html.includes("if(global&&ready&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map'&&!document.documentElement.dataset.romOpening)"));
assert(html.includes('[-32,-128,256,256]:ATLAS_BOX'));
assert(html.includes("atlasOn=overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas)"));
assert(html.includes("if(start==='world-atlas'&&!query.has('screen'))throw"));
const head=html.match(/<script>(\/\/ One startup decision[\s\S]*?)<\/script>/)[1];
const document={documentElement:{dataset:{}}},window={};
vm.runInNewContext(head,{URLSearchParams,document,window,location:{search:''},setTimeout:()=>1,clearTimeout:()=>{}});
assert.equal(document.documentElement.dataset.romBoot,'loading');
assert.equal(document.documentElement.dataset.romOpening,'1');
const reveal=html.slice(html.indexOf(' function revealLinkOpening(){'),html.indexOf(' function renderOpeningQuilt('));
const scene={openingRevealed:false,openingFrameDrawn:false,homeOpening:{active:true},openingPose:null,
 shellInside:()=>null,stitchedAtlas:true,worldIsResident:()=>false,window};
vm.runInNewContext(reveal,scene);
scene.revealLinkOpening();assert.equal(document.documentElement.dataset.romBoot,'loading');
scene.openingFrameDrawn=true;scene.openingPose={};scene.revealLinkOpening();
assert.equal(document.documentElement.dataset.romBoot,'loading','A frame not inside the house cannot lift the cover');
scene.shellInside=()=>({model:{id:'link-home'}});scene.revealLinkOpening();
assert.equal(document.documentElement.dataset.romBoot,'loading','The full map remains behind the loading curtain');
scene.worldIsResident=()=>true;scene.revealLinkOpening();
assert.equal(document.documentElement.dataset.romBoot,'ready');
console.log('Default now opens inside Link’s house; map, explicit cottage and diagnostics preserve their starts.');
