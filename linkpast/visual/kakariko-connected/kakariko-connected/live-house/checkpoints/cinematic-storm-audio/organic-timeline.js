 // One randomized outdoor storm event list per live playthrough. Any one beat
 // drives sky, rain and the matching original thunder PCM. No missed backlog.
 function makeStormTimeline(random=Math.random){
  let due=null, active=null, serial=-1, previous=null;
  const jitter=(a,b)=>a+(b-a)*Math.max(0,Math.min(.999999,random()));
  const nextGap=first=>Math.round(first?jitter(75,220):jitter(295,690));
  const quiet=outdoors=>({on:!!outdoors,cycle:serial,age:Infinity,strength:0,bolt:0,thunder:false,delay:0});
  return (clock,outdoors,reduced=false)=>{
   if(!Number.isFinite(clock)||clock<0)return quiet(false);
   if(!outdoors){due=null;active=null;previous=clock;return quiet(false);}
   if(due===null||previous!==null&&(clock<previous||clock-previous>90)){
    due=clock+nextGap(true);active=null;
   }
   previous=clock;
   if(clock>=due){
    const struck=due, distance=jitter(0,1), gain=1-.32*distance;
    active={at:struck,cycle:++serial,gain,delay:.13+distance*.46};
    due=clock+nextGap(false);
   }
   if(!active)return quiet(true);
   const age=clock-active.at;
   if(age>=18){active=null;return quiet(true);}
   // A soft single pulse. Reduced Motion uses the same strike, no sky bolt,
   // and a small, longer glow (the original thunder still plays once).
   const pulse=Math.max(0,Math.min(1,age/(reduced?4:1.5),(18-age)/13));
   const strength=active.gain*pulse*(reduced?.12:1);
   return {on:true,cycle:active.cycle,age,strength,bolt:reduced?0:strength,
    thunder:age>=1&&age<=12,delay:Math.max(0,active.delay-age/60)};
  };
 }
