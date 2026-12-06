// World-space gravity; the portal remaps coordinates, not the player's velocity.
const WELL_G=22, WELL_FOOT=.19;
function wellTakeoff(p,dx,dz,dt,mouth,height){
 if(!mouth||!(dt>0)||p.y<1.7||dz<=0||Math.abs(p.x-mouth.cx)>mouth.hx-WELL_FOOT||Math.abs(p.z-mouth.cz)>1.45)return null;
 const a={x:p.x+dx,z:p.z+dz};
 if((height(a.x,a.z)??-Infinity)>p.y-.38)return null;
 const vx=dx/dt,vz=dz/dt,t=Math.sqrt(2*(p.y-mouth.top)/WELL_G);
 const aim={x:p.x+vx*t,z:p.z+vz*t},rx=mouth.hx-WELL_FOOT,rz=mouth.hz-WELL_FOOT;
 if(Math.abs(aim.x-mouth.cx)>rx||aim.z<mouth.cz-rz)return null;
 return {x:p.x,y:p.y,z:p.z,vx,vz,vy:0,age:0,duration:Math.sqrt(2*(p.y-mouth.top+2.72)/WELL_G),through:false};
}
function wellTick(f,dt,mouth,landing){
 const u={...f,age:f.age+dt};u.x+=f.vx*dt;u.z+=f.vz*dt;u.y+=f.vy*dt-WELL_G*dt*dt*.5;u.vy-=WELL_G*dt;
 { // Stop at the far shaft wall rather than overshooting and snapping back.
  for(const [axis,center,extent] of [['x',mouth.cx,mouth.hx],['z',mouth.cz,mouth.hz]]){
   const r=extent-WELL_FOOT;
   if(u[axis]>center+r){u[axis]=center+r;u['v'+axis]=0;}
   if(u[axis]<center-r&&(axis==='x'||u.y<=mouth.top)){u[axis]=center-r;u['v'+axis]=0;}
  }
 }
 if(u.y<=mouth.top)u.through=true;
 const depth=2.72, insideY=mouth.top+depth;
 const x=landing.x+u.x-mouth.cx,z=landing.z+u.z-mouth.cz,y=u.y-mouth.top+insideY;
 if(u.through&&y<=landing.y) return {flight:null,point:{x,z,y:landing.y},entered:true};
 return {flight:u,entered:u.through,point:u.through?{x,y,z}:{x:u.x,y:u.y,z:u.z}};
}
function edgeTakeoff(from,to,m,dt,walk){
 if(!to.drop||!dt)return null;
 const {x,y,z}=to;
 const t=Math.sqrt(2*Math.max(.10,from.y-y)/WELL_G);
 const distance=Math.hypot(m.dx,m.dz);
 if(!distance)return null;
 const projected={x:x+m.dx/distance*Math.min(1.10,distance/dt*t*.68),z:z+m.dz/distance*Math.min(1.10,distance/dt*t*.68)};
 const next=walk({x,y,z},projected.x-x,projected.z-z);
 const end=!next.drop&&Math.abs(next.y-y)<.14?next:to;
 return {edge:true,from:{x:from.x,y:from.y,z:from.z},to:{x:end.x,y:end.y,z:end.z},age:0,duration:t};
}
function edgeTick(f,dt){
 const age=Math.min(f.duration,f.age+dt),u=age/f.duration,{from,to}=f;
 const point={x:from.x+(to.x-from.x)*u,z:from.z+(to.z-from.z)*u,y:from.y+(to.y-from.y)*u*u};
 return {flight:u<1?{...f,age}:null,point};
}
