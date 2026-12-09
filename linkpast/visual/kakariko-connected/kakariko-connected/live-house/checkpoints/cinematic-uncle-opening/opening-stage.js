/* House marks are registered to the existing room, not another set or scene. */
const PREP_MS=6420,ESTABLISH_MS=3000;
function linkHomeStage(room,plan,layout){
 const stool=plan.sources.filter(s=>s.kind==='stool').sort((a,b)=>a.n-b.n)[0];
 if(!stool)return null;
 const y=room.y,chair={x:(stool.l+stool.r)*.5,z:(stool.n+stool.f)*.5,seatY:y+.300,l:stool.l,r:stool.r,n:stool.n,f:stool.f};
 const rackX=plan.R-.115,wallZ=plan.N+.49;
 const sword={x:rackX,y:y+.88,z:wallZ-.10,yaw:-Math.PI/2};
 const shield={x:rackX,y:y+.86,z:wallZ+.45,yaw:-Math.PI/2};
 const marks={
  seat:[chair.x-.040,chair.z], left:[chair.x-.47,chair.z+.007],
  aisle:[chair.x-.47,plan.N+.506],
  sword:[rackX-.155,wallZ+.040], shield:[rackX-.155,wallZ+.295], returnNorth:[rackX-.155,plan.N+.506],
  talk:[layout.b.r+.57,layout.z+.14],
 };
 return {chair,sword,shield,marks,talk:{x:marks.talk[0],z:marks.talk[1],y,
  yaw:Math.atan2(layout.x-marks.talk[0],layout.z-marks.talk[1])}};
}
function openingStagePose(stage,room,t=0){
 const p=stage.marks,E=openingSmooth,M=(a,b,u)=>a+(b-a)*u;
 let x=p.seat[0],z=p.seat[1],yaw=-Math.PI/2,moving=false,walkMix=0,seated=1,walkTime=0;
 function set(a,h){[x,z]=p[a];yaw=h;}
 function move(a,b,lo,hi,heading){
  const u=Math.max(0,Math.min(1,(t-lo)/(hi-lo))),r=u*u*(3-2*u);
  x=M(p[a][0],p[b][0],r);z=M(p[a][1],p[b][1],r);
  yaw=heading??Math.atan2(p[b][0]-p[a][0],p[b][1]-p[a][1]);
  moving=u>0&&u<1;walkTime=(t-lo)*.001;
  walkMix=E(Math.min(u,1-u)*8);
 }
 function turn(from,to,u){return from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*E(u);}
 const reach=(lo,hit,hold,end)=>t<hit?E((t-lo)/(hit-lo)):1-E((t-hold)/(end-hold));
 if(t>0){
  seated=1-E(t/860);
  if(t<860){
   x=M(p.seat[0],p.seat[0]-.10,E(t/860));
  }else if(t<1260){
   // Blend from the center of the chair before walking past its legs.
   const s=p.seat[0]-.10,u=E((t-860)/400);
   set('seat',-Math.PI/2);x=M(s,p.left[0],u);walking();
  }else if(t<1770){
   move('left','aisle',1260,1770,turn(-Math.PI/2,Math.PI,(t-1260)/200));
  }else if(t<2630){
   move('aisle','sword',1770,2630,turn(Math.PI,Math.PI/2,(t-1770)/210));
  }else if(t<3280)set('sword',Math.PI/2);
  else if(t<3680)move('sword','shield',3280,3680,Math.PI/2);
  else if(t<4230)set('shield',Math.PI/2);
  else if(t<4530)move('shield','returnNorth',4230,4530,turn(Math.PI/2,Math.PI,(t-4230)/180));
  else if(t<5260)move('returnNorth','aisle',4530,5260,turn(Math.PI,-Math.PI/2,(t-4530)/215));
  else if(t<5640)move('aisle','left',5260,5640,turn(-Math.PI/2,0,(t-5260)/175));
  else if(t<6250)move('left','talk',5640,6250,turn(0,-Math.PI/2,(t-5640)/178));
  else set('talk',turn(-Math.PI/2,stage.talk.yaw,(t-6250)/170));
 }
 function walking(){moving=true;walkMix=E(Math.min((t-860)/110,(1260-t)/85));walkTime=(t-860)*.001;}
 return {x,y:room.y,z,yaw,moving,walkMix,walkTime,stage:{seated,seatY:stage.chair.seatY,
  sword:{...stage.sword,reach:reach(2630,2940,3020,3245),taken:t>=2940},
  shield:{...stage.shield,reach:reach(3680,3940,4015,4210),taken:t>=3940}}};
}
function openingStageCamera(stage,room,layout,kind,elapsed,age,pose,actor,reduced){
 const y=room.y,L=room.x0,F=room.door,z=layout.z,x=layout.x,E=openingSmooth;
 const shot=(eye,target,lens)=>({eye,target,lens});
 function mix(a,b,u){const v=(p,q)=>p.map((x,i)=>x+(q[i]-x)*u);return shot(v(a.eye,b.eye),v(a.target,b.target),a.lens+(b.lens-a.lens)*u);}
 const overhead=shot([room.x+.05,y+2.93,z+1.24],[room.x-.31,y+.24,z+.02],.92);
 const glide=shot([room.x-.23,y+2.12,F-1.02],[(x+stage.chair.x)*.5,y+.60,z-.06],1.04);
 const bedroom=shot([room.x-.36,y+1.86,F-1.28],[x+.27,y+.58,z-.08],1.53);
 if(kind==='begin')return overhead;
 if(kind==='establish')return reduced?glide:mix(overhead,glide,E(elapsed/ESTABLISH_MS));
 if(kind==='zelda')return reduced?bedroom:mix(glide,bedroom,E(elapsed/1080));
 if(kind==='wake')return bedroom;
 if(kind==='prepare'){
  if(elapsed<1560)return shot([stage.chair.x-1.62,y+1.63,stage.chair.z+.91],[actor.x,y+.67,actor.z],1.56);
  if(elapsed<4280){
   const a=shot([stage.chair.x-1.78,y+1.75,stage.chair.z+.95],[actor.x-.10,y+.79,actor.z-.06],1.48);
   const b=shot([stage.chair.x-1.56,y+1.42,stage.chair.z+.73],[stage.sword.x-.31,y+.85,(stage.sword.z+stage.shield.z)*.5],1.78);
   return reduced?b:mix(a,b,E((elapsed-2040)/980));
  }
  const near=shot([stage.talk.x+.94,y+1.69,z+1.07],[(x+stage.talk.x)*.5,y+.73,z],1.51);
  const route=shot([stage.chair.x-1.82,y+1.86,z+1.32],[actor.x-.18,y+.75,actor.z],1.44);
  return reduced?near:mix(route,near,E((elapsed-5050)/1330));
 }
 if(kind==='uncle')return shot([stage.talk.x+.81,y+1.53,z+.99],[(x+stage.talk.x)*.5,y+.70,z+.07],1.54);
 // Existing below-roof departure and transition to player control.
 return openingShot(room,layout,stage.talk,kind,elapsed,age,pose,actor,reduced);
}
