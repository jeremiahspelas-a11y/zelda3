// Verified US ROM: $55, sprite $4B, upper floor, raw records $89DFA4/7.
// 3D animation and collision volumes are adaptations, not ROM choreography.
const KNIFE_ANCHORS=[[320,336],[208,352]];
const KNIFE_DIR=[[1,0],[-1,0],[0,1],[0,-1]];
function knifeLine(a,b,free){
 const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.18);
 for(let i=1;i<n;i++){const u=i/n;if(!free(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,.06))return false;}
 return true;
}
function makeKnifeEncounter(s,projectZ,free,random=Math.random){
 const mobs=KNIFE_ANCHORS.map(([u,v],index)=>{
  // Source origin unchanged. Native Flags4 = $12: hitbox x+2 / y−3, 12×17 px.
  // Seat the 3D rig under the center of that actual box, not at its upper tile edge.
  const x=s.ox+(u+8)/16,z=projectZ(s.oz,s.oz+(v+5.5)/16),q=free(x,z,.24);
  if(!q)return null; // Never relocate a blocked ROM spawn.
  return {x,z,y:q.y,index,hp:4,head:index?0:2,dir:index?0:2,yaw:index?Math.PI/2:0,
   phase:'idle',frames:48+index*27,quick:false,age:0,stun:0,death:0};
 });
 let until=0,last=0,carry=0,verdict='ready',loss=false;
 const rand=n=>Math.min(n-1,Math.floor(random()*n));
 const bump=4,invulnerable=58*1000/60;
 function slide(m,dx,dz){
  const x=m.x+dx,z=m.z+dz,q=free(x,z,.24);
  if(!q||mobs.some(o=>o&&o!==m&&o.hp>0&&Math.hypot(o.x-x,o.z-z)<.44))return false;
  m.x=x;m.z=z;m.y=q.y;return true;
 }
 function tick(now,p,damage,cue){
  carry+=last?Math.max(0,Math.min(67,now-last)):0;last=now;
  const elapsed=Math.floor(carry/(1000/60));carry-=elapsed*(1000/60);
  for(let k=0;k<elapsed;k++)for(const m of mobs){
   if(!m)continue;
   if(!m.hp){if(m.death>0)m.death--;continue;}
   if(loss)continue;
   if(m.stun){m.stun--;continue;}
   if(--m.frames<=0){
    if(m.phase==='idle'){
     m.phase='walk';m.age=0;m.dir=m.head;m.yaw=Math.atan2(...KNIFE_DIR[m.dir]);
     const dx=p.x-m.x,dz=p.z-m.z,dir=Math.abs(dx)>Math.abs(dz)?(dx>0?0:1):(dz>0?2:3);
     m.quick=!p.drop&&dir===m.dir&&(Math.abs(dx)<1||Math.abs(dz)<1)&&knifeLine(m,p,free);
     m.frames=m.quick?128:48+rand(64);
    }else{
     m.phase='idle';m.age=0;m.frames=48;m.head=(m.dir<2?2:0)+rand(2);
    }
   }
   if(m.phase==='walk'){
    const [dx,dz]=KNIFE_DIR[m.dir],n=(m.quick?18:12)/256;
    if(!slide(m,dx*n,dz*n)){
     m.phase='idle';m.age=0;m.frames=16;m.head=(m.dir<2?2:0)+rand(2);
    }
   }
   m.age++;
   if(now>=until&&!p.drop&&Math.abs(p.y-m.y)<.43&&Math.hypot(p.x-m.x,p.z-m.z)<.62&&knifeLine(m,p,free)){
    const hp=damage(bump,m);if(hp===null)continue;
    until=now+invulnerable;verdict='hurt';cue('player.hurt');
    if(hp===0)loss=true;
   }
  }
 }
 function strike(p,yaw,profile,arc,cue){
  if(loss||!profile)return;
  let hits=0;
  for(const m of mobs){
   if(!m?.hp||m.stun||!arc(p,yaw,m,profile)||!knifeLine(p,m,free))continue;
   // ROM damage subclass $4B/$01: Fighter's Sword 2; spin ($02) 4.
   m.hp=Math.max(0,m.hp-(profile.key==='spinCut'?4:2));hits++;
   cue('enemy.knife.hit');
   if(!m.hp){m.death=31;m.age=0;cue('enemy.knife.death');}
   else{
    m.stun=15;
    const d=Math.hypot(m.x-p.x,m.z-p.z)||1;
    slide(m,(m.x-p.x)*.27/d,(m.z-p.z)*.27/d);
   }
  }
  verdict=hits?'hit':'miss';return hits;
 }
 return {mobs,tick,strike,get verdict(){return verdict;},get loss(){return loss;},pause(){last=0;carry=0;}};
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
