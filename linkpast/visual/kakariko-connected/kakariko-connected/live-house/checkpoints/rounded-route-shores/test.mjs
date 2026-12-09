import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const site=process.argv[2]??'dist/connected-village', html=readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(readFileSync(site+'/world/light-field.bin'));
const ref=JSON.parse(readFileSync(site+'/world/link-home-story-reference.json','utf8'));
function cut(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length); assert(i>=0&&j>i,a); return html.slice(i,j);}
const blocked=html.match(/blocked=(new Set\(\[1,2,3,8,11,32[^;]+?\]\)),portals=/)[1];
const script=cut('const ROM_PROP=','const APPROVED_OAK_PROFILE=')+cut('const WIDE_LIGHT=','const conn=(()=>{')+
 cut(' const tile=(s,x,z)=>',' function getScene(')+cut(' function eastBlocked(s,k){',' function find(s,x,z,')+
 cut('const castleCellar85=(()=>{',' function geom(s){')+`
 const blocked=${blocked},smithyPropHit=()=>false,dungeonPotWalkOverride=()=>false,smithyProjectedFace=()=>false,
  smithyPropMasksTile=()=>false,quarryFoot=()=>false;
 const world=makeWideLight(WIDE_LIGHT,bytes,()=>null,'radial',ROM_PROP);
 const raw=Uint8Array.from(CASTLE_ROOM_DATA.rooms[85].grid.match(/../g),v=>parseInt(v,16));
 const cellar={id:85,type:'room',ox:-16,oz:-16,grid:castleCellar85.compactGrid(raw)};
 const socket=palaceRoundedSocket(cellar,PALACE_HOLE,world.height,castleCellar85.roofHeight,castleCellar85.floorAt);
 let now=1000;
 const homeDoor=makeLinkHomeDoor(),shell=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,world.height,homeDoor,()=>now);
 const home=shell.limits.find(p=>p.model.id==='link-home'),layout=linkOpeningLayout(home,linkHomePlan(home));
 const bush=ROM_PROP.screens[28].find(r=>isPalaceBush({rec:r}));
 const posts=palacePostsAt(world.height,world.canStand);
 ({world,cellar,socket,free,homeDoor,shell,home,layout,bush,hole:PALACE_HOLE,
   moveTime(t){now=t;},makeStormOpening,handoffActorAnchor,handoffReach,openingEquipment,romTextPlayback,
   liveShaftFall,liveShaftTick,block:(p,dx,dz)=>palacePostBlock(posts,p,dx,dz),
   uncle:handoffActorAnchor(cellar,castleCellar85)})
 `;
const g=vm.runInNewContext(script,{bytes,URLSearchParams,location:{search:''}});
const {moat}=g.world;
const {width,cells}=moat.roundAudit();
const hit=g.world.canStand;
assert.equal(width,.38); assert(cells.size>8);
let arcs=0,welded=0,wide=0,nonGridded=0;
for(const [id,reco] of cells){
 const i=id%512,j=id>>9;
 assert(moat.waterAt(i,j)&&!moat.underAt(i,j));
 const wet=[],walls=[];
 moat.surface(i,j,(q,n,c,k)=>{
  for(const p of q) (k===195?wet:walls).push(p);
 });
 const occupy=new Set(wet.map(([x,y,z])=>[x,z].join(',')));
 assert(wet.every(p=>p[1]===moat.level));
 assert(walls.every(([x,y,z])=>y>moat.level));
 for(const e of moat.edges.get(id)){
  if(e.noCaps){
   arcs++;
   const [a,b]=e;
   if(Math.abs(a[0]-b[0])>.001&&Math.abs(a[1]-b[1])>.001)nonGridded++;
   assert(occupy.has(a.join(','))&&occupy.has(b.join(',')));welded++;
   const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5;
   assert(moat.bankHit(x,z,0)&&!hit(x,z,.16));
  }
  if(e.width===.38)wide++;
 }
}
assert(arcs===nonGridded&&arcs===welded&&arcs>=cells.size*5);
for(const [id,es] of moat.edges)if(moat.under.has(id))assert(es.every(e=>!e.width&&!e.noCaps));
for(const z of [14.25,16,18,20,22,23])assert(hit(96,z,.16),'primary bridge centerline stays clear at '+z);
const bottom=[...moat.edges].filter(([k,edges])=>edges.some(e=>e.width===.38));
assert(bottom.some(([k])=>k>>9>=324),'at least one widened edge by southern footway');
console.log({cornerCells:cells.size,arcs,width,welded,wideCorners:wide,widenedCells:bottom.length,trimmedCorners:[...cells.values()].reduce((n,c)=>n+c.fits.size,0),bridgeClear:true});
