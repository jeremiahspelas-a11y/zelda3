// Lift input only. The world still owns collision, pickups, glove checks and animation cues.
function liftIntent(player,heading,prop,{range,level=.30,clear=()=>true}){
 if(player.drop||!Number.isFinite(player.y)||!Number.isFinite(prop.y)||Math.abs(prop.y-player.y)>level)return null;
 const dx=prop.x-player.x,dz=prop.z-player.z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d)||!Number.isFinite(heading)||d<.17||d>range)return null;
 const target=Math.atan2(dx,dz),offset=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
 // A little forgiveness near contact; no side/behind acquisition and no camera yaw here.
 const limit=d<.68?.97:.86;
 if(Math.abs(offset)>limit||!clear(prop,dx/d,dz/d,d))return null;
 return {prop,heading:target,score:d*.57+Math.abs(offset)*.88,offset,distance:d};
}
function chooseLiftIntent(player,heading,props,options){
 let best=null;
 for(const prop of props){
  const aim=liftIntent(player,heading,prop,options);
  if(aim&&(!best||aim.score<best.score-1e-9||
    Math.abs(aim.score-best.score)<1e-9&&aim.distance<best.distance))best=aim;
 }
 return best;
}
function liftContactPath(player,dx,dz,d,edge,probe){
 const end=Math.max(.045,d-edge),steps=Math.ceil(end/.082);
 let y=player.y;
 for(let i=1;i<=steps;i++){
  const t=end*i/steps,h=probe(player.x+dx*t,player.z+dz*t,y);
  // Do not use a drop, step or an adjacent balcony as an interaction shortcut.
  if(!Number.isFinite(h)||Math.abs(h-y)>.18||Math.abs(h-player.y)>.28)return false;
  y=h;
 }
 return true;
}
