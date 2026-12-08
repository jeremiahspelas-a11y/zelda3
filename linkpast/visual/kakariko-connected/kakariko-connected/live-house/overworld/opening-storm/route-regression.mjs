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
const t=g.makeStormOpening(ref,g.layout);
let clock=0, seen=new Set;
t.advance(clock);
for(let i=0;i<90&&t.active;i++){
 clock+=600;
 const f=t.frame(clock); seen.add(f.stage);
 if(f.label)t.advance(clock);
}
assert(!t.active,'opening must relinquish control');
assert(seen.has('zelda')&&seen.has('uncle')&&seen.has('getup'));
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
function path(from,limit,step,end,move){
 const g0=[0,0,from,null],q=[g0], seen=new Set(['0,0']);
 for(let i=0;i<q.length;i++){
  const [j,k,p]=q[i];
  if(end(p)){const out=[];for(let v=q[i];v;v=v[3])out.push(v[2]);return out.reverse();}
  for(const [a,b] of dirs){
   const x=from.x+(j+a)*step,z=from.z+(k+b)*step,key=[j+a,k+b].join(',');
   if(seen.has(key)||x<limit[0]||z<limit[1]||x>limit[2]||z>limit[3])continue;
   const n=move(p,x-p.x,z-p.z);
   if(!n||n.reason||n.drop||Math.hypot(n.x-x,n.z-z)>1e-5)continue;
   seen.add(key);q.push([j+a,k+b,n,q[i]]);
  }
 }
 return null;
}
const {home,world,cellar,socket,uncle}=g;
const local=(p,dx,dz)=>g.shell.move(p,dx,dz,world.step);
const roomLimits=[home.x0-1,home.back-.1,home.x1+1,home.front+1.1];
const outside=p=>p.z>=home.front+.78&&Math.abs(p.x-home.x)<.15;
assert(!path(g.layout.floor,roomLimits,.12,outside,local),'closed door must prevent leaving');
g.homeDoor.toggle(1000);g.moveTime(1520);
const out=path(g.layout.floor,roomLimits,.12,outside,local);
assert(out,'actual bed dismount to outside through opened modular door');
const target=p=>Math.hypot(p.x-g.hole.x,p.z-(g.hole.z+1.25))<.30;
const coast=path(out.at(-1),[86,-24,133,64],.5,target,(p,dx,dz)=>{
 if(g.block(p,dx,dz)||!world.canStand(p.x+dx,p.z+dz,.17))return null;
 return local(p,dx,dz);
});
assert(coast,'walkable route from actual door to signed bush through original guard posts');
assert(world.clearProp(g.bush));
const toHole=path(coast.at(-1),[119,-23,122,-19],.05,p=>{
 const l=socket.local(p);return socket.inside(l.x,l.z,.103);
},local);
assert(toHole,'uncovered opening reachable');
const lip=socket.local(toHole.at(-1)),landing=g.free(cellar,lip.x,lip.z,.103);
assert(landing);
let flight=g.liveShaftFall(lip,landing.y,{x:lip.x,y:lip.y+1.4,z:lip.z},-.35,0), tick;
const seconds=flight.duration;
while(flight){tick=g.liveShaftTick(flight,1/60);flight=tick.flight;}
assert(tick.done&&tick.point.x===lip.x&&tick.point.z===lip.z&&tick.point.y===landing.y);
let got=null;
const cellarRoute=path(tick.point,[-14,-10,14,13],.07,p=>{
 const heading=Math.atan2(uncle.x-p.x,uncle.z-p.z);
 if(g.handoffReach(p,uncle,heading)){got={point:p,heading};return true;}
 return false;
},(p,dx,dz)=>g.free(cellar,p.x+dx,p.z+dz));
assert(cellarRoute, 'actual landing must connect to a point where the uncle can be faced and spoken to');
let save={fighterKit:false},writes=0;
const gear=g.openingEquipment(()=>({data:save}),d=>{save=d;writes++;});
assert(!gear.has());
const msg=g.romTextPlayback(ref.messages['0e'],ref.text_wait_frames_by_argument);
let done=false;
for(let page=0;page<16&&!done;page++){
 const f=msg.read((page+1)*9000);
 done=f.done;if(f.waiting)msg.proceed();
}
assert(done&&!gear.has());assert(gear.accept().ok&&gear.has());
assert(gear.accept().duplicate);assert.equal(writes,1);
console.log({bed:g.layout.floor,houseDoor:out.at(-1),outdoorHalfSteps:coast.length-1,
 bush:{x:g.hole.x,z:g.hole.z},dropSeconds:+seconds.toFixed(2),landing:tick.point,
 uncle,reach:got.point,cellarSteps:cellarRoute.length-1,grantedOnce:writes});
