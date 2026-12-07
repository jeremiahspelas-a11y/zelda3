import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const file=process.argv[2]??'kakariko-reference/private-site/dist/connected-village/index.html';
const root=process.argv[3]??'kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(file,'utf8');
const terrain=JSON.parse(html.slice(html.indexOf('const data=')+11).split(';const material=')[0]);
const built=terrain.parts;
const bushPlans=JSON.parse(html.match(/alignNativeBushes\(data.parts,(\[\[.*?\]\]),preliminary.height\)/)[1]);
const builtCliff=built.find(p=>p[0]==='east bank vertical cliff'),builtLake=built.find(p=>p[0]==='east lake');
const ledge=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]);const overlay=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
class El{style={};listeners={};addEventListener(e,f){(this.listeners[e]??=[]).push(f);}fire(e,props){for(const f of this.listeners[e]??[])f({preventDefault(){},...props});}setPointerCapture(){};children=[];classList={remove(){},add(){},toggle(){}};append(...args){this.children.push(...args)};insertBefore(){};replaceChildren(){this.children=[]};setAttribute(){};showModal(){this.open=true};close(){this.open=false}}
const els=new Map(); const $=id=>{if(!els.has(id))els.set(id,new El());return els.get(id)};
let stepClock=1500;
const saved=new Map();
const localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
const wideBytes=fs.readFileSync(root+'world/light-field.bin');
const c=vm.createContext({assert,wideBytes,gl:null,Image:class{complete=false;},fetch:async()=>({ok:true,arrayBuffer:async()=>wideBytes.buffer.slice(wideBytes.byteOffset,wideBytes.byteOffset+wideBytes.length)}),localStorage,bushPlans,builtCliff,builtLake,data:{...terrain,parts:built},URLSearchParams,location:{search:""},sourceLedges:ledge,parts:terrain.parts.map(p=>[p[0],p[1],overlay.test(p[0])?[]:p[2],p[3]]),console,setInterval:()=>0,clearInterval:()=>{},performance:{now:()=>stepClock},tick:(ms)=>{stepClock+=ms;},document:{querySelector(){return null;},addEventListener(){},dispatchEvent(){},createElement:()=>new El(),body:new El(),getElementById:$},window:{addEventListener(){}},$});
const src=html.slice(html.indexOf('const CONNECTED_WORLD='),html.indexOf('function markerVertices'));
const art=html.slice(html.indexOf('/* ALttP tree kit:'),html.indexOf(' // V32: split actual sill boxes'));
const setup=[
 'treeArtStatus=fitAtlasForest(parts,NATIVE_FOREST,buildWalkWorld(parts,new Set()).height,atlasForestDimensions);liveVillageTrees=villageTreeParts(parts);const walkWorld=buildWalkWorld(parts,new Set());alignNativeBushes(data.parts,bushPlans,walkWorld.height);',
 "let joy={x:0,z:0},walker={x:3,y:0,z:-3}, cameraMode='map', yaw=0, pitch=0, eye={x:0,y:0,z:0}, linkYaw=0, linkMoving=false,linkMotionTime=0,dirty;",
 'function cameraMotion(x,z,y,dt,s){return {dx:x*dt*s,dz:z*dt*s};} function setCameraMode(m){cameraMode=m;} function clearCameraInput(){} function updateGroundCamera(){}',
 'const btnThird=new (document.body.constructor)();'
].join('\n');

const local=(p)=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const follow=html.slice(html.indexOf('const FOLLOW_CLASSIC='),html.indexOf('function updateGroundCamera(){'));
const instrumented=src.replace("const cullMode=new URLSearchParams(location.search).get('cull');","let cullMode='';")
 .replace('return {moveFly,shellInside,wideWorld:',"return {setBenchMode:(m)=>{cullMode=m;},moveFly,shellInside,wideWorld:");
vm.runInContext(local('./world-launch.js')+'\n'+local('../collision/placement.js')+art+follow+html.slice(html.indexOf('function buildWalkWorld('),html.indexOf('const walkWorld='))+setup+instrumented+
 "\nwindow.boot=()=>conn.readyExplore('light-world');window.resident=conn.worldIsResident;",c);
vm.runInContext(html.slice(html.indexOf('const ROM_PROP='),html.indexOf('const data=')),c);
const frames=[],images=[],uploads=[],samples=[];
let bound=null,id=0,deletes=0,actorCull=false;
const gpu={
 createBuffer:()=>({id:id++}),bindBuffer:(_,b)=>{bound=b;},
 bufferData:(_,d)=>uploads.push(d.byteLength),deleteBuffer:()=>deletes++,
 drawArrays:(_,first,count)=>{if(count)samples.push({id:bound.id,first,count,actorCull});},
 createTexture:()=>({}),activeTexture(){},bindTexture(){},texImage2D(){},texParameteri(){},generateMipmap(){},
 getUniformLocation:(_,n)=>n,getParameter:()=>4096,uniform1i(){},uniform1f(){},uniform2f(){},uniform4f(){},
 enableVertexAttribArray(){},vertexAttribPointer(){},enable(){actorCull=true;},disable(){actorCull=false;},
};
c.requestAnimationFrame=f=>frames.push(f);
c.Image=class{set src(url){images.push(()=>this.onload?.());}};
c.gpu=gpu;
c.window.boot();
await new Promise(r=>setImmediate(r));
vm.runInContext(`
 window.draw=(x,y,z,pitch,yaw,mode)=>{
  cameraMode='fly';eye={x,y,z};conn.setBenchMode(mode);
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const b={right:[c,0,-s],up:[s*sp,cp,c*sp],back:[s*cp,-sp,c*cp]};
  const view=worldView([x,y,z],b,.577,1.03,true,420);
  conn.bindAtlasOverlay(gpu,0,true);
  const frame=cullingFrame(view,390,840);
  conn.renderOutdoor(gpu,0,[[0,0,3],[1,12,3],[2,24,1],[3,28,3]],()=>{},view,frame,performance.now());
  return frame;
 };
`,c);
c.window.draw(108,11,54,-.3,0,'');
assert(!c.window.resident());
const started=Date.now();
while(frames.length)frames.shift()();
while(images.length)images.shift()();
assert(c.window.resident());
const count=uploads.length;
assert.equal(count,61);
const views=[
 [108,1.5,53,-.08,0], [107,8,54,-.35,Math.PI], [96,3,-15,-.09,0],
 [84,3,-8,-.10,.29], [96,90,0,-1.56,0], [159,45,-99,-.65,-1.2],
 [-31,75,-127,-.85,-2.4], [223,90,127,-.9,.78],
 [12,2,-15,-.12,0]
];
let baselineVertices=0,optimizedVertices=0,baseDraws=0,optDraws=0,anyMicros=0,anyDepth=0,anyFaces=0;
for(const v of views){
 samples.length=0;
 const old=c.window.draw(...v,'baseline'),before=old.vertices;
 baselineVertices+=before;baseDraws+=old.drawCalls;
 samples.length=0;
 const frame=c.window.draw(...v,'');optimizedVertices+=frame.vertices;optDraws+=frame.drawCalls;
 anyMicros+=frame.microBins;anyDepth+=frame.occludedBins;anyFaces+=frame.frontFaceVertices;
 assert(frame.vertices<=before);
 assert(!actorCull,'cull-face state must be restored');
 console.log(v.slice(0,3).join(','),{before,after:frame.vertices,bins:frame.frustumBins,occluded:frame.occludedBins,micro:frame.microBins,draws:[old.drawCalls,frame.drawCalls]});
}
assert.equal(uploads.length,count,'camera moves cannot trigger uploads');
assert.equal(deletes,0);
assert(optimizedVertices<baselineVertices*.92,'test route must realize meaningful cheaper draws');
assert(anyFaces>0);
console.log({baselineVertices,optimizedVertices,baseDraws,optDraws,anyMicros,anyDepth,anyFaces,ms:Date.now()-started,totalMeshBytes:uploads.reduce((a,b)=>a+b,0)});
