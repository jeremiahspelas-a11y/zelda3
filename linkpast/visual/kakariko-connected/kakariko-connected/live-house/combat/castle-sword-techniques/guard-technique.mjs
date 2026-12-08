// A presentation layer for the existing game's Sentinel skinned arm.
// Target is relative to hips, not a detached prop. The shoulder/elbow solve
// preserves both segment lengths and uses a stable outward pole.
export function fitSentinelTechnique(T,root,hip,upper,fore,right,thumb,pinky,spine,pose,scale,sign){
 const {kind,stage,progress:u,weight:w}=pose;
 const smooth=q=>q*q*(3-2*q);
 const lerp=(a,b,t)=>a+(b-a)*t;
 const sh=new T.Vector3(),el=new T.Vector3(),wr=new T.Vector3(),pelvis=new T.Vector3();
 const p=new T.Vector3(),e=new T.Vector3(),target=new T.Vector3(),dir=new T.Vector3(),pole=new T.Vector3();
 const from=new T.Vector3(),to=new T.Vector3(),swivel=new T.Quaternion(),parent=new T.Quaternion();
 hip.getWorldPosition(pelvis); upper.getWorldPosition(sh); fore.getWorldPosition(el);right.getWorldPosition(wr);
 let x,y,z,yaw,pitch;
 if(kind==='thrust'){
  const aim=stage==='tell'?1-smooth(u):stage==='swing'?smooth(Math.min(1,u/.55)):1-smooth(u);
  x=lerp(.43,.055,aim); y=lerp(-.03,.23,aim); z=lerp(.01,.77,aim);
  yaw=-lerp(.26,.16,aim)*sign; pitch=lerp(.13,.005,aim);
  // Shift the real shoulder ahead of the waist as the thrust extends.
  // Twist and lean are torso-only, so the original feet stay planted.
  const lean=new T.Quaternion().setFromEuler(new T.Euler(.23*aim*w,-sign*.71*aim*w,0,'YXZ'));
  spine.parent.getWorldQuaternion(parent);
  spine.quaternion.premultiply(parent.clone().invert().multiply(lean).multiply(parent));
  root.updateMatrixWorld(true);
  upper.getWorldPosition(sh);fore.getWorldPosition(el);right.getWorldPosition(wr);
 }else if(kind==='sweep'){
  const across=stage==='tell'?.05*(1-smooth(u)):stage==='swing'?smooth(u):lerp(1,.38,smooth(u));
  x=lerp(.56,-.39,across); y=.25-.13*across; z=.12+Math.sin(Math.PI*across)*.35;
  yaw=lerp(1.46,-1.20,across)*sign; pitch=lerp(.16,-.12,across);
 }else return null;
 target.set(pelvis.x+x*sign/scale,pelvis.y+y/scale,pelvis.z+z/scale).lerp(wr,1-w);
 dir.copy(target).sub(sh);
 const a=sh.distanceTo(el),b=el.distanceTo(wr),d=Math.min(a+b-.012,Math.max(Math.abs(a-b)+.015,dir.length()));
 if(!Number.isFinite(d)||d<.01)return null;
 dir.normalize();target.copy(sh).addScaledVector(dir,d);
 pole.set(sign,-.59,-.19).addScaledVector(dir,-pole.dot(dir)).normalize();
 const pivot=(a*a-b*b+d*d)/(2*d);
 e.copy(sh).addScaledVector(dir,pivot).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-pivot*pivot)));
 function orient(bone,child,point){
  bone.getWorldPosition(p);child.getWorldPosition(from).sub(p).normalize();
  to.copy(point).sub(p).normalize();
  swivel.setFromUnitVectors(from,to);bone.parent.getWorldQuaternion(parent);
  bone.quaternion.premultiply(parent.clone().invert().multiply(swivel).multiply(parent));
  root.updateMatrixWorld(true);
 }
 orient(upper,fore,e);orient(fore,right,target);
 const axis=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 // Match the hand's grip line as well as the prop. Cap the correction so
 // wrist twist cannot flip the hand, even from an unusual imported sample.
 thumb.getWorldPosition(from);pinky.getWorldPosition(to);from.sub(to).normalize();
 swivel.setFromUnitVectors(from,axis);
 const angle=2*Math.acos(Math.min(1,Math.abs(swivel.w)));
 swivel.slerp(new T.Quaternion(),1-w*Math.min(1,1.15/Math.max(.001,angle)));
 right.parent.getWorldQuaternion(parent);
 right.quaternion.premultiply(parent.clone().invert().multiply(swivel).multiply(parent));
 root.updateMatrixWorld(true);
 return axis;
}
