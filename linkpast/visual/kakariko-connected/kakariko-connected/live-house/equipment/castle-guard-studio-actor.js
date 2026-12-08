// Golden Sentinel, rendered with the existing world shader and rig clips.
import * as T from 'three';
import {SOLDIER_FIT} from '../connected-village/young/shield-surfaces.js';
export function rigSentinel(asset,gearBuilder){
 const root=asset.scene;
 const skin=[];root.traverse(o=>{if(o.isSkinnedMesh)skin.push(o);});
 const hip=root.getObjectByName('mixamorigHips');
 const clip=name=>asset.animations.find(a=>a.name===name);
 if(skin.length!==1||skin[0].skeleton.bones.length!==58||!hip||!clip('Idle')||!clip('Alert'))
  throw Error('Unexpected Golden Sentinel rig');
 const {sword,shield}=gearBuilder();
 function bone(name){
  const b=root.getObjectByName('mixamorig'+name);
  if(!b)throw Error('Missing Sentinel equipment bone: '+name);
  return b;
 }
 const right=bone('RightHand'),left=bone('LeftHand');
 const rightMiddle=bone('RightHandMiddle1');
 const pinky=bone('RightHandPinky1'),thumb=bone('RightHandThumb1');
 const fitted=shield.userData.forearmShield===true;
 const forearm=fitted?bone('LeftForeArm'):null;
 right.add(sword);(forearm??left).add(shield);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const armQ=new T.Quaternion(),h=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),basis=new T.Matrix4();
 function seat(prop,parent,point,x,y,z){
  prop.position.copy(parent.worldToLocal(point));
  prop.quaternion.copy(parent.getWorldQuaternion(q).invert())
   .multiply(new T.Quaternion().setFromRotationMatrix(basis.makeBasis(x,y,z)));
  // Imported bones include a scale transform; compensate for it at the socket.
  prop.scale.setScalar(1/parent.getWorldScale(a).x);
 }
 const mix=new T.AnimationMixer(root);
 const idle=mix.clipAction(clip('Idle')).play(),alert=mix.clipAction(clip('Alert')).play();
 function pose(t,watching,studioClip){
  if(studioClip){
   const active=mix.clipAction(clip(studioClip));active.enabled=true;active.setEffectiveWeight(1).play();
   for(const a of asset.animations)if(a.name!==studioClip)mix.existingAction(a)?.stop();
  }else{
   idle.enabled=true;alert.enabled=true;
   idle.setEffectiveWeight(watching?0:1);alert.setEffectiveWeight(watching?1:0);
  }
  mix.setTime(t);root.updateMatrixWorld(true);
  // The grip is inside the loaded model's palm, and its axis follows the
  // thumb-to-pinky line, with slight outward cant to clear the leg and helm.
  const palm=right.getWorldPosition(a).lerp(rightMiddle.getWorldPosition(b),.72).clone();
  v.copy(thumb.getWorldPosition(b)).sub(pinky.getWorldPosition(c)).normalize();
  v.set(v.x*.23-.43,Math.max(.26,v.y+.24),Math.max(.25,v.z)).normalize();
  n.set(-.16,0,1).addScaledVector(v,-v.dot(c.set(-.16,0,1))).normalize();
  h.crossVectors(v,n).normalize();
  seat(sword,right,palm,h,v,n);
  if(fitted){
   const elbow=forearm.getWorldPosition(new T.Vector3()),wrist=left.getWorldPosition(new T.Vector3());
   h.copy(elbow).sub(wrist).normalize();
   // Carry both loop openings normal to the arm. Follow its twist, not the hand's.
   n.set(-.68,0,-.73).applyQuaternion(forearm.getWorldQuaternion(armQ));
   n.addScaledVector(h,-n.dot(h)).normalize();v.crossVectors(n,h).normalize();
   const center=elbow.lerp(wrist,.51).addScaledVector(n,-SOLDIER_FIT.centerZ);
   seat(shield,forearm,center,h,v,n);
  }
  root.updateMatrixWorld(true);
 }
 pose(0,false);
 const center=hip.getWorldPosition(new T.Vector3());
 const bounds=new T.Box3().setFromObject(skin[0],true);
 return {root,skin,hip,center,pose,sword,shield,scale:1.92/(bounds.max.y-bounds.min.y),clips:asset.animations.length};
}
