/* ROM-inspired approach. Ocarina-style guarded spacing is this game's adaptation.
   Movement is proposed here and committed only by the caller's room/body sweep. */
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const roleSpec={
  sword:{notice:3.35,warn:13,rush:23,enter:1.72,stop:1.31,orbit:1.27,orbitSpeed:1.36,retreat:1.28,speed:3.75,settle:13,stride:.64},
  knife:{notice:2.82,warn:10,rush:21,enter:1.37,stop:.78,orbit:.80,orbitSpeed:1.72,retreat:1.93,speed:4.21875,settle:5,stride:.60},
 };
 function clear(m){
  m.feet=null;m.tacticsReady=undefined;m.tacticsParry=undefined;m.duelAdvance=false;
  m.footwork=null;
 }
 function lock(m){
  if(m.footwork)m.footwork.postAttack=true;
  m.feet=null;
 }
 function step(m,p,role,move,cue,canSee){
  const k=roleSpec[role],dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz);
  if(p.drop||Math.abs(p.y-m.y)>.43||d>k.notice+(m.footwork?.phase==='rush'?.43:0)||!canSee(m,p)){
   clear(m);return false;
  }
  const h=d>.001?Math.atan2(dx,dz):m.yaw;
  const x=Math.sin(h),z=Math.cos(h);
  let f=m.footwork;
  if(!f)f=m.footwork={phase:d>k.enter?'warn':'orbit',frame:0,side:m.index%2?-1:1,distance:0,audible:0};
  const state=(phase)=>{f.phase=phase;f.frame=0;};
  if(f.postAttack){f.postAttack=false;state(role==='knife'?'retreat':'orbit');}
  if(f.phase!=='rush')m.yaw+=clamp(Math.atan2(Math.sin(h-m.yaw),Math.cos(h-m.yaw)),-.14,.14);
  f.frame++;
  m.tacticsReady=false;m.tacticsParry=false;m.duelAdvance=false;m.feet=null;
  const place=(u,v,kind,side=0)=>{
   const a=m.x,b=m.z;
   if(!move(u,v))return false;
   const traveled=Math.hypot(m.x-a,m.z-b);
   if(traveled<.0001)return false;
   f.distance+=traveled;
   m.vx=(m.x-a)*60;m.vz=(m.z-b)*60;
   m.feet={mode:kind,side,distance:f.distance,stride:k.stride};
   // The sound tracks planted steps: a stationary guard or a blocked foot
   // never keeps playing a looping sound.
   const period=kind==='rush'?.91:k.stride*.50;
   f.audible+=traveled;
   if(f.audible>=period){f.audible-=period;cue?.(kind==='rush'?'enemy.guard.run-step':'enemy.guard.step',m);}
   return true;
  };
  if(f.phase==='warn'){
   if(f.frame===1&&role==='sword')cue?.('enemy.soldier.charge',m);
   if(d<k.stop+.03){state('orbit');return true;}
   if(f.frame>=k.warn){
    f.aim=h;state('rush');
   }
   return true;
  }
  if(f.phase==='rush'){
   const ux=Math.sin(f.aim),uz=Math.cos(f.aim),left=dx*ux+dz*uz;
   if(left<=k.stop+.012||f.frame>=k.rush){
    state('brace');return true;
   }
   const len=Math.min(k.speed/60,left-k.stop);
   if(!place(ux*len,uz*len,'rush')){state('brace');return true;}
   m.duelAdvance=true;return true;
  }
  if(f.phase==='retreat'){
   if(f.frame>16||d>1.27||!place(-x*k.retreat/60,-z*k.retreat/60,'retreat')){
    state('orbit');
   }
   return true;
  }
  if(f.phase==='brace'){
   m.tacticsReady=f.frame>=(role==='knife'?2:4);
   m.tacticsParry=role==='sword'&&f.frame>=5;
   if(f.frame>=11)state('orbit');
   return true;
  }
  if(d>k.enter+.31){
   state('warn');return true;
  }
  const radial=clamp((d-k.orbit)*2.4,-.84,1.06)/60;
  const tangent=k.orbitSpeed/60;
  function flank(sign){
   return place(x*radial+z*tangent*sign,z*radial-x*tangent*sign,'strafe',sign);
  }
  // Test the other side once at a wall, instead of taking cardinal
  // shortcuts through the corner or walking against the wall forever.
  if(!flank(f.side)){
   if(flank(-f.side))f.side=-f.side;
   else if(Math.abs(radial)>.001)place(x*radial,z*radial,radial<0?'retreat':'approach');
  }
  m.tacticsReady=f.frame>=k.settle;
  m.tacticsParry=role==='sword'&&d<1.68;
  return true;
 }
 // At normal speed, the planted leg travels back by precisely the root
 // advance. Its partner lifts and crosses smoothly. There is no center bob
 // driving the collision capsule or lifting a planted foot.
 function footTarget(distance,stride,phase,amount=1){
  const q=((distance/stride+phase)%1+1)%1,A=stride*.25;
  const t=clamp((q-.5)*2,0,1),smooth=t*t*(3-2*t);
  return {shift:(q<.5?A-q*stride:-A+2*A*smooth)*amount,lift:.105*Math.sin(Math.PI*t)**2*amount};
 }
 root.CastleGuardTactics=Object.freeze({step,clear,lock,footTarget});
})(globalThis);
