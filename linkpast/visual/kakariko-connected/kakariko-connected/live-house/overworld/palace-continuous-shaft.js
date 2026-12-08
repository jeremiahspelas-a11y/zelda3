// One physical socket. The native room retains its map coordinates; this
// translation places its open vault directly under ROM entrance 125.
const PALACE_SHAFT_DEPTH=4.55;
function palaceShaftSocket(room,mouth,height,roof,ground){
 const left=room.ox+52/2,near=room.oz+19/2,center={x:left+.5,z:near+.5};
 const shift={x:mouth.x-center.x,y:height(mouth.x,mouth.z)-PALACE_SHAFT_DEPTH,z:mouth.z-center.z};
 const local=p=>({x:p.x-shift.x,y:p.y-shift.y,z:p.z-shift.z});
 const outdoor=p=>({x:p.x+shift.x,y:p.y+shift.y,z:p.z+shift.z});
 const top=(x,z)=>height(x+shift.x,z+shift.z)-shift.y;
 const seat=(x,z)=>ground(room,x,z);
 const inside=(x,z,r=0)=>x>=left+r&&x<=left+1-r&&z>=near+r&&z<=near+1-r;
 function shell(put){
  for(const [ax,az,bx,bz,n] of [[0,0,0,1,[1,0,0]],[1,1,1,0,[-1,0,0]],[1,0,0,0,[0,0,1]],[0,1,1,1,[0,0,-1]]]){
   const row=(t,edge)=>{
    const x=left+ax+(bx-ax)*t,z=near+az+(bz-az)*t,low=roof(room,(x-room.ox)*2,(z-room.oz)*2),hi=top(x,z)+.012;
    return [x,edge===0?low:edge===1?Math.min(hi,low+.36):edge===2?Math.max(low+.36,hi-.23):hi,z];
   };
   for(let i=0;i<2;i++)for(let k=0;k<3;k++){
    const lo=i/2,hi=(i+1)/2;
    put([row(lo,k),row(lo,k+1),row(hi,k+1),row(hi,k)],n,
      k===0?[.245,.222,.325]:k===1?[.195,.142,.117]:[.335,.235,.133],k===0?193:11);
   }
  }
 }
 function cap(put){
  const q=[[left,near],[left+1,near],[left+1,near+1],[left,near+1]]
   .map(([x,z])=>[x,top(x,z)-.025,z]);
  put(q,[0,-1,0],[.217,.146,.079],11);
 }
 return {local,outdoor,top,seat,inside,shell,cap,left,near,center};
}
const shaftEase=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function liveShaftFall(point,floor,eye,pitch,yaw,first=false){
 const g=12.1, distance=point.y-floor;
 if(!Number.isFinite(distance)||distance<1)return null;
 return {palace:true,point,floor,eye,pitch,yaw,first,g,age:0,duration:Math.sqrt(2*distance/g)};
}
function liveShaftTick(f,dt){
 const age=Math.min(f.duration,f.age+Math.max(0,dt));
 const p={x:f.point.x,z:f.point.z,y:Math.max(f.floor,f.point.y-.5*f.g*age*age)};
 const done=age>=f.duration;
 if(done)p.y=f.floor;
 return {point:p,done,flight:done?null:{...f,age}};
}
function liveShaftView(f,p,s){
 const L=(a,b,t)=>a+(b-a)*t,t=shaftEase(f.age/.32),near=shaftEase(f.age/.20);
 const x=s.center.x+.11*Math.sin(f.yaw),z=s.center.z+.11*Math.cos(f.yaw);
 const lag=f.first?1.03:1.86;
 const view={x:L(f.eye.x,x,t),z:L(f.eye.z,z,t),y:L(f.eye.y-(f.point.y-p.y)*.24,p.y+lag,t)};
 return {eye:view,pitch:L(f.pitch,f.first?-.87:-1.30,near),yaw:f.yaw};
}
