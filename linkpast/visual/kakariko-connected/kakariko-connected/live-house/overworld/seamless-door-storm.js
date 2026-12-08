// Keep cinematic cameras beneath the eaves and third-person castle cameras
// beneath the lowest vault spring. Fit the existing follow vector, not Link.
function capVaultCamera(out,actor,ceiling){
 const y=actor.y+.94,p=out.y>ceiling?Math.max(0,(ceiling-y)/(out.y-y)):1;
 return {x:actor.x+(out.x-actor.x)*p,y:y+(out.y-y)*p,z:actor.z+(out.z-actor.z)*p};
}
function openingUnderRoof(room,layout,uncle){
 const y=room.y, x=(layout.x+uncle.x)*.5,z=(layout.z+uncle.z)*.5;
 // Offset both axes so the uncle and bed read separately even in portrait.
 const cameraX=Math.min(room.x1-.31,Math.max(room.x0+.31,x-.24));
 const cameraZ=Math.min(room.door-.24,z+2.55);
 return {eye:[cameraX,y+1.70,cameraZ],
  target:[x+.04,y+.52,z-.04],lens:1.08};
}
