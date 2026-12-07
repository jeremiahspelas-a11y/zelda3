// Grounded cuts preserve authored upper-body arcs and contact time. Legs use
// source N64 locomotion under the existing collision-resolved displacement.
const mobileCuts=new Set(['slashRight','slashLeft','overhead','thrust','rightFinish','leftFinish','overheadFinish','thrustFinish','swing']);
function movingSwordPace(mode,shot){
 if(mode==='propLift'||mode==='propThrow')return 0;
 if(!shot)return 1;
 if(mobileCuts.has(mode)){
  // Allow movement throughout the cut, easing toward ordinary combat pace during recovery.
  const t=shot.recovery?Math.min(1,shot.time/.18):0;
  return .64+.36*t*t*(3-2*t);
 }
 if(mode==='spinCut'){
  const t=shot.recovery?Math.min(1,shot.time/.18):0;
  return t*t*(3-2*t);
 }
 return 1;
}
function swordGaitWeights(dx,dz,yaw){
 const s=Math.sin(yaw),c=Math.cos(yaw),side=dx*c-dz*s,front=dx*s+dz*c;
 const total=Math.abs(side)+Math.abs(front);
 return total?[Math.max(0,front)/total,Math.max(0,-front)/total,Math.max(0,-side)/total,Math.max(0,side)/total]:[1,0,0,0];
}
function movingSwordLayer(T,bones,names,gaits){
 const legs=bones.filter(b=>/(?:Thigh|Shin|Foot)Limb$/.test(b.name));
 if(legs.length!==6)throw Error('Missing original attack gait leg joints');
 const samples=gaits.map(name=>{
  const clip=names.get(name);
  return legs.map(b=>{
   const t=clip?.tracks.find(t=>t.name===b.name+'.quaternion');
   if(!t)throw Error('Missing original gait rotation: '+name+' / '+b.name);
   return {interp:t.createInterpolant(),duration:clip.duration};
  });
 });
 const previous=legs.map(()=>new T.Quaternion());
 const p={x:NaN,z:NaN};const q=new T.Quaternion(),target=new T.Quaternion();
 let amount=0,phase=0,weights=[1,0,0,0],applied=false;
 return {
  restore(){
   if(!applied)return;
   for(let i=0;i<legs.length;i++)legs[i].quaternion.copy(previous[i]);
   applied=false;
  },
  update({x,z,yaw,dt,moving,active,disabled}){
   const ready=Number.isFinite(p.x),dx=ready?x-p.x:0,dz=ready?z-p.z:0,d=Math.hypot(dx,dz);
   p.x=x;p.z=z;
   if(disabled||!ready||d>.62){amount=0;phase=0;weights=[1,0,0,0];return;}
   const step=d>.0004&&moving, smoothing=Math.min(1,dt*18);
   amount+=(Number(active&&step)*.91-amount)*smoothing;
   if(step){
    const want=swordGaitWeights(dx,dz,yaw);
    for(let k=0;k<4;k++)weights[k]+=(want[k]-weights[k])*Math.min(1,dt*24);
    // One normalized source cycle per traveled gait stride; no ticking against a wall.
    phase=(phase+d/(weights[0]*.78+weights[1]*.70+(weights[2]+weights[3])*.63))%1;
   }
   if(amount<.004)return;
   for(let i=0;i<legs.length;i++){
    const bone=legs[i];previous[i].copy(bone.quaternion);let accumulated=0;
    for(let k=0;k<samples.length;k++){
     const w=weights[k];if(w<.001)continue;
     const {interp,duration}=samples[k][i];
     q.fromArray(interp.evaluate(phase*duration));
     if(!accumulated)target.copy(q);else target.slerp(q,w/(accumulated+w));
     accumulated+=w;
    }
    if(accumulated)bone.quaternion.slerp(target,amount);
   }
   applied=true;
  }
 };
}
