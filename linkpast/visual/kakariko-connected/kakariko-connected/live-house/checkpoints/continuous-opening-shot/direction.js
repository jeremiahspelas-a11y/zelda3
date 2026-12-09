const OPENING_DEPARTURE_MS=6620;
const openingLatch=Object.freeze({x:.2295,y:.272,z:-.0985});
const openingUnlatchAt=3510,openingReleaseAt=3760,openingLeafTime=900;
// Source: the peaks of the existing trial door's inside gold latch face.
// Match linkHomeDoorMesh's exact hinge, axes, and non-uniform world scale.
function openingDoorGrip(room,hinge,turn){
 const {x,y,z}=openingLatch, a=turn*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
 const dx=x-hinge.x,dz=z-hinge.z;
 return {x:room.x+(hinge.x+dx*c+dz*s)*1.26*(room.half/.59),
  y:room.y+y*1.26,z:room.door+(hinge.z-dx*s+dz*c)*.94};
}
function stormUnclePath(start,home,secondsMs,hinge=null,ground=null){
 const t=Math.max(0,secondsMs),E=openingSmooth;
 const at={bed:[start.x,start.z],aisle:[home.x+.13,start.z+.87],
  latch:[home.x+.348,home.door-.324],pull:[home.x+.245,home.door-.475],
  lane:[home.x+.245,home.door-.304],outside:[home.x+.24,home.front+.91],
  gone:[home.x-1.22,home.front+1.40]};
 let x=start.x,z=start.z,yaw=start.yaw,walkMix=0,crouch=0,weight=0;
 const heading=(a,b)=>Math.atan2(at[b][0]-at[a][0],at[b][1]-at[a][1]);
 const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*E(k);
 const lerp=(a,b,u)=>a+(b-a)*u;
 const leg=(a,b,lo,hi,head,tail,easeIn=false,easeOut=false)=>{
  const u=Math.max(0,Math.min(1,(t-lo)/(hi-lo)));
  const q=easeIn&&easeOut?E(u):easeIn?u*u*(2-u):easeOut?1-(1-u)**2*(1+u):u;
  x=lerp(at[a][0],at[b][0],q);z=lerp(at[a][1],at[b][1],q);
  yaw=turn(head,heading(a,b),u/.68);
  if(u>.64)yaw=turn(heading(a,b),tail,(u-.64)/.36);
  walkMix=Math.min(easeIn?E((t-lo)/175):1,easeOut?E((hi-t)/250):1);
 };
 const depart=heading('bed','aisle');
 if(t<485){yaw=turn(start.yaw,depart,t/485);walkMix=.50*Math.sin(Math.PI*t/485);}
 else if(t<1450)leg('bed','aisle',485,1450,depart,heading('aisle','latch'),true);
 else if(t<3070)leg('aisle','latch',1450,3070,heading('aisle','latch'),0,false,true);
 else if(t<3510){
  [x,z]=at.latch;yaw=0;crouch=E((t-3070)/410);
  weight=E((t-3150)/360);
 }else if(t<4130){
  const step=E((t-3510)/560);
  x=lerp(at.latch[0],at.pull[0],step);z=lerp(at.latch[1],at.pull[1],step);
  yaw=turn(0,-.34,(t-3510)/400);
  crouch=1-E((t-3820)/430);weight=1-E((t-openingReleaseAt)/315);
  walkMix=Math.sin(Math.PI*step)*.32;
 }else if(t<4480)leg('pull','lane',4130,4480,-.34,0,true);
 else if(t<5670)leg('lane','outside',4480,5670,0,heading('outside','gone'));
 else leg('outside','gone',5670,OPENING_DEPARTURE_MS,heading('outside','gone'),heading('outside','gone'),false,true);
 const leaf=E((t-openingUnlatchAt)/openingLeafTime);
 const stepOut=E((z-home.door)/.47),terrain=ground?.(x,z);
 const y=Number.isFinite(terrain)?lerp(home.y,terrain,stepOut):home.y;
 return {...start,x,y,z,yaw,moving:walkMix>.00001,walkMix,walkTime:t*.00096,leaf,
  stage:{...start.stage,seated:0,seatPlant:0,feet:null,pivot:0,crouch,
   latch:hinge&&weight>0?{...openingDoorGrip(home,hinge,leaf),weight,turn:leaf}:null}};
}
function openingStageCamera(stage,room,layout,kind,elapsed,age,pose,actor,reduced){
 const y=room.y,z=layout.z,x=layout.x,E=openingSmooth;
 const shot=(eye,target,lens)=>({eye,target,lens});
 const mix=(a,b,u)=>{const v=(p,q)=>p.map((a,i)=>a+(q[i]-a)*u);return shot(v(a.eye,b.eye),v(a.target,b.target),a.lens+(b.lens-a.lens)*u);};
 const overhead=shot([x+.296,y+2.76,z+.15],[x+.036,y+.50,z-.016],1.42);
 // This is a dolly, not a sequence of cuts. After the reveal the tripod
 // stays behind the pillow, with slow drifts to accommodate right and south.
 const low=shot([x-.080,y+2.37,z-.28],[x+.51,y+.57,z+.19],1.17);
 const corner=shot([room.x0+.545,y+1.68,room.back+.586],[x+1.17,y+.65,z+.61],1.21);
 const roomWide=shot([room.x0+.61,y+1.59,room.back+.53],[x+1.42,y+.68,z+.66],1.24);
 const exit=shot([room.x0+.72,y+1.69,room.back+.56],[x+1.18,y+.69,z+.96],1.23);
 if(reduced)return corner;
 if(kind==='begin')return overhead;
 if(kind==='establish'){
  if(elapsed<360)return overhead;
  if(elapsed<1400)return mix(overhead,low,E((elapsed-360)/1040));
  return mix(low,corner,E((elapsed-1400)/(ESTABLISH_MS-1400)));
 }
 if(kind==='zelda'||kind==='wake')return corner;
 if(kind==='prepare')return mix(corner,roomWide,E(elapsed/PREP_MS));
 if(kind==='uncle')return roomWide;
 if(kind==='departure')return mix(roomWide,exit,E(elapsed/3560));
 return exit;
}
