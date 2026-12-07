import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base=process.argv[2]??'kakariko-reference/private-site/dist';
const html=fs.readFileSync(base+'/connected-village/index.html','utf8');
const route=html.match(/function romWorldLaunch\(query\)\{[\s\S]+?\n\}/)[0];
const {parse}=vm.runInNewContext(route+
 '\n({parse:(s)=>JSON.stringify(romWorldLaunch(new URLSearchParams(s)))})',{URLSearchParams});
const intro={play:'light-world',start:'prologue',whole:true}, whole={play:'light-world',start:'world-atlas',whole:true};
const home={play:'light-world',start:'home-play',whole:true};
for(const url of ['', '?play=light-world','?start=home-play','?play=light-world&overlay=1'])
 assert.deepEqual(JSON.parse(parse(url)),home);
for(const url of ['?start=prologue','?play=light-world&start=prologue'])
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
assert(root.includes("new URL('./connected-village/',location.href)")&&root.includes('game.search=location.search'));
assert(html.includes("const requestedPlay = romWorldLaunch(new URLSearchParams(location.search)).play"));
assert(html.includes("if(global&&ready&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map'&&!document.documentElement.dataset.romOpening)"));
assert(html.includes('[-32,-128,256,256]:ATLAS_BOX'));
assert(html.includes("atlasOn=!directHouse&&(overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas))"));
assert(html.includes("if(directHouse)phoneButtons.append(travelToggle);"));
assert(html.includes("const localRoom=directHouse&&shellInside();"));
assert(html.includes("set(null,layout.floor,Math.PI)"));
assert(html.includes("if(start==='world-atlas'&&!query.has('screen'))throw"));
const head=html.match(/<script>(\/\/ One startup decision[\s\S]*?)<\/script>/)[1];
const document={documentElement:{dataset:{}}},window={};
vm.runInNewContext(head,{URLSearchParams,document,window,location:{search:''},setTimeout:()=>1,clearTimeout:()=>{}});
assert.equal(document.documentElement.dataset.romBoot,'loading');
assert.equal(document.documentElement.dataset.romHouse,'1');
assert.equal(document.documentElement.dataset.romOpening,undefined);
const local={directHouse:true,houseFrameDrawn:false,linkHomeStudio:null,readyAtlases:new Set(),document,window};
vm.runInNewContext(html.slice(html.indexOf(' function revealDirectHouse(){'),html.indexOf(' let openingFrameDrawn=')),local);
local.revealDirectHouse();assert.equal(document.documentElement.dataset.romBoot,'loading');
local.houseFrameDrawn=true;local.linkHomeStudio={};local.revealDirectHouse();
assert.equal(document.documentElement.dataset.romBoot,'loading');
local.readyAtlases.add('link-home-floorboards.png');local.revealDirectHouse();
assert.equal(document.documentElement.dataset.romBoot,'ready');
vm.runInNewContext(head,{URLSearchParams,document,window,location:{search:'?start=prologue'},setTimeout:()=>1,clearTimeout:()=>{}});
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
console.log('Default house frame needs no world residency and has no sprite mode; explicit diagnostic starts preserved.');
