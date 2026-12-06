// Side-effect-free sparring logic. Distances are in the connected world's units.
function createSparring(target){
 let hits=0,blocks=0,hearts=3,due=0,windup=0,next=0,flash=0,result='';
 const facing=(p,yaw,reach,cos)=>{const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);return d<=reach&&Math.abs(p.y-target.y)<.55&&(d<.06||(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/d>=cos);};
 const done=()=>hits>=3&&blocks>=2;
 return {
  queue(now,delay=132){if(due||done())return false;due=now+delay;return true;},
  cancelSwing(){due=0;},
  suspend(){due=0;windup=0;next=0;},
  status(now){return {hits,blocks,hearts,telegraph:windup>now,flash:flash>now,result,done:done()};},
  tick(now,p,yaw,guard){
   const near=Math.hypot(target.x-p.x,target.z-p.z)<=1.48&&Math.abs(p.y-target.y)<.55;
   if(done()){windup=0;due=0;return;}
   if(due&&due<=now){
    due=0;
    if(facing(p,yaw,1.33,.56)){hits=Math.min(3,hits+1);flash=now+210;result='Sword hit';}
    else result='Swing missed · face the target';
   }
   if(windup&&now>=windup){
    windup=0;next=now+1250;
    if(!near){result='Counter dodged';return;}
    if(guard&&facing(p,yaw,1.48,.56)){blocks=Math.min(2,blocks+1);result='Shield blocked';flash=now+220;return;}
    hearts--;result='Counter landed';
    if(!hearts){hearts=3;hits=0;blocks=0;result='Drill reset · hold R as the target glows';}
   }else if(!windup&&near&&now>=next){windup=now+850;next=now+850;}
  }
 };
}
