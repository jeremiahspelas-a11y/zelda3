 /* Outdoor tiles share one world transform; only rooms are separate scenes. */
 const areaScenes=Object.values(world.areas).filter(a=>available.some(r=>r.a===a.id||r.b===a.id)).map(a=>getScene('area',a.id));
 function areaAt(x,z){return areaScenes.find(s=>x>=s.ox&&x<s.ox+32&&z>=s.oz&&z<s.oz+32)??null;}
 const owner=(x,z)=>areaAt(x,z)?.id??(Math.abs(x)<=32&&Math.abs(z)<=32?(z<0?(x<0?24:25):(x<0?32:33)):-1);
 const tracks=available.map(r=>{
  const a=routeLoc(r,r.a),b=routeLoc(r,r.b),[dx,dz]=dir[r.d],cross=dx?'x':'z',along=dx?'z':'x',sign=dx||dz;
  const edge=a.point(0,0)[dx?0:1],zero=a.point(0,0)[dx?1:0];
  const center=(a.p[along]+b.p[along])/2;
  // Keep both native approach centerlines; narrower lanes leave hedge/rock edges alone.
  const lo=Math.max(zero+a.lo+.28,center-1.08),hi=Math.min(zero+a.hi-.20,center+1.08);
  return {r,a,b,cross,along,sign,edge,lo,hi,center,fromY:baseOrigin[r.a]?a.p.y:r.a===40?1.16:0,toY:r.b===16||r.b===17?2.20513:r.b===40?1.16:0};
 });
 const laneAt=(x,z)=>tracks.find(t=>{
  const d=t.cross==='x'?x:z,k=t.along==='x'?x:z;
  return Math.abs(d-t.edge)<=.31&&k>=t.lo+.12&&k<=t.hi-.12;
 });
 function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
 function areaHeight(s,x,z){
  if(s.id===16||s.id===17)return 2.20513;
  if(s.id===40){
   // A broad in-trail incline down from the Maze plateau toward the South Annex.
   return 1.16*(1-smooth((x+4.8)/4.5)*(1-smooth((Math.abs(z-61)-1.10)/1.5)));
  }
  return 0;
 }
 function laneHeight(t,x,z){
  const d=t.cross==='x'?x:z;
  const u=Math.max(0,Math.min(1,((d-t.edge)*t.sign+.27)/.54));
  return (t.r.a===40?0:t.fromY)*(1-u)+t.toY*u;
 }
 function outdoorStep(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));let q={...p};
  for(let i=0;i<n;i++){
   const x=q.x+dx/n,z=q.z+dz/n,s=areaAt(x,z),was=areaAt(q.x,q.z),id=owner(x,z),prev=owner(q.x,q.z),lane=laneAt(x,z);
   if((s||was)&&prev!==id&&(!lane||!((lane.r.a===prev&&lane.r.b===id)||(lane.r.b===prev&&lane.r.a===id))))return {...q,reason:'Stay on the trail'};
   if(lane){
    if(s&&hard(tile(s,x,z),false))return {...q,reason:'Trail edge'};
    const y=s?areaHeight(s,x,z):laneHeight(lane,x,z);
    if(Math.abs(y-q.y)>.22)return {...q,reason:'Trail edge'};
    q={x,z,y};continue;
   }
   if(s){
    const next=free(s,x,z);if(!next)return {...q,reason:'Wall, hedge or trail edge'};
    next.y=areaHeight(s,x,z);if(Math.abs(next.y-q.y)>.22)return {...q,reason:'Trail edge'};
    q=next;continue;
   }
   const next=nativeHouse.step(q,dx/n,dz/n,walkWorld.step);
   if(next.reason||next.drop)return next;
   q=next;
  }
  return {...q,reason:''};
 }
 let trailWalk=null;
 function armTrail(r,from){
  const t=tracks.find(t=>t.r===r);if(!t)return false;
  const dir=from===r.a?t.sign:-t.sign;
  const align={x:walker.x,z:walker.z,[t.along]:t.center},target={...align,[t.cross]:t.edge+dir*1.03};
  trailWalk=[align,target];return true;
 }
 function trailAssist(p,dt){
  if(!trailWalk||indoors())return null;
  while(trailWalk.length&&near(p,trailWalk[0].x,trailWalk[0].z)<.055)trailWalk.shift();
  if(!trailWalk.length){trailWalk=null;return null;}
  const {x,z}=trailWalk[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),k=Math.min(dt*2.2,d)/d;return {dx:dx*k,dz:dz*k};
 }
 function syncArea(){
  if(indoors())return;
  const s=areaAt(walker.x,walker.z);
  if((scene?.id??null)!==(s?.id??null)){scene=s;sceneBadge.textContent=title(scene);$('cameraHint').textContent=title(scene)+' · follow the trail';}
 }
 function outdoorCam(x,z,y){
  if(indoors())return cam(x,z,y);
  const s=areaAt(x,z);
  if(s)return !laneAt(x,z)&&hard(tile(s,x,z),false)&&y<areaHeight(s,x,z)+1.22;
  const h=walkWorld.height(x,z);return (h!==null&&y+.50<h+.18)||walkWorld.hit(x,z,y);
 }
 const trailStart=(t,id)=>{
  const s=areaScenes.find(a=>a.id===id);
  const p={...(t.r.a===id?t.a.p:t.b.p)};
  if(s)p.y=areaHeight(s,p.x,p.z);
  return {s:s??null,p,heading:Math.atan2(t.cross==='x'?(t.r.a===id?-t.sign:t.sign):0,t.cross==='z'?(t.r.a===id?-t.sign:t.sign):0)};
 };
 function openTrail(id){
  const t=tracks.find(t=>t.r.id===id);if(!t)return false;
  const {s,p,heading}=trailStart(t,t.r.a);return set(s,p,heading);
 }
