// Verified US ROM: $55, sprite $4B, upper floor, raw records $89DFA4/7.
// 3D animation and collision volumes are adaptations, not ROM choreography.
const KNIFE_ANCHORS=[[320,336],[208,352]];
const KNIFE_DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const KNIFE_FRAME=1000/60, KNIFE_BODY=.56, KNIFE_TOUCH=.62;
const knifeBound=(v,a,b)=>Math.min(b,Math.max(a,v));
function knifeLine(a,b,free){
 if(Math.abs((a.y??0)-(b.y??0))>.43)return false;
 const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.125));
 for(let i=1;i<n;i++){
  const u=i/n,q=free(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,.055);
  if(!q||Math.abs(q.y-((a.y??0)+((b.y??0)-(a.y??0))*u))>.22)return false;
 }
 return true;
}
function knifeMotion(m){
 return !m.hp?'defeat':m.stun?'hurt':m.contact?'contact':m.phase==='walk'?(m.quick?'rush':'patrol'):m.charge?'alert':'idle';
}
function knifeSweep(a,b,c,d){
 // Minimum relative distance of both moving ground circles in one tick.
 const x=a.x-c.x,z=a.z-c.z,u=(b.x-d.x)-x,v=(b.z-d.z)-z;
 const t=knifeBound(-(x*u+z*v)/(u*u+v*v||1),0,1);
 return {d:Math.hypot(x+u*t,z+v*t),t};
}
function makeKnifeEncounter(s,projectZ,free,random=Math.random){
 const mobs=KNIFE_ANCHORS.map(([u,v],index)=>{
  const x=s.ox+(u+8)/16,z=projectZ(s.oz,s.oz+(v+5.5)/16),q=free(x,z,.24);
  if(!q)return null; // Use the native hitbox center or skip; never relocate it.
  return {x,z,y:q.y,index,hp:4,head:index?0:2,dir:index?0:2,yaw:index?Math.PI/2:0,
   phase:'idle',frames:48+index*27,quick:false,age:0,stun:0,death:0,contact:0,vx:0,vz:0,kickX:0,kickZ:0,charge:false};
 });
 let last=null,carry=0,prev=null,verdict='ready',loss=false,clock=0,readyAt=0;
 const rand=n=>knifeBound(Math.floor(random()*n),0,n-1);
 const center=p=>({x:p.x,y:p.y,z:p.z});
 const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
 function spaceAfter(other,x,z,y,r){
  return Math.abs(other.y-y)<.44&&Math.hypot(other.x-x,other.z-z)<r;
 }
 function bodyMove(from,to){
  return mobs.some(m=>m?.hp&&spaceAfter(m,to.x,to.z,to.y,KNIFE_BODY)
    &&Math.hypot(m.x-to.x,m.z-to.z)<Math.hypot(m.x-from.x,m.z-from.z)-.0003);
 }
 function slide(m,dx,dz,p){
  const x=m.x+dx,z=m.z+dz,q=free(x,z,.24);
  if(!q||Math.abs(q.y-m.y)>.12)return 'stone';
  if(mobs.some(o=>o&&o!==m&&o.hp>0&&spaceAfter(o,x,z,q.y,.54)))return 'guard';
  // Allow retreat from overlaps (e.g. a resumed save) but do not run
  // through Link. A stopped rush may still touch his larger damage radius.
  if(!p?.drop&&p&&spaceAfter(p,x,z,q.y,KNIFE_BODY)
    &&Math.hypot(p.x-x,p.z-z)<Math.hypot(p.x-m.x,p.z-m.z))return 'link';
  m.x=x;m.z=z;m.y=q.y;return '';
 }
 function aligned(m,p){
  const dx=p.x-m.x,dz=p.z-m.z,dominant=Math.abs(dx)>Math.abs(dz)?(dx>0?0:1):(dz>0?2:3);
  return !p.drop&&dominant===m.head&&(Math.abs(dx)<1||Math.abs(dz)<1)&&knifeLine(m,p,free);
 }
 function intoIdle(m,reason){
  m.phase='idle';m.age=0;m.frames=reason==='stone'?16:reason?20:48;m.quick=false;m.charge=false;
  const first=(m.dir<2?2:0)+rand(2),other=first^1;
  const [x,z]=KNIFE_DIR[first],q=free(m.x+x*.35,m.z+z*.35,.24);
  m.head=q&&Math.abs(q.y-m.y)<.13?first:other;
 }
 function gait(m,p){
  m.age++;m.vx=0;m.vz=0;
  if(!m.hp){if(m.death>0)m.death--;return;}
  if(m.contact)m.contact--;
  if(m.stun){
   m.stun--;
   const scale=Math.min(1,m.stun*.17);
   if(!slide(m,m.kickX*scale,m.kickZ*scale,p)){m.vx=m.kickX*60*scale;m.vz=m.kickZ*60*scale;}
   else m.kickX=m.kickZ=0;
   m.kickX*=.86;m.kickZ*=.86;
   if(!m.stun){m.kickX=0;m.kickZ=0;}
   return;
  }
  if(m.phase==='idle')m.charge=m.frames<11&&aligned(m,p);
  if(--m.frames<=0){
   if(m.phase==='idle'){
    m.phase='walk';m.age=0;m.dir=m.head;m.quick=aligned(m,p);
    m.frames=m.quick?128:48+rand(64);m.charge=false;
   }else intoIdle(m,'');
  }
  const [dx,dz]=KNIFE_DIR[m.phase==='walk'?m.dir:m.head];
  const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-m.yaw),Math.cos(yaw-m.yaw));
  m.yaw+=knifeBound(delta,-.29,.29);
  if(m.phase==='walk'){
   const step=(m.quick?18:12)/256;
   const blocked=slide(m,dx*step,dz*step,p);
   if(blocked)intoIdle(m,blocked);else{m.vx=dx*step*60;m.vz=dz*step*60;}
  }
 }
 function tick(now,p,damage,cue){
  if(!Number.isFinite(now))return;
  const current={...center(p),drop:p.drop};
  if(last===null){last=now;prev=current;return;}
  carry+=Math.max(0,Math.min(67,now-last));last=now;
  const steps=Math.floor((carry+1e-8)/KNIFE_FRAME);carry-=steps*KNIFE_FRAME;
  if(steps<1)return;
  const start=prev&&!p.drop&&Math.hypot(prev.x-p.x,prev.z-p.z)<1.1?prev:current;
  prev=current;
  for(let k=0;k<steps;k++){
   clock++;
   const from=lerp(start,current,k/steps),to={...lerp(start,current,(k+1)/steps),drop:p.drop};
   const touched=[];
   for(const m of mobs){
    if(!m||loss)continue;
    const old=center(m);gait(m,to);
    if(clock<readyAt||p.drop||!m.hp||m.stun||Math.abs(to.y-m.y)>=.43)continue;
    const hit=knifeSweep(old,m,from,to);
    if(hit.d<KNIFE_TOUCH&&knifeLine(lerp(old,m,hit.t),lerp(from,to,hit.t),free))touched.push([m,hit.d]);
   }
   if(!loss&&touched.length){
    // Same fixed tick: only the earliest/closest guard can deal damage.
    touched.sort((a,b)=>a[1]-b[1]||a[0].index-b[0].index);
    const m=touched[0][0],hp=damage(4,m);
    if(hp===null||hp===undefined)continue;
    readyAt=clock+58;verdict='hurt';m.contact=12;cue('player.hurt');
    if(hp===0)loss=true;
   }
  }
 }
 function strike(p,yaw,profile,arc,cue){
  if(loss||p.drop||!profile)return 0;
  let hits=0;
  for(const m of mobs){
   if(!m?.hp||m.stun||!arc(p,yaw,m,profile)||!knifeLine(p,m,free))continue;
   m.hp=Math.max(0,m.hp-(profile.key==='spinCut'?4:2));hits++;
   m.contact=0;m.charge=false;m.vx=m.vz=0;
   cue('enemy.knife.hit');
   if(!m.hp){m.death=31;m.age=0;cue('enemy.knife.death');}
   else{
    m.stun=15;
    const d=Math.hypot(m.x-p.x,m.z-p.z)||1;
    m.kickX=(m.x-p.x)*.050/d;m.kickZ=(m.z-p.z)*.050/d;
    intoIdle(m,'hit');m.frames=22;
   }
  }
  verdict=hits?'hit':'miss';return hits;
 }
 return {mobs,tick,strike,bodyMove,get verdict(){return verdict;},get loss(){return loss;},
  get clear(){return mobs.some(Boolean)&&mobs.every(m=>!m?.hp);},
  get safeFrames(){return Math.max(0,readyAt-clock);},
  pause(){last=null;carry=0;prev=null;}};
}

// First tap locks immediately. While locked, wait one double-tap window
// before unlocking so a double-tap can cycle without flickering the camera.
function makeKnifeTargeting(windowMs=320){
 let target=null,tapped=-Infinity,release=-Infinity;
 return {
  get target(){return target;},
  clear(){target=null;tapped=release=-Infinity;},
  tap(now,targets){
   if(!targets.length){this.clear();return false;}
   if(now-tapped<=windowMs&&target){
    const i=targets.indexOf(target);target=targets[(i+1+targets.length)%targets.length];
    tapped=release=-Infinity;
   }else if(target){tapped=now;release=now+windowMs;}
   else{target=targets[0];tapped=now;release=-Infinity;}
   return true;
  },
  tick(now,targets){
   if(target&&(!targets.includes(target)||now>=release&&release!==-Infinity))this.clear();
   return target;
  }
 };
}
