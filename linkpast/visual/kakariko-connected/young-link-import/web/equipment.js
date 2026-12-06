// A draw/stow animation owns the transfer, not the button press or clip end.
export function swordGrip(){
 let inHand=false;
 return {
  get drawn(){return inHand;},
  transfer(event){
   if(event==='sword.draw')inHand=true;
   else if(event==='sword.stow')inHand=false;
  }
 };
}
export function advanceShot(shot,dt,emit){
 const before=shot.time,after=Math.min(shot.duration,before+dt);
 shot.time=after;
 if(shot.mark && !shot.markFired && before<shot.mark.at && after+1e-8>=shot.mark.at){
  shot.markFired=true;emit(shot.mark.event);
 }
 return after>=shot.duration-1e-8;
}
