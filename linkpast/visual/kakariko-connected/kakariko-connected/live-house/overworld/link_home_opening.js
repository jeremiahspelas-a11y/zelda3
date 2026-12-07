// Room 260, new-file prologue. ROM references: Uncle_AtHouse and LinkState_Sleeping.
// Timeline is a presentation adapter; the existing save and free-roam entry are not reset.
const openingSmooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function linkOpeningLayout(room,plan){
 const b=plan.sources.find(s=>s.kind==='bed'),surface=room.y+.006;
 const x=b.l+(b.r-b.l)*.34,z=b.n+(b.f-b.n)*.53;
 const footX=b.r+.31;
 for(const dz of [0,.18,-.18,.36,-.36]){
  const floor={x:footX,y:room.y,z:z+dz};
  if(footX<plan.R-.19&&!linkHomeFloorBlocked(room,floor.x,floor.z,.151)){
   return {b,x,z,surface,bedY:surface+.345*b.sy,floor,
    eye:{x:Math.min(plan.R-.2,b.r+1.73),y:room.y+1.71,z:Math.min(plan.F-.12,z+1.37)}};
  }
 }
 return null;
}
function makeLinkOpening(layout,copy){
 let stage=0,at=0,page=0;
 const pages=copy[0].pages?.length?copy[0].pages:[copy[0].text];
 const embarkMs=(64+224)*1000/60; // Original Uncle_LeaveHouse_Delay, in NTSC frames.
 const {x,z,bedY,floor}=layout;
 return {
  get stage(){return stage;},
  get active(){return stage<5;},
  get cue(){return stage===0?0:3;},
  next(now){
   if(stage===0&&page+1<pages.length){page++;return true;}
   if(stage===0||stage===1||stage===3){stage++;at=now;return true;}
   return false;
  },
  sample(now){
   const elapsed=Math.max(0,now-at);
   const prop=stage===0?0:stage===1?openingSmooth(elapsed/600):1;
   const rising=stage===4?openingSmooth(elapsed/890):0;
   const side=openingSmooth((rising-.21)/.61);
   const up=openingSmooth((rising-.03)/.89);
   const breath=(Math.sin(now*.003)+1)*.008;
   const pose={x:x+(floor.x-x)*side,y:bedY+.102+.03*prop-(bedY+.132-floor.y)*up,
      z:z+(floor.z-z)*side,tilt:(-Math.PI*.50+.16*prop)*(1-up),rise:rising,breath,prop};
   if(stage===2&&elapsed>=embarkMs){stage=3;at=now;}
   if(stage===4&&elapsed>=890){stage=5;at=now;}
   const cards=[{...copy[0],text:pages[page]},copy[1],{speaker:'',text:'His uncle leaves.'},{speaker:'',text:''},{speaker:'',text:''}];
   const labels=['Continue','Continue','','Get out of bed',''];
   return {stage,page,pose,card:cards[stage]??null,label:labels[stage]??'',elapsed};
  }
 };
}
function openingQuilt(layout,pose){
 const {b,x,bedY}=layout,v=[],cols=14,rows=15;
 const top=b.n+.435*b.sz,foot=b.f-.052*b.sz,left=b.l+.014,right=b.r-.014;
 const settle=1-openingSmooth(pose.rise*1.7);
 const point=(i,j)=>{
  const U=i/cols,V=j/rows, X=left+(right-left)*U,Z=top+(foot-top)*V;
  const a=(X-x)/.381,taper=openingSmooth(V/.146)*openingSmooth((1-V)/.13),crest=Math.exp(-Math.pow(a,4))*(1-.23*V);
  const side=Math.pow(Math.abs(U-.50)*2,11)*.031;
  const wrinkle=.009*Math.cos(U*37+V*12)*Math.sin(Math.PI*V);
  const trunk=.272+.035*pose.prop+.015*Math.sin(Math.PI*V)+pose.breath;
  const h=bedY+.051+settle*(.011+crest*trunk*taper+wrinkle-side);
  return [X,h,Z];
 };
 const verts=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>{
  const p=point(i,j),u=point(Math.min(i+1,cols),j),l=point(Math.max(i-1,0),j);
  const n=point(i,Math.max(0,j-1)),f=point(i,Math.min(rows,j+1));
  const dx=(u[1]-l[1])/(u[0]-l[0]),dz=(f[1]-n[1])/(f[2]-n[2]),k=Math.hypot(dx,1,dz);
  return {p,N:[-dx/k,1/k,-dz/k]};
 }));
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=verts[j][i],b=verts[j+1][i],c=verts[j+1][i+1],d=verts[j][i+1];
  const col=j===0?[.80,.69,.66]:j%5===2?[.738,.594,.573]:[.755,.610,.584];
  for(const {p,N} of [a,b,c,a,c,d])v.push(...p,...col,63,...N);
 }
 return new Float32Array(v);
}
