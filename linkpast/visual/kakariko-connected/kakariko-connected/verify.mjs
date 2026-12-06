import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const root='kakariko-reference/private-site/dist/connected-village/', html=fs.readFileSync(root+'index.html','utf8');
const terrain=JSON.parse(fs.readFileSync('kakariko-reference/verify-data.json','utf8'));
const ledge=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]);const overlay=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
class El{children=[];classList={remove(){},add(){}};append(...args){this.children.push(...args)};insertBefore(){};replaceChildren(){this.children=[]};setAttribute(){};showModal(){this.open=true};close(){this.open=false}}
const els=new Map(); const $=id=>{if(!els.has(id))els.set(id,new El());return els.get(id)};
const c=vm.createContext({sourceLedges:ledge,parts:terrain.parts.map(p=>[p[0],p[1],overlay.test(p[0])?[]:p[2],p[3]]),console,performance:{now:()=>1500},document:{createElement:()=>new El(),body:new El(),getElementById:$},window:{addEventListener(){}},$});
const src=html.slice(html.indexOf('const CONNECTED_WORLD='),html.indexOf('function markerVertices'));
const setup=[
 'const walkWorld=buildWalkWorld(parts,new Set());',
 "let walker={x:3,y:0,z:-3}, cameraMode='map', yaw=0, pitch=0, linkYaw=0, linkMoving=false,linkMotionTime=0,dirty;",
 'function setCameraMode(m){cameraMode=m;} function clearCameraInput(){} function updateGroundCamera(){}',
 'const btnThird=new (document.body.constructor)();'
].join('\n');
const checks=[
 'let smoke={rooms:0,trails:0,holes:0};',
 'for(const p of CONNECTED_WORLD.portals.filter(p=>p.id!==126)){',
 " if(!conn.doorOutside(p)||!conn.enter(p))throw Error('unplaced '+p.name);",
 " const s=conn.getScene('room',p.room,p);",
 " if(conn.geometry(s).length<100||conn.geometry(s)[6]!==29)throw Error('geometry floor material');",
 " if(!conn.exitsFor(s).length)throw Error('no escape '+p.name);",
 ' if(p.hole)smoke.holes++;smoke.rooms++;',
 " if(!conn.leave(conn.exitsFor(s)[0]))throw Error('cannot return '+p.name);}",
 "for(const r of conn.available){if(!conn.cross(r,r.a)||!conn.cross(r,r.b))throw Error('cant pass trail '+r.id);smoke.trails++;}",
 'window.smoke=smoke;'
].join('\n');
vm.runInContext(html.slice(html.indexOf('function buildWalkWorld('),html.indexOf('const walkWorld='))+setup+src.replace('return {render,active:', 'return {enter,leave,routeLoc,available,getScene,exitsFor,doorOutside,doorInside,set,cross,geometry:geom,render,active:')+checks,c);
const stats=c.window.smoke;const debug=c.window.connectedVillage();
assert.equal(stats.rooms,21);assert.equal(stats.holes,1);assert.equal(stats.trails,7);
const data=JSON.parse(html.match(/const CONNECTED_WORLD=(.*?);\n/)[1]);for(const group of [data.areas,data.rooms])for(const x of Object.values(group)){if(x.id===26)continue;const png=fs.readFileSync(root+'world/'+x.image);assert(png.length>3000);assert.equal(png.readUInt32BE(16),512);}
console.log({stats,links:debug.anchors,routes:debug.routes});
