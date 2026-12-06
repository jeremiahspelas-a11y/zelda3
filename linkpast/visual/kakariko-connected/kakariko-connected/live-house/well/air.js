 // Flight state lives on the same player. No input is required to cross portal 128.
 function tickAir(dt){
  const f=walker.drop;if(!f?.duration)return false;
  if(f.smithy)return tickSmithyShaft(f,dt);
  const p=portals.find(p=>p.id===128);
  const room=f.edge?null:getScene('room',47,p);
  const progress=f.edge?edgeTick(f,dt):wellTick(f,dt,wellMouth,doorInside(room,p));
  if(progress.entered&&scene?.id!==47){
   scene=room;wellNotice='';sceneBadge.textContent=title(room);
   $('cameraHint').textContent='Western Well · follow the stairs to exit';
   lastEnter=performance.now();
  }
  walker={...progress.point,drop:progress.flight};
  if(!progress.flight){
   linkMoving=false;touchActor?.land();
   $('status').textContent='Landed';
  }
  updateGroundCamera();refresh();dirty=true;return true;
 }
 function startEdge(from,to,m,dt){
  const flight=edgeTakeoff(from,to,m,dt,walk);
  if(!flight)return false;
  walker={...from,drop:flight};linkMoving=false;rollingUntil=0;touchActor?.cancelAction();tickAir(dt);return true;
 }
 function startWell(m,dt){
  if(scene||walker.drop||!dt)return false;
  const flight=wellTakeoff(walker,m.dx,m.dz,dt,wellMouth,walkWorld.height);
  if(!flight)return false;
  walker={...walker,drop:flight};linkMoving=false;
  linkYaw=Math.atan2(flight.vx,flight.vz);
  rollingUntil=0;touchActor?.cancelAction();tickAir(dt);return true;
 }
