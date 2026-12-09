// Blend a stable two-bone shield brace over the real animation; keep the
// existing leather loops, collision state, feet and both arm lengths.
export function fitGuardWard(T,root,hip,upper,fore,hand,weight,scale){
 const v=()=>new T.Vector3(), sh=upper.getWorldPosition(v()), el=fore.getWorldPosition(v()), wr=hand.getWorldPosition(v());
 const pelvis=hip.getWorldPosition(v()), side=Math.sign(sh.x-pelvis.x)||1;
 const x=pelvis.x-side*.19/scale,y=sh.y-.26/scale,z=pelvis.z+.48/scale;
 const aim=wr.clone().lerp(v().set(x,y,z),weight),dir=aim.clone().sub(sh);
 const a=sh.distanceTo(el),b=el.distanceTo(wr);
 const d=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,dir.length()));if(!a||!b||d<.001||dir.lengthSq()<1e-8)return;
 dir.normalize();aim.copy(sh).addScaledVector(dir,d);
 const pole=v().set(side,-.33,.32);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
 const u=(d*d+a*a-b*b)/(2*d);
 const pivot=sh.clone().addScaledVector(dir,u).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-u*u)));
 function rotate(parent,child,target){
  const p=parent.getWorldPosition(v()),from=child.getWorldPosition(v()).sub(p).normalize(),to=target.clone().sub(p).normalize();
  const q=new T.Quaternion().setFromUnitVectors(from,to),world=parent.parent.getWorldQuaternion(new T.Quaternion());
  parent.quaternion.premultiply(world.clone().invert().multiply(q).multiply(world));root.updateMatrixWorld(true);
 }
 rotate(upper,fore,pivot);rotate(fore,hand,aim);
}
