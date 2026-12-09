// Positions follow room 260's real floor plan. Use the same rack datum for
// carved wall hardware, hand contact, and the carried props.
const PREP_MS=8120,ESTABLISH_MS=3520;
const openingGearTimes=Object.freeze({rise:1120,sword:3730,shield:4910});
function linkHomeRack(room,plan){
 const railX=plan.R-.025,wallZ=plan.N+.49;
 const gear=(z,h)=>({x:railX-.09,y:room.y+h,z:wallZ+z,yaw:-Math.PI/2});
 return {railX,wallZ,sword:gear(-.10,.88),shield:gear(.45,.86)};
}
function linkHomeStage(room,plan,layout){
 const stool=plan.sources.filter(s=>s.kind==='stool').sort((a,b)=>a.n-b.n)[0];
 if(!stool)return null;
 const y=room.y,chair={x:(stool.l+stool.r)*.5,z:(stool.n+stool.f)*.5,seatY:y+.300,l:stool.l,r:stool.r,n:stool.n,f:stool.f};
 const {sword,shield,wallZ}=linkHomeRack(room,plan);
 const marks={
  seat:[chair.x-.063,chair.z], rise:[chair.l+.044,chair.z],
  clear:[chair.x-.415,chair.z], aisle:[chair.x-.440,plan.N+.506],
  sword:[sword.x-.156,wallZ+.034], shield:[shield.x-.156,wallZ+.295],
  rackTurn:[shield.x-.183,plan.N+.514], returnWest:[chair.x-.55,plan.N+.506],
  left:[chair.x-.62,chair.z+.018], talk:[layout.b.r+.57,layout.z+.14],
 };
 // The feet remain in front of the chair during the sit/stand animation,
 // then the existing walk clip takes over as the first foot is lifted.
 const feet=Object.fromEntries([['Left',1],['Right',-1]].map(([side,s])=>[side,{
   x:chair.l-.040+s*.024,y,z:chair.z+s*.109,
 }]));
 return {chair,sword,shield,marks,feet,talk:{x:marks.talk[0],z:marks.talk[1],y,
  yaw:Math.atan2(layout.x-marks.talk[0],layout.z-marks.talk[1])}};
}
function openingChairPose(stage,room,elapsed){
 const t=openingSmooth((elapsed-1550)/1150),q=openingStagePose(stage,room,0);
 q.x=stage.marks.rise[0]+(q.x-stage.marks.rise[0])*t;
 q.stage.seated=t;q.stage.seatPlant=1;
 return q;
}
function openingStagePose(stage,room,t=0){
 const p=stage.marks,E=openingSmooth,M=(a,b,u)=>a+(b-a)*u;
 let x=p.seat[0],z=p.seat[1],yaw=-Math.PI/2,walkMix=0,walkTime=0,pivot=0;
 const set=a=>{[x,z]=p[a];};
 const turn=(from,to,u)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*E(u);
 const reach=(lo,hit,hold,end)=>t<hit?E((t-lo)/(hit-lo)):1-E((t-hold)/(end-hold));
 // Last clip phase is carried across segments rather than resetting feet
 // in the middle of a corner. Quarter turns have a small planted step.
 const heading=(dx,dz)=>Math.atan2(dx,dz);
 const dir=(a,b)=>heading(p[b][0]-p[a][0],p[b][1]-p[a][1]);
 function leg(a,b,lo,hi,from,to,stopStart=false,stopEnd=false){
  const u=Math.max(0,Math.min(1,(t-lo)/(hi-lo)));
  // Ease endpoints only when stopping, not at every intermediate mark.
  const r=stopStart&&stopEnd?E(u):stopStart?u*u*(2-u):stopEnd?1-(1-u)**2*(1+u):u;
  x=M(p[a][0],p[b][0],r);z=M(p[a][1],p[b][1],r);
  const face=dir(a,b);
  yaw=turn(from,face,u/.52);
  if(u>.58)yaw=turn(face,to,(u-.58)/.42);
  walkTime=(t-1120)*.0011;
  walkMix=Math.min(stopStart?E((t-lo)/148):1,stopEnd?E((hi-t)/192):1);
 }
 const west=-Math.PI/2,north=Math.PI,east=Math.PI/2,south=0;
 const rise=openingGearTimes.rise;
 let seated=1-E((t-105)/(rise-105));
 let seatPlant=1-E((t-rise)/180);
 if(t<rise){x=M(p.seat[0],p.rise[0],E(t/rise));}
 else if(t<1510)leg('rise','clear',rise,1510,west,west,true);
 else if(t<1720){set('clear');yaw=turn(west,north,(t-1510)/210);pivot=Math.sin(Math.PI*(t-1510)/210);walkTime=(t-1120)*.0011;walkMix=pivot*.50;}
 else if(t<2270)leg('clear','aisle',1720,2270,north,east,true);
 else if(t<3320)leg('aisle','sword',2270,3320,east,east,false,true);
 else if(t<4120){set('sword');yaw=east;}
 else if(t<4530){
  // Two short side steps along the rack; the body stays facing the hooks.
  leg('sword','shield',4120,4530,east,east,true,true);
  yaw=east;pivot=walkMix*.80;walkMix*=.56;
 }else if(t<5320){set('shield');yaw=east;}
 else if(t<5560){set('shield');yaw=turn(east,north,(t-5320)/240);pivot=Math.sin(Math.PI*(t-5320)/240);walkTime=(t-1120)*.0011;walkMix=pivot*.48;}
 else if(t<5850)leg('shield','rackTurn',5560,5850,north,west,true);
 else if(t<6760)leg('rackTurn','returnWest',5850,6760,west,south);
 else if(t<7200)leg('returnWest','left',6760,7200,south,west);
 else if(t<7850)leg('left','talk',7200,7850,west,west,false,true);
 else {set('talk');yaw=turn(west,stage.talk.yaw,(t-7850)/(PREP_MS-7850));}
 // Toggling taken at full reach preserves the same prop's world transform.
 return {x,y:room.y,z,yaw,moving:walkMix>.00001,walkMix,walkTime,
  stage:{seated,seatY:stage.chair.seatY,seatPlant,feet:stage.feet,pivot,
  sword:{...stage.sword,reach:reach(3350,openingGearTimes.sword,3815,4100),taken:t>=openingGearTimes.sword},
  shield:{...stage.shield,reach:reach(4540,openingGearTimes.shield,4990,5280),taken:t>=openingGearTimes.shield}}};
}
function openingStageCamera(stage,room,layout,kind,elapsed,age,pose,actor,reduced){
 const y=room.y,z=layout.z,x=layout.x,E=openingSmooth;
 const shot=(eye,target,lens)=>({eye,target,lens});
 const mix=(a,b,u)=>{const v=(p,q)=>p.map((x,i)=>x+(q[i]-x)*u);return shot(v(a.eye,b.eye),v(a.target,b.target),a.lens+(b.lens-a.lens)*u);};
 const overhead=shot([x+.296,y+2.76,z+.15],[x+.036,y+.50,z-.016],1.42);
 const pull=shot([x-.10,y+2.32,z-.35],[x+.73,y+.56,z+.04],1.09);
 // Tuck behind the head of the bed in the NW corner, looking back across
 // the bed, table, chair and east-wall rack, rather than from the doorway.
 const corner=shot([room.x0+.535,y+1.73,room.back+.565],[x+.96,y+.66,z+.064],1.22);
 const seated=shot([stage.chair.x-1.52,y+1.66,stage.chair.z+.92],[stage.chair.x-.04,y+.595,stage.chair.z],1.62);
 const rack=shot([stage.chair.x-1.37,y+1.59,stage.chair.z+1.03],[stage.sword.x-.275,y+.83,(stage.sword.z+stage.shield.z)*.5],1.65);
 const two=shot([stage.talk.x+.90,y+1.73,z+1.19],[(x+stage.talk.x)*.5,y+.73,z+.06],1.58);
 if(kind==='begin')return overhead;
 if(kind==='establish'){
  if(reduced)return elapsed<950?overhead:corner;
  if(elapsed<480)return overhead;
  if(elapsed<1480)return mix(overhead,pull,E((elapsed-480)/1000));
  return mix(pull,corner,E((elapsed-1480)/1100));
 }
 if(kind==='zelda'||kind==='wake')return corner;
 if(kind==='prepare'){
  if(elapsed<1720)return seated;
  if(elapsed<3240){
   const walk=shot([stage.chair.x-1.55,y+1.73,stage.chair.z+.92],[actor.x-.12,y+.75,actor.z-.05],1.49);
   return reduced?walk:mix(walk,rack,E((elapsed-2520)/800));
  }
  if(elapsed<5480)return rack;
  const route=shot([stage.chair.x-1.50,y+1.79,z+1.21],[actor.x-.16,y+.72,actor.z],1.43);
  return reduced?two:mix(route,two,E((elapsed-6810)/1260));
 }
 if(kind==='uncle')return two;
 return openingShot(room,layout,stage.talk,kind,elapsed,age,pose,actor,reduced);
}
