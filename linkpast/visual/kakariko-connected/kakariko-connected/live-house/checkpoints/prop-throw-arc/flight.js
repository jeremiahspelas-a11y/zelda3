// The flight begins at the exact sampled hand-release mesh base.
function heldThrowStart(from,heading,kind,now){
 const heavy=kind==='boulder',stone=kind==='stone';
 return {...from,px:from.x,py:from.y,pz:from.z,heading,age:0,last:now,
  vx:Math.sin(heading)*(heavy?2.5:stone?2.9:3.32),vz:Math.cos(heading)*(heavy?2.5:stone?2.9:3.32),
  vy:heavy?2.75:stone?3.25:3.85,gravity:heavy?11.5:9.8};
}
function heldThrowAdvance(f,now,check,floor){
 let q={...f,last:now},remaining=Math.max(0,Math.min(.10,(now-f.last)*.001));
 // Substep the actual object, not Link. One step < .04 world units;
 // a delayed frame cannot tunnel through a pot-width wall or skip ground.
 while(remaining>1e-6){
  const dt=Math.min(1/90,remaining),x=q.px+q.vx*dt,z=q.pz+q.vz*dt,y=q.py+q.vy*dt-q.gravity*dt*dt*.5;
  if(!check(q,x,z,y)){
   const ground=floor(q.px,q.pz);
   return {...q,ground:Number.isFinite(ground)?ground:q.py,done:true,hit:'wall'};
  }
  const ground=floor(x,z);
  if(Number.isFinite(ground)&&y<=ground){
   const u=Math.max(0,Math.min(1,(q.py-ground)/(q.py-y||1)));
   return {...q,px:q.px+(x-q.px)*u,py:ground,pz:q.pz+(z-q.pz)*u,ground,done:true,hit:'ground'};
  }
  q={...q,px:x,pz:z,py:y,vy:q.vy-q.gravity*dt,age:q.age+dt};
  if(q.age>=1.65){
   const h=floor(x,z);
   return {...q,ground:Number.isFinite(h)?h:y,done:true,hit:'out'};
  }
  remaining-=dt;
 }
 return q;
}
