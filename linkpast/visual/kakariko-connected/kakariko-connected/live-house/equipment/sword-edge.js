// Reorient only the rendered blade around its existing grip/length axis.
// The imported source bones, timing, and gameplay collision are not modified.
export const BLADE_SOCKET=Object.freeze({y:.235,z:-.025});
const pi=Math.PI,unit=t=>Math.min(1,Math.max(0,t)),smooth=t=>{const x=unit(t);return x*x*(3-2*x);};
const wrap=a=>a-Math.round(a/pi)*pi;
export function prepareSwordEdge(T,root,bones,names,activeNames){
 const profiles=new Map(), mixer=new T.AnimationMixer(root);
 const hand=bones.find(b=>b.name.includes('LeftHand')),origin=bones.find(b=>b.name.includes('RootLimb'));
 if(!hand||!origin)return profiles;
 const tip=new T.Vector3(), rootAt=new T.Vector3(), v=new T.Vector3(), q=new T.Quaternion();
 const pose=bones.map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
 for(const name of new Set(activeNames)){
  if(/pierce/.test(name))continue; // a thrust leads with the point rather than an edge
  const clip=names.get(name);if(!clip?.duration)continue;
  const n=Math.max(13,Math.ceil(clip.duration*120)), frames=[];
  const a=mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();
  for(let i=0;i<=n;i++){
   const t=Math.min(clip.duration-.00001,clip.duration*i/n);
   a.time=t;mixer.update(0);root.updateMatrixWorld(true);
   origin.getWorldPosition(rootAt);
   tip.set(1.8,BLADE_SOCKET.y,BLADE_SOCKET.z).applyMatrix4(hand.matrixWorld).sub(rootAt);
   hand.getWorldQuaternion(q);
   frames.push({tip:tip.clone(),inv:q.clone().invert()});
  }
  const hints=frames.map((f,i)=>{
   const lo=Math.max(0,i-2),hi=Math.min(n,i+2);
   v.subVectors(frames[hi].tip,frames[lo].tip).applyQuaternion(f.inv).multiplyScalar(n/(clip.duration*(hi-lo)));
   return {a:Math.atan2(v.z,v.y),speed:Math.hypot(v.y,v.z),ratio:Math.hypot(v.y,v.z)/Math.max(.01,v.length())};
  });
  const peak=Math.max(...hints.map(h=>h.speed));
  // Select the undirected long edge (the geometry has two edges). Track it
  // continuously modulo pi instead of twisting 180° when a swing reverses.
  let previous=0;
  const teeth=hints.map((h,i)=>{
   const weight=smooth(h.speed/Math.max(.2,peak)*2)*smooth((h.ratio-.13)/.39);
   const next=previous+wrap(h.a-previous);
   if(weight>.12)previous=next;
   return {a:previous,weight};
  });
  const average=teeth.map((h,i)=>{
   const t=i/n, phase=smooth(t/.12)*smooth((1-t)/.14);
   let value=0,w=0;
   for(let k=Math.max(0,i-2);k<=Math.min(n,i+2);k++){
    const ref=teeth[k],r=(3-Math.abs(k-i))*ref.weight;value+=(h.a+wrap(ref.a-h.a))*r;w+=r;
   }
   return (w?value/w:h.a)*h.weight*phase;
  });
  // A native pose can reverse between two samples during the jump windup.
  // Bound visible blade twist from both ends; don't carry roll into recovery.
  const maxStep=16*clip.duration/n;
  for(let i=1;i<=n;i++)average[i]=average[i-1]+Math.max(-maxStep,Math.min(maxStep,average[i]-average[i-1]));
  average[n]=0;
  for(let i=n-1;i>=0;i--)average[i]=average[i+1]+Math.max(-maxStep,Math.min(maxStep,average[i]-average[i+1]));
  profiles.set(name,Object.freeze({duration:clip.duration,roll:average}));
  a.stop();mixer.uncacheAction(clip);
 }
 for(const [b,p,q,s] of pose){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}
 root.updateMatrixWorld(true);return profiles;
}
export function bladeRoll(profiles,name,time){
 const p=profiles.get(name);if(!p)return 0;
 const x=unit(time/p.duration)*(p.roll.length-1),i=Math.floor(x),a=p.roll[i],b=p.roll[i+1]??a;
 return a+(b-a)*(x-i);
}
export function rotateSwordVertex(p,sine,cosine){
 const y=p.y-BLADE_SOCKET.y,z=p.z-BLADE_SOCKET.z;
 p.y=BLADE_SOCKET.y+y*cosine-z*sine;p.z=BLADE_SOCKET.z+y*sine+z*cosine;
 return p;
}
