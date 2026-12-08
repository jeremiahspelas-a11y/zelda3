// $41/$42 share Guard_Main ($85C227). ROM origins, floors, subtype and
// encounter stats are records, not room-mesh guesses or outdoor post actors.
export const CASTLE_SOLDIER_SPAWNS=[
 [96,0x41,19,304,128,'upper','89E0C2'],
 [97,0x42, 1,192,224,'upper','89E0C7'],
 [98,0x41,19,192,128,'upper','89E0D2'],
 [98,0x42, 0,160,208,'lower','89E0D5'],
 [98,0x42, 0,272,224,'lower','89E0D8'],
];
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const PLANNED_DWELL=[96,192,255,64],PARRY_RECOIL=[15,15,24,15,15,19,15,15];
const PN=[16,48,0,32];
const PX=[-16,-16,-16,-16,-16,-16,-16,-16,-16,-14,-12,-10,-8,-6,-4,-2,0,2,4,6,8,10,12,14,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,14,12,10,8,6,4,2,0,-2,-4,-6,-8,-10,-12,-14,-16,-16,-16,-16,-16,-16,-16,-16];
const PZ=[0,2,4,6,8,10,12,14,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,14,12,10,8,6,4,2,0,-2,-4,-6,-8,-10,-12,-14,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-16,-14,-12,-10,-8,-6,-4,-2,0];
const GX=[[11,12,13,12],[4,5,6,5],[0,1,2,3],[7,8,9,10]];
const WX=[-3,-3,-4,-4,-4,-4,-4,-4,-11,-3,-11,-3,-16,-8,12,12,12,12,12,12,12,12,21,13,21,13,24,16];
const WZ=[11,19,11,19,10,18,14,22,8,8,8,8,6,6,-10,-2,-9,-1,-9,-1,-16,-8,8,8,8,8,6,6];
const STEP=1000/60,R=.28;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=d=>Math.atan2(...DIR[d]);
function facing(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 return Math.abs(dx)>Math.abs(dz)?(dx>=0?0:1):(dz>=0?2:3);
}
function onPitch(a,b){return Math.abs((a.y??0)-(b.y??0))<=.43;}
export function castleSoldierLine(a,b,floor){
 if(!onPitch(a,b))return false;
 const n=Math.max(1,Math.ceil(gap(a,b)/.16));
 for(let i=1;i<n;i++){
  const u=i/n,q=floor(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,.06);
  if(!q||Math.abs(q.y-(a.y+(b.y-a.y)*u))>.22)return false;
 }
 return true;
}
export function castleSoldierSpawns(scene,wings,floor){
 if(scene?.id!==97)return [];
 return CASTLE_SOLDIER_SPAWNS.map(([room,id,subtype,u,v,plane,key],i)=>{
  const wing=wings.find(w=>w.id===room);
  const x=scene.ox+(u+8+(wing?.dx??0))/16,z=scene.oz+(v+5.5)/16;
  const q=plane==='upper'&&(room===97||wing)&&floor(x,z,R);
  return {room,id,subtype,plane,source:[u,v],key,index:100+i,x,z,y:q?.y??null,ready:!!q,
   reason:q?null:plane==='lower'?'native lower floor not built':'native upper point not on this build’s floor'};
 });
}
export function castleSoldierMotion(m){
 return !m.hp?'defeat':m.parry?'parry':m.stun?'hurt':m.phase==='chase'?'rush':
  m.phase==='alert'?'alert':m.phase==='patrol'?'patrol':'idle';
}
export function castleSoldierWeapon(m){
 // First rendered weapon piece (the last iteration of Guard_AnimateWeapon)
 // supplies native fast collision. The 3px box's center is +1.5 px.
 const f=GX[m.dir][(m.anim>>3)&3]*2;
 return {x:m.x+(WX[f]-8+1.5)/16,y:m.y,z:m.z+(WZ[f]-5.5+1.5)/16};
}
export function makeCastleSoldiers(spawns,{floor,random=Math.random}){
 const mobs=spawns.filter(o=>o.ready).map(o=>{
  const dir=o.subtype?(o.subtype&7)-1^1:0;
  return {...o,variant:o.id===0x41?'blue-soldier':'green-soldier',hp:o.id===0x41?6:4,dir,yaw:heading(dir),
   anim:0,phase:'idle',timer:0,age:0,death:0,stun:0,parry:0,vx:0,vz:0,probeNext:0,probes:[],cry:false};
 });
 let last=null,carry=0,guardFrame=0,damageUntil=0;
 const rand=n=>Math.min(n-1,Math.floor(Math.max(0,random())*n));
 function change(m,phase,timer){
  m.phase=phase;m.timer=timer;m.age=0;
  if(phase!=='chase'){m.vx=m.vz=0;m.cry=false;}
  if(phase!=='patrol'&&phase!=='look')m.probes.length=0;
 }
 function slide(m,x,z,p=null){
  if(p&&!p.drop&&onPitch(m,p)){
   const ux=x-m.x,uz=z-m.z,len=ux*ux+uz*uz;
   if(len>1e-8){
    const a=m.x-p.x,b=m.z-p.z,previous=Math.hypot(a,b),after=Math.hypot(a+ux,b+uz);
    const t=Math.max(0,Math.min(1,-(a*ux+b*uz)/len));
    if(previous<.53?after<previous:Math.hypot(a+ux*t,b+uz*t)<.53)return false;
   }
  }
  const q=floor(x,z,R);
  if(!q||Math.abs(q.y-m.y)>.22||mobs.some(o=>o!==m&&o.hp&&onPitch(o,m)&&gap(o,{x,z})<.58))return false;
  m.x=x;m.z=z;m.y=q.y;return true;
 }
 function probe(m,p){
  const ix=((m.probeNext++&31) + PN[m.dir])&63;
  m.probes.push({x:m.x,z:m.z,vx:PX[ix]/256,vz:PZ[ix]/256,n:72});
 }
 function probeStep(m,p){
  if(!onPitch(m,p)||p.drop)return false;
  if((guardFrame+m.index)%4===0)probe(m,p);
  for(let i=m.probes.length-1;i>=0;i--){
   const b=m.probes[i];
   b.x+=b.vx;b.z+=b.vz;
   const q=floor(b.x,b.z,.04);
   if(--b.n<=0||!q||Math.abs(q.y-m.y)>.22){m.probes.splice(i,1);continue;}
   if(Math.abs(p.x-b.x)<.36&&Math.abs(p.z-b.z)<.36)return true;
  }
  return false;
 }
 function frame(now,p,cb){
  guardFrame++;
  for(const m of mobs){
   if(!m.hp){m.death=Math.max(0,m.death-1);continue;}
   if(m.stun>0||m.parry>0){m.stun=Math.max(0,m.stun-1);m.parry=Math.max(0,m.parry-1);continue;}
   m.age++;
   const same=onPitch(m,p)&&!p.drop;
   if(same&&(gap(m,p)<.59||gap(castleSoldierWeapon(m),p)<.34)&&castleSoldierLine(m,p,floor)&&now>=damageUntil){
    const hp=cb.damage?.(4,m);
    if(Number.isFinite(hp)){
     damageUntil=now+58*STEP;
     if(m.phase!=='chase')change(m,'alert',32);
     if(hp===0)return;
    }
   }
   if(m.phase==='idle'){
    if(m.timer--<=0){
     const subtype=m.subtype&7;
     if(subtype&&subtype<5){m.dir^=1;change(m,'patrol',PLANNED_DWELL[m.subtype>>3&3]*2);}
     else{m.dir=rand(4);change(m,'patrol',(40+rand(64))*2);}
     m.yaw=heading(m.dir);
    }
   }else if(m.phase==='patrol'||m.phase==='look'){
    if(probeStep(m,p)){change(m,'alert',16);continue;}
    if(--m.timer<=0){change(m,m.phase==='patrol'?'look':'idle',m.phase==='patrol'?160:32);continue;}
    if(m.phase==='patrol'){
     const [dx,dz]=DIR[m.dir];m.anim++;
     if(!slide(m,m.x+dx*8/256,m.z+dz*8/256,p)){m.dir^=1;m.yaw=heading(m.dir);}
    }
   }else if(m.phase==='alert'){
    if(same)m.yaw=heading(facing(m,p));
    if(--m.timer<=0)change(m,'chase',255);
   }else if(m.phase==='chase'){
    if(--m.timer<=0){change(m,'look',160);continue;}
    if(same&&(m.age===1||(guardFrame^m.index)%32===0)){
     if(!m.cry){cb.cue?.('enemy.soldier.charge');m.cry=true;}
     const d=gap(m,p)||1;
     m.vx=(p.x-m.x)/d*16/256;m.vz=(p.z-m.z)/d*16/256;
     m.dir=facing(m,p);m.yaw=heading(m.dir);
    }
    if(same){
     m.anim+=2;
     if(!slide(m,m.x+m.vx,m.z+m.vz,p)){
      const x=Math.sign(p.x-m.x)*14/256,z=Math.sign(p.z-m.z)*14/256;
      if(!slide(m,m.x+x,m.z,p))slide(m,m.x,m.z+z,p);
     }
    }
   }
  }
 }
 return {
  mobs,spawns,
  pause(){last=null;carry=0;},
  tick(now,p,cb={}){
   if(cb.active===false||!p)return this.pause();
   carry+=last===null?0:Math.min(67,Math.max(0,now-last));last=now;
   for(;carry>=STEP;carry-=STEP)frame(now,p,cb);
  },
  strike(p,yaw,profile,inArc,cb={}){
   const result={hits:0,parries:0,defeats:0};
   if(!profile)return result;
   for(const m of mobs){
    if(!m.hp||m.stun||m.parry||!onPitch(m,p)||!castleSoldierLine(p,m,floor))continue;
    // Source parry is actual weapon contact, not a front-facing shield cone.
    // A ground cut may clash with the current cardinal weapon offset, even
    // if its arc would miss the center; spins use the native damage path.
    const tip=castleSoldierWeapon(m);
    if(profile.key!=='spinCut'&&profile.key!=='jumpCut'&&!profile.radial&&
      inArc(p,yaw,tip,profile)&&castleSoldierLine(p,tip,floor)){
     m.parry=PARRY_RECOIL[rand(8)];
     change(m,'chase',128);
     result.parries++;
     cb.cue?.('enemy.soldier.parry');cb.parry?.(m,tip);
     continue;
    }
    if(!inArc(p,yaw,m,profile))continue;
    m.hp=Math.max(0,m.hp-(profile.key==='spinCut'?4:2));result.hits++;
    cb.cue?.('enemy.knife.hit');
    if(m.hp===0){m.death=31;result.defeats++;cb.cue?.('enemy.knife.death');}
    else{
     const d=gap(p,m)||1;slide(m,m.x+(m.x-p.x)*.24/d,m.z+(m.z-p.z)*.24/d);
     m.stun=15;change(m,'chase',128);
    }
   }
   return result;
  },
  bodyMove(from,to){
   // A guard is only a planar circle when both actors are on the same floor.
   const ux=to.x-from.x,uz=to.z-from.z,len=ux*ux+uz*uz;
   let fraction=1;
   if(len>1e-8&&!to.drop)for(const m of mobs){
    if(!m.hp||!onPitch(m,to))continue;
    const ax=from.x-m.x,az=from.z-m.z,t=Math.max(0,Math.min(1,-(ax*ux+az*uz)/len));
    const r=.53,b=ax*ax+az*az-r*r;
    if(b<=0){if(gap(to,m)<gap(from,m))fraction=0;continue;}
    if(Math.hypot(ax+ux*t,az+uz*t)>=r)continue;
    const a=ax*ux+az*uz;
    fraction=Math.min(fraction,Math.max(0,(-a-Math.sqrt(Math.max(0,a*a-len*b)))/len-.015));
   }
   return fraction===1?to:{...from,x:from.x+ux*fraction,z:from.z+uz*fraction,reason:'soldier'};
  },
 };
}
