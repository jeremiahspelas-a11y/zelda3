// A short momentum-preserving run to the lip, then a gravity-driven drop.
// This uses the same airborne and landing animation path as other ledges.
function yardEdgeTakeoff(from,to,m,dt,walk){
 const q=to.drop?.yard;
 if(!q||!dt)return null;
 const speed=Math.max(1.3,Math.min(4.4,Math.hypot(m.dx,m.dz)/dt));
 const lead=Math.hypot(q.crest.x-from.x,q.crest.z-from.z)/speed;
 const fall=Math.sqrt(2*Math.max(.10,from.y-to.y)/WELL_G);
 const extra=Math.max(0,Math.min(.72,speed*fall*.72-Math.hypot(to.x-q.crest.x,to.z-q.crest.z)));
 const land={x:to.x,y:to.y,z:to.z};
 const step=walk(land,q.dx*extra,q.dz*extra);
 const end=!step.drop&&Math.abs(step.y-land.y)<.14?step:land;
 return {edge:true,yard:true,from:{x:from.x,y:from.y,z:from.z},crest:q.crest,
  to:{x:end.x,y:end.y,z:end.z},lead,duration:lead+fall,age:0};
}
function yardEdgeTick(f,dt){
 const age=Math.min(f.duration,f.age+dt);
 const before=age<f.lead, a=before?f.from:f.crest,b=before?f.crest:f.to;
 const t=before?age/Math.max(.001,f.lead):(age-f.lead)/Math.max(.001,f.duration-f.lead);
 const point={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:before?f.from.y:f.from.y+(f.to.y-f.from.y)*t*t};
 return {flight:age<f.duration?{...f,age}:null,point};
}
