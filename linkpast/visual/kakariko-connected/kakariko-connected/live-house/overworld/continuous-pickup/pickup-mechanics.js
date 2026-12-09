/* Pickups begin with a committed target, not the actor's last slide direction. */
(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const ease=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
 const liftPose=Object.freeze({grasp:.112,attach:.175,overhead:.82});
 function aimHeading(dx,dz,min=.24){
  return Math.hypot(dx,dz)>=min?Math.atan2(dx,dz):null;
 }
 function turnToward(yaw,heading,dt){
  const d=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));
  return yaw+clamp(d*.45,-dt*13,dt*13);
 }
 // Don't lift from a distance just because a wider look cone highlights
 // an object. A taps into an approach of at most half a unit at walking pace.
 function approach(p,o,dt,left){
  const x=o.x-p.x,z=o.z-p.z,d=Math.hypot(x,z)||1;
  const stop=o.kind==='pot'?.67:o.kind==='bush'?.72:.75;
  const n=Math.min(Math.max(0,d-stop),Math.max(0,left),Math.min(.085,2.05*dt));
  return {dx:n*x/d,dz:n*z/d,d,stop,done:d<=stop+.026||left<.02};
 }
 function latch(o,hp,height){
  return {origin:{x:o.x,y:o.y,z:o.z},socket:{...hp},height};
 }
 function follow(l,hp,progress){
  if(!l)return hp;
  if(!hp||progress<=liftPose.attach)return {...l.origin};
  const t=ease((progress-liftPose.attach)/(liftPose.overhead-liftPose.attach));
  const x=l.origin.x+(hp.x-l.origin.x)*t,z=l.origin.z+(hp.z-l.origin.z)*t;
  const from=l.origin.y+Math.max(0,hp.y-l.socket.y),to=hp.y-l.height;
  return {x,y:from+(to-from)*t,z};
 }
 root.LinkPickup=Object.freeze({liftPose,aimHeading,turnToward,approach,latch,follow});
})(globalThis);
