// ROM room 0x104, sprite type 0x73; prep adds eight x pixels.
// Use the 16-pixel sprite's ground center before fitting the modeled feet.
const uncleRoom104=Object.freeze({tileX:26,tileZ:23,prepX:8,footX:8,footZ:8});
function linkHomeUncleSpot(room,plan){
 const {tileX,tileZ,prepX,footX,footZ}=uncleRoom104;
 const nativeX=tileX*16+prepX+footX,nativeZ=tileZ*16+footZ;
 const x0=plan.L+(nativeX-294)*plan.unitX,z0=plan.N+(nativeZ-344)*plan.unitZ;
 const r=.23;
 // An SNES sprite can overlap the stool. In 3D use the nearest supported feet
 // on the same side of the table, rather than removing furniture or moving rooms.
 let best=null;
 for(let i=-22;i<=22;i++)for(let j=-22;j<=22;j++){
  const x=x0+i*.055,z=z0+j*.055,d=i*i+j*j;
  if(best&&d>=best.d||x<plan.L+.37||x>plan.R-.37||z<plan.N+.46||z>plan.F-.45||
     linkHomeFloorBlocked(room,x,z,r))continue;
  if(z>plan.N+(381-344)*plan.unitZ+.06)continue;
  if(plan.sources.some(f=>f.kind==='table'&&x+.40>f.l&&x-.40<f.r&&z+.34>f.n&&z-.34<f.f))continue;
  best={x,y:room.y,z,d,nativeX,nativeZ,yaw:-Math.PI*.61};
 }
 return best;
}
function sleepingLinkPose(l,now){
 // The native opening is on his back, head at the north pillow. Breathing
 // moves the torso and cloth, not the feet, collision capsule, or camera.
 return {x:l.x,y:l.bedY+.102,z:l.z,tilt:-Math.PI/2,rise:0,prop:0,sleepEyes:true,breath:(1+Math.sin(now*.00245))*.0075};
}
function linkTableauCamera(l,plan,uncle,close){
 if(close==='link')return {eye:{x:l.b.r+1.14,y:l.floor.y+1.96,z:l.z+.56},target:[l.x,l.bedY+.17,l.z-.11]};
 if(close==='uncle')return {
  eye:{x:Math.max(plan.L+.15,uncle.x-1.49),y:uncle.y+1.58,z:Math.min(plan.F-.18,uncle.z+.47)},
  target:[uncle.x,uncle.y+.90,uncle.z]
 };
 return {eye:{x:(l.x+uncle.x)*.5,y:l.floor.y+1.70,z:plan.F-.10},
         target:[(l.x+uncle.x)*.5,l.floor.y+.89,Math.min(l.z,uncle.z)-.12]};
}
