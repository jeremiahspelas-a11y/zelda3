/* Keep the source kneel/raise, fitting the two existing wrists to the item's
   near surface only through the short grasp. Never translate or scale a bone. */
export function pickupReach(T,root,bones){
 const arms=['Left','Right'].map((side,i)=>({
  i,upper:bones.find(b=>new RegExp(side+'shoulderLimb$','i').test(b.name)),
  fore:bones.find(b=>b.name.endsWith(side+'ForearmLimb')),
  hand:bones.find(b=>b.name.endsWith(side+'HandLimb')),
  a:new T.Quaternion(),b:new T.Quaternion()
 }));
 if(arms.some(a=>!a.upper||!a.fore||!a.hand))return {fit(){},restore(){}};
 const pt=()=>new T.Vector3(),sh=pt(),el=pt(),wr=pt(),goal=pt(),dir=pt(),pole=pt(),point=pt(),p=pt(),from=pt(),to=pt();
 const rot=new T.Quaternion(),parent=new T.Quaternion(),delta=new T.Quaternion();
 let changed=false;
 function restore(){
  if(!changed)return;
  for(const a of arms){a.upper.quaternion.copy(a.a);a.fore.quaternion.copy(a.b);}
  changed=false;
 }
 function rotate(a,child,target){
  a.getWorldPosition(p);child.getWorldPosition(from).sub(p).normalize();to.copy(target).sub(p).normalize();
  rot.setFromUnitVectors(from,to);
  a.parent.getWorldQuaternion(parent);
  a.quaternion.premultiply(delta.copy(parent).invert().multiply(rot).multiply(parent));
  root.updateMatrixWorld(true);
 }
 function fit(center,spread,weight){
  if(!center||weight<.001)return;
  for(const a of arms){
   a.a.copy(a.upper.quaternion);a.b.copy(a.fore.quaternion);
   a.upper.getWorldPosition(sh);a.fore.getWorldPosition(el);a.hand.getWorldPosition(wr);
   const lenA=sh.distanceTo(el),lenB=el.distanceTo(wr);
   const side=Math.sign(sh.x-center.x)||((a.i*2)-1);
   goal.set(center.x+side*spread,center.y,center.z).lerp(wr,1-weight);
   dir.copy(goal).sub(sh);
   const d=Math.max(Math.abs(lenA-lenB)+.001,Math.min(dir.length(),lenA+lenB-.001));
   if(d<.001)continue;
   dir.normalize();goal.copy(sh).addScaledVector(dir,d);
   pole.copy(el).sub(sh).addScaledVector(dir,-pole.dot(dir));
   if(pole.lengthSq()<1e-7)pole.set(side,-.11,0).addScaledVector(dir,-(side*dir.x-.11*dir.y));
   pole.normalize();
   const along=(lenA*lenA-lenB*lenB+d*d)/(2*d);
   point.copy(sh).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,lenA*lenA-along*along)));
   rotate(a.upper,a.fore,point);rotate(a.fore,a.hand,goal);
  }
  changed=true;
 }
 return {fit,restore};
}
