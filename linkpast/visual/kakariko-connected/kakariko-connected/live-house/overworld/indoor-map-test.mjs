import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const here=path.dirname(fileURLToPath(import.meta.url));
const game=process.argv[2]??'site-recovery/.sites-checkout/dist/connected-village/index.html';
const roomDir=path.join(path.dirname(game),'world');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'indoor-map-proof-'));
try{
 const output=path.join(temp,'game.html');
 execFileSync('python',[path.join(here,'indoor_map_patch.py'),game,'--out',output]);
 const html=fs.readFileSync(output,'utf8');
 execFileSync('python',[path.join(here,'indoor_map_patch.py'),output]);
 assert.equal(html,fs.readFileSync(output,'utf8'),'patch is idempotent');
 let index=0;
 for(const [,script] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script\s*>/g)){
  if(script.trimStart().startsWith('{'))continue;
  const f=path.join(temp,'script-'+index+++'.mjs');
  fs.writeFileSync(f,script);execFileSync(process.execPath,['--check',f]);
 }
 // Use the actual built game room functions and actual decision points.
 const slice=(first,next)=>html.slice(html.indexOf(first),html.indexOf(next,html.indexOf(first)));
 const core=slice('function indoorMapRoom','const conn=(()=>{');
 const wing=slice('const CASTLE_WING_PLAN=', 'function castleSharedDoorAt');
 const sourceZ=html.match(/ const sourceZ=\(oz,z\)=>z\+\(\(z-oz\)>=SEAM\*CELL\?SKIP\*CELL:0\);/)[0];
 const ui=slice(" const indoorMap=document.createElement", ' /* The world atlas is a live reference');
 const opener=slice(' function openFullAtlas(', ' // UI mounted beside');
 const legacy=slice(' function openAtlas()', ' const globalMap=document');
 const calls={modal:0,clear:0,outside:0,mini:0,images:[],paints:[],turn:[]};
 let scenario={scene:{type:'room',id:97,ox:-16,oz:-16,grid:new Uint8Array(4096)},walker:{x:0,z:.5}};
 const make=(tag)=>{
  const ctx={canvas:{width:512,height:512},drawImage(...a){calls.paints.push(a);},rotate(v){calls.turn.push(v);}};
  for(const name of ['clearRect','fillRect','save','restore','translate','scale','beginPath','clip','rect','moveTo','lineTo','closePath','fill','stroke'])ctx[name]=()=>{};
  return {dataset:{},style:{},append(){},setAttribute(){},addEventListener(){},getContext(){return ctx;},showModal(){this.open=true;calls.modal++;},close(){this.open=false;}};
 };
 class Image {
  set src(file){
   calls.images.push(file);
   const src=path.join(roomDir,path.basename(file));
   if(!fs.existsSync(src))return queueMicrotask(()=>this.onerror());
   const b=fs.readFileSync(src);
   this.naturalWidth=b.readUInt32BE(16);this.naturalHeight=b.readUInt32BE(20);queueMicrotask(()=>this.onload());
  }
 }
 const fake={scenario,calls,Image,document:{createElement:make,body:make('body')}};
 const setup=`
 const dataRoot='./world/',directHouse=false,globalMap=document.createElement('dialog'),mapUI={},spriteAtlas=document.createElement('dialog');
 const SWEEPER_FIT={shells:[]},nativeHouse={inside:()=>0}, LINK_HOME_USABLE_FLOOR=[294,344,474,472];
 const shellInside=()=>scenario.shell,linkHomePlan=()=>scenario.plan;
 const indoors=()=>scene?.type==='room',setFull=()=>calls.outside++,clearCameraInput=()=>calls.clear++,syncExplore=()=>calls.mini++;
 const castleCellar85=(()=>{ const SEAM=25,CELL=.5,SKIP=16;${sourceZ} return {sourceZ};})();
 let {scene,walker}=scenario,linkYaw=Math.PI,dirty=false;
 function replace(s){({scene,walker}=Object.assign(scenario,s));}
 `;
 const test=vm.runInNewContext(setup+wing+core+ui+opener+legacy+
  '\n({openAtlas,openFullAtlas,replace,roomWorld,roomCanvas,activeIndoorMap,globalMap,indoorMap,indoorMapHeading,roomClose})',fake);
 const loaded=()=>new Promise(resolve=>setImmediate(resolve));
 assert(test.openFullAtlas(),'opening ordinary map routes to current castle room');await loaded();
 assert.equal(test.roomCanvas.dataset.room,'room-97');assert.equal(test.roomCanvas.dataset.source,'sprite');
 assert.equal(test.roomCanvas.dataset.player,'256.00,264.00');
 assert.deepEqual(calls.images,['./world/r97.png']);
 test.replace({walker:{x:-15,z:.5}});
 test.openAtlas();await loaded();
 assert.equal(test.roomCanvas.dataset.room,'room-96');
 assert.equal(test.roomCanvas.dataset.player,'384.00,264.00','subtract west-wing dx from player world X');
 test.replace({walker:{x:15,z:.5}});
 test.openAtlas();await loaded();
 assert.equal(test.roomCanvas.dataset.room,'room-98');
 assert.equal(test.roomCanvas.dataset.player,'128.00,264.00','subtract east-wing dx from player world X');
 test.replace({scene:{type:'room',id:85,ox:-16,oz:-16,grid:new Uint8Array(4096)},walker:{x:0,z:2}});
 test.openFullAtlas();await loaded();
 assert.equal(test.roomCanvas.dataset.player,'256.00,288.00');
 assert.equal(test.roomCanvas.dataset.nativePlayer,'256.00,416.00');
 assert(calls.paints.some(a=>a.slice(1).join(',')==='0,328,512,184,0,200,512,184'),'a compact cellar marker uses the same source warp as the drawn second stripe');
 test.replace({scene:null,walker:{x:2,z:4},shell:{model:{id:'link-home'}},plan:{L:0,N:0,unitX:2/90,unitZ:4/128}});
 test.openAtlas();await loaded();
 assert.equal(test.roomCanvas.dataset.player,'384.00,472.00');
 assert.equal(test.activeIndoorMap().crop.join(','),'256,256,512,512');
 assert.equal(test.roomCanvas.dataset.source,'sprite');
 test.roomWorld.onclick();
 assert.equal(calls.outside,1);assert(test.globalMap.open);assert(!test.indoorMap.open);
 test.globalMap.close();test.replace({scene:null,shell:null});
 test.openFullAtlas();assert.equal(calls.outside,2,'outdoors opens original atlas directly');
 test.globalMap.close();
 const missing={type:'room',id:999,ox:-16,oz:-16,grid:new Uint8Array(4096)};
 test.replace({scene:missing,walker:{x:1,z:2}});
 test.openFullAtlas();await loaded();
 assert.equal(test.roomCanvas.dataset.source,'collision outline');assert.equal(test.roomCanvas.dataset.player,'272.00,288.00');
 test.roomClose.onclick();assert(!test.indoorMap.open);assert.equal(scenario.walker.x,1);
 assert.equal(test.indoorMapHeading(Math.PI/2),Math.PI/2);
 assert.match(html,/#active-room-map\[open\]\{display:flex;flex-direction:column\}/);
 assert.match(html,/if\(!mini.hidden&&miniCtx&&roomRef\)[\s\S]*paintIndoorMap\(miniCtx/);
 console.log('Game module syntax, idempotence, real room entry bindings, native sprites, mirrored wing offsets, cellar compact/source marker, house fit, missing-image fallback and atlas back button pass.');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
