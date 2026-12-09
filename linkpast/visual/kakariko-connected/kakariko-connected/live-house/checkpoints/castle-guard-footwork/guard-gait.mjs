import './guard-tactics.js';
const {footTarget}=globalThis.CastleGuardTactics;

export function makeGuardGait(T,root,hip,bone){
 const legs=['Left','Right'].map((side,i)=>({
  i,thigh:bone(side+'UpLeg'),knee:bone(side+'Leg'),foot:bone(side+'Foot'),
  restore:[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()]
 }));
 const v=()=>new T.Vector3(),q=()=>new T.Quaternion();
 const sh=v(),el=v(),wr=v(),dst=v(),dir=v(),pole=v(),e=v(),a0=v(),b0=v(),neutral=v();
 const oldWorld=q(),parent=q(),rot=q(),local=q();
 let applied=false;
 function reset(){
  if(!applied)return;
  for(const l of legs){l.thigh.quaternion.copy(l.restore[0]);l.knee.quaternion.copy(l.restore[1]);l.foot.quaternion.copy(l.restore[2]);}
  applied=false;
 }
 function aim(bone,child,point){
  bone.getWorldPosition(a0);child.getWorldPosition(b0).sub(a0).normalize();
  dir.copy(point).sub(a0).normalize();
  rot.setFromUnitVectors(b0,dir);bone.parent.getWorldQuaternion(parent);
  bone.quaternion.premultiply(local.copy(parent).invert().multiply(rot).multiply(parent));
  root.updateMatrixWorld(true);
 }
 function apply(feet,scale){
  if(!feet||!['strafe','retreat'].includes(feet.mode)||!(feet.weight>0)||!scale)return;
  for(const l of legs){
   l.restore[0].copy(l.thigh.quaternion);l.restore[1].copy(l.knee.quaternion);l.restore[2].copy(l.foot.quaternion);
   l.foot.getWorldQuaternion(oldWorld);
   l.thigh.getWorldPosition(sh);l.knee.getWorldPosition(el);l.foot.getWorldPosition(wr);
   const a=sh.distanceTo(el),b=el.distanceTo(wr);
   const p=footTarget(feet.distance,feet.stride,l.i*.5,feet.weight);
   // Profile the two existing boots in the model's real units. A small
   // lateral amplitude prevents overlaps on the narrowest stance.
   const side=feet.mode==='strafe';
   dst.copy(wr);
   if(side)dst.x+=p.shift*feet.side/scale;
   else dst.z-=p.shift/scale;
   dst.y+=p.lift/scale;
   neutral.copy(wr).sub(sh).normalize();
   dir.copy(dst).sub(sh);
   const d=Math.min(a+b-.003,Math.max(Math.abs(a-b)+.003,dir.length()));
   dir.normalize();dst.copy(sh).addScaledVector(dir,d);
   // Keep the actual knee bending plane and toe orientation from the rig.
   pole.copy(el).sub(sh).addScaledVector(neutral,-neutral.dot(pole));
   pole.addScaledVector(dir,-pole.dot(dir));
   if(pole.lengthSq()<1e-8)pole.set(0,0,1).addScaledVector(dir,-dir.z);
   pole.normalize();
   const t=(a*a-b*b+d*d)/(2*d);
   e.copy(sh).addScaledVector(dir,t).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-t*t)));
   aim(l.thigh,l.knee,e);aim(l.knee,l.foot,dst);
   l.foot.parent.getWorldQuaternion(parent);
   l.foot.quaternion.copy(parent.invert().multiply(oldWorld));
   root.updateMatrixWorld(true);
  }
  applied=true;
 }
 return {apply,reset};
}
