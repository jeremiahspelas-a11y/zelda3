// Pose-independent coverage in the same 3D room. All eye marks are clear of
// masonry; the lens is adjusted only while the existing opening owns input.
function openingShot(room,layout,uncle,stage,elapsed,age,pose,path,reduced=false){
 const y=room.y,x=room.x,z=uncle.z;
 const ease=openingSmooth;
 const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const mix=(a,b,t)=>({eye:blend(a.eye,b.eye,t),target:blend(a.target,b.target,t),lens:a.lens+(b.lens-a.lens)*t});
 const view=(eye,target,lens)=>({eye,target,lens});
 // Start above the cottage as in the SNES composition. Frame both the bed
 // and the uncle in the same room; the roof is cut away only for this shot.
 const midpoint=(layout.x+uncle.x)*.5,aimZ=(layout.z+z)*.5+.64;
 const two=view([midpoint+.18,y+4.75,aimZ+1.72],
     [midpoint+.08,y+.31,aimZ],1.36);
 const dolly=n=>mix(two,view([midpoint+.11,y+4.28,aimZ+1.38],two.target,1.42),reduced?0:ease(n/3800));
 const talk=view([uncle.x-1.81,y+1.41,z+.61],[uncle.x,y+.80,z],1.79);
 const close=n=>mix(talk,view([uncle.x-1.60,y+1.32,z+.49],talk.target,1.79),reduced?0:ease(n/2400));
 if(stage==='begin'||stage==='zelda')return dolly(age);
 if(stage==='wake')return mix(dolly(age-elapsed),talk,reduced?1:ease(elapsed/(65*1000/60)));
 if(stage==='uncle')return close(elapsed);
 if(stage==='departure'&&path){
  if(elapsed<openingWestMs){
   // Keep him on the right as he takes the first few steps toward the aisle.
   return view([talk.eye[0]-.08,y+1.54,z+1.02],[path.x-.10,y+.81,path.z],1.64);
  }
  // Cut on the turn, with the doorway ahead of him. Pan on the same side
  // of the aisle for the entire walk; don't follow the actor through stone.
  return view([layout.b.r-.09,y+1.61,z-.47],
   [path.x,y+.76,Math.min(room.front+.22,path.z+.23)],1.58);
 }
 const actor=pose??layout.floor;
 const e=stage==='getup'?ease(elapsed/600):0;
 return view([layout.floor.x+.94,y+1.78,layout.z+.91],
   [actor.x,y+.69+.06*e,actor.z-.09],1.63);
}
function orientOpeningShot(shot){
 const [x,y,z]=shot.eye,target=shot.target,dx=x-target[0],dz=z-target[2];
 return {eye:{x,y,z},yaw:Math.atan2(dx,dz),pitch:Math.atan2(target[1]-y,Math.hypot(dx,dz)),lens:shot.lens};
}
function blendOpeningFilm(shot,play,k){
 const approach=(a,b)=>a+(b-a)*k,bend=Math.atan2(Math.sin(play.yaw-shot.yaw),Math.cos(play.yaw-shot.yaw));
 return {eye:{x:approach(shot.eye.x,play.eye.x),y:approach(shot.eye.y,play.eye.y),z:approach(shot.eye.z,play.eye.z)},
  yaw:shot.yaw+bend*k,pitch:approach(shot.pitch,play.pitch),lens:approach(shot.lens,play.lens)};
}

