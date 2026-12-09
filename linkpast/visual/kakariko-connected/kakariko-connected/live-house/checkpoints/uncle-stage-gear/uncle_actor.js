import * as T from 'three';
import {GLTFLoader} from '../young/vendor/GLTFLoader.js';

// Calibrated against the existing cottage arch, with the original
// walking rig, equipped silhouette, uniform proportions and planted feet.
export const UNCLE_WORLD_SCALE=.72;
function worldVector(v){return new T.Vector3(...v);}
export function rigUncle(asset,sword,shield){
 const root=asset.scene;
 const skin=[];root.traverse(o=>{if(o.isSkinnedMesh)skin.push(o);});
 const bone=n=>root.getObjectByName('mixamorig'+n);
 const stagedBones=['Spine',...['Left','Right'].flatMap(s=>['Arm','ForeArm','Hand','UpLeg','Leg','Foot'].map(n=>s+n))];
 const named=['Hips','LeftHandMiddle1',...stagedBones];
 if(asset.animations.length!==15||skin.length!==1||skin[0].skeleton.bones.length!==66||named.some(n=>!bone(n)))throw Error('Unexpected uncle rig');
 const paw=sword.getObjectByName('SwordGrip'),strap=shield.getObjectByName('ShieldForearm');
 if(!paw||!strap)throw Error('Equipment sockets missing');
 const mix=new T.AnimationMixer(root),clip=asset.animations.find(x=>x.name==='Idle_4');
 if(!clip)throw Error('Missing original standing animation');
 const idle=mix.clipAction(clip).play(),walk=mix.clipAction(asset.animations.find(x=>x.name==='Walking'));
 walk.play();
 const collapse=asset.animations.find(x=>x.name==='dying_backwards');
 const down=collapse?mix.clipAction(collapse).play():null;
 // Establish a guarded but relaxed stance over the imported standing clip. The
 // shoulder and elbow lengths and the original skinned hands remain intact.
 function aim(n,child,direction,weight=1){
  const a=bone(n),b=bone(child),parent=a.parent.getWorldQuaternion(new T.Quaternion());
  const world=a.getWorldQuaternion(new T.Quaternion());
  const forward=b.getWorldPosition(new T.Vector3()).sub(a.getWorldPosition(new T.Vector3())).normalize();
  const turn=new T.Quaternion().setFromUnitVectors(forward,worldVector(direction).normalize());
  if(weight<1)turn.copy(new T.Quaternion().slerp(turn,weight));
  a.quaternion.copy(parent.invert().multiply(turn.multiply(world)));root.updateMatrixWorld(true);
 }
 const raw=new Map(stagedBones.map(n=>[bone(n),bone(n).quaternion.clone()]));
 function pose(t,moving=false,weight=1,walkTime=t,fallen=false){
  for(const [b,q] of raw)b.quaternion.copy(q);
  const blend=moving?weight:0;
  idle.setEffectiveWeight(fallen&&down?0:1-blend);walk.setEffectiveWeight(fallen&&down?0:blend);
  if(down){down.setEffectiveWeight(fallen?1:0);down.time=Math.max(.01,collapse.duration-.035);}
  idle.time=t%clip.duration;walk.time=walkTime%walk.getClip().duration;mix.update(0);
  for(const [b,q] of raw)q.copy(b.quaternion);
  root.updateMatrixWorld(true);
  if(fallen&&down)return;
  aim('LeftArm','LeftForeArm',[.41,-.73,-.11]);
  aim('LeftForeArm','LeftHand',[.25,.19,.89]);
  aim('RightArm','RightForeArm',[-.36,-.81,.21]);
  aim('RightForeArm','RightHand',[.66,.30,.48]);
 }
 pose(0);
 const at=(n)=>bone(n).getWorldPosition(new T.Vector3());
 const left=at('LeftHand'),palm=left.clone().lerp(at('LeftHandMiddle1'),.62);
 // The prop's +Y runs through the open curled grip and slopes away from the body.
 const direction=worldVector([.13,.99,.04]).normalize();
 const swordPose=new T.Quaternion().setFromUnitVectors(worldVector([0,1,0]),direction)
  .multiply(new T.Quaternion().setFromAxisAngle(worldVector([0,1,0]),Math.PI*.5));
 // Move the center out of the knuckle line toward the hollow of the hand.
 palm.x-=.028;palm.z+=.028;
 function attach(o,to,p,q,scale){
  root.add(o);o.position.copy(p);o.quaternion.copy(q);o.scale.setScalar(scale);
  root.updateMatrixWorld(true);bone(to).attach(o);
 }
 attach(paw,'LeftHand',palm,swordPose,.88);
 const elbow=at('RightForeArm'),wrist=at('RightHand'),toward=wrist.clone().sub(elbow).normalize();
 const out=worldVector([-.20,.01,1]);
 const upright=out.clone().cross(toward).normalize();
 const face=toward.clone().cross(upright).normalize();
 const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(toward,upright,face));
 // Midpoint between the strap arches follows the forearm instead of the wrist.
 const seat=elbow.clone().lerp(wrist,.53).addScaledVector(face,.045);
 attach(strap,'RightForeArm',seat,orientation,.9);
 const grip=(o)=>({o,parent:o.parent,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()});
 const grips={sword:grip(paw),shield:grip(strap)};
 const clamp=n=>Math.max(0,Math.min(1,n??0));
 const upper=new T.Vector3(0,1,0);
 const frame=new T.Quaternion();
 const point=n=>bone(n).getWorldPosition(new T.Vector3());
 function orient(n,q,weight=1){
  const b=bone(n),local=b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q);
  b.quaternion.slerp(local,weight);root.updateMatrixWorld(true);
 }
 function jointTo(n,child,target){
  aim(n,child,target.clone().sub(point(n)).toArray());
 }
 // Two-segment IK: vary the angle, not limb length. Project the pole
 // perpendicular to the reach axis to preserve a stable elbow/knee plane.
 function limb(a,b,c,target,pole){
  const start=point(a),mid=point(b),end=point(c),axis=target.clone().sub(start);
  const l=start.distanceTo(mid),r=end.distanceTo(mid);
  const d=Math.max(Math.abs(l-r)+1e-4,Math.min(l+r-1e-4,axis.length()));
  if(axis.lengthSq()<1e-8)return;
  axis.normalize();
  const j=(l*l+d*d-r*r)/(2*d),bend=pole.clone().addScaledVector(axis,-pole.dot(axis));
  if(bend.lengthSq()<1e-6)bend.copy(upper).addScaledVector(axis,-axis.y);
  if(bend.lengthSq()<1e-6)bend.set(1,0,0);
  jointTo(a,b,start.clone().addScaledVector(axis,j).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,l*l-j*j))));
  jointTo(b,c,start.clone().addScaledVector(axis,d));
 }
 function restoreGear(){
  for(const {o,parent,p,q,s} of Object.values(grips)){
   if(o.parent!==parent)parent.add(o);
   o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);
  }
  root.updateMatrixWorld(true);
 }
 // Work in the original skeleton coordinates; only the final projection
 // into game world space centers the hips and anchors on the chair/floor.
 function stage(spot,floor){
  restoreGear();
  if(!spot.stage||spot.fallen)return null;
  const {stage}=spot,S=UNCLE_WORLD_SCALE,seated=clamp(stage.seated);
  const hip=point('Hips'),hipFloor=spot.y+.009+S*(hip.y-floor);
  const sitY=(stage.seatY??(spot.y+.29))+.095;
  const baseY=hipFloor+(sitY-hipFloor)*seated;
  frame.setFromAxisAngle(upper,spot.yaw);
  const local=new T.Vector3(),inv=frame.clone().invert();
  const worldToRig=mark=>local.set(mark.x-spot.x,mark.y-baseY,mark.z-spot.z).applyQuaternion(inv).divideScalar(S).add(hip).clone();
  const resting=!spot.moving||seated>0;
  for(const [side,sign] of [['Left',1],['Right',-1]]){
   if(seated>0){
    const f=side+'Foot', foot=point(f);
    const ankle=foot.clone();
    ankle.y=foot.y+(hipFloor-baseY)/S;
    ankle.x+=(hip.x+sign*.14-ankle.x)*seated;
    ankle.z+=(hip.z+.29-ankle.z)*seated;
    const q=bone(f).getWorldQuaternion(new T.Quaternion());
    limb(side+'UpLeg',side+'Leg',f,ankle,worldVector([sign*.16,0,1]));
    orient(f,q);
   }
   const id=side==='Left'?'sword':'shield',mark=stage[id],held=!mark||!!mark.taken;
   if(!held||seated>0){
    const a=side+'Arm',b=side+'ForeArm',c=side+'Hand',hand=point(c);
    if(resting){
     const drop=point('Hips').add(worldVector([sign*.37,.14,.06]));
     const knee=point(side+'Leg').add(worldVector([sign*.06,.12,-.045]));
     const target=drop.lerp(knee,seated*.92);
     limb(a,b,c,hand.clone().lerp(target,held?seated:1),worldVector([sign*.7,-1,-.18]));
    }else{
     aim(a,b,[sign*.30,-.88,.02]);
     aim(b,c,[sign*.08,-.94,.20]);
    }
   }
   if(!mark)continue;
   const reach=clamp(mark.reach),mount=grips[id],{o}=mount;
   const goal=worldToRig(mark);
   const q=new T.Quaternion().setFromAxisAngle(upper,(mark.yaw??spot.yaw)-spot.yaw);
   if(reach>0){
    const a=side+'Arm',b=side+'ForeArm',c=side+'Hand';
    const pos=goal.clone();
    if(id==='sword'){
     const offset=mount.p.clone().multiply(bone(c).getWorldScale(new T.Vector3()));
     const handRot=q.clone().multiply(mount.q.clone().invert());
     pos.sub(offset.applyQuaternion(handRot));
     limb(a,b,c,point(c).lerp(pos,reach),worldVector([sign*.45,-1,-.18]));
     orient(c,handRot,reach);
    }else{
     const fore=bone(b),foreRot=q.clone().multiply(mount.q.clone().invert());
     const gripToElbow=mount.p.clone().multiply(fore.getWorldScale(new T.Vector3())).applyQuaternion(foreRot);
     const elbowToHand=bone(c).position.clone().multiply(fore.getWorldScale(new T.Vector3())).applyQuaternion(foreRot);
     pos.sub(gripToElbow).add(elbowToHand);
     limb(a,b,c,point(c).lerp(pos,reach),worldVector([sign*.65,-1,-.38]));
    }
   }
   if(!held||reach>0){
    const p=o.getWorldPosition(new T.Vector3()),rot=o.getWorldQuaternion(new T.Quaternion()),scale=o.getWorldScale(new T.Vector3());
    const blend=held?reach:1;
    root.add(o);
    o.position.copy(root.worldToLocal(p.lerp(goal,blend)));
    o.quaternion.copy(root.getWorldQuaternion(new T.Quaternion()).invert().multiply(rot.slerp(q,blend)));
    o.scale.copy(scale.divide(root.getWorldScale(new T.Vector3())));
    root.updateMatrixWorld(true);
   }
  }
  if(seated>0 && seated<1){
   // As he rises, lean the torso forward over the planted feet then recover.
   const spine=bone('Spine'), tilt=new T.Quaternion().setFromAxisAngle(worldVector([1,0,0]),.31*Math.sin(Math.PI*seated));
   orient('Spine',tilt.multiply(spine.getWorldQuaternion(new T.Quaternion())));
  }
  return {hip,baseY};
 }
 pose(0);
 return {root,skin,bone,sword:paw,shield:strap,pose,stage,restoreGear,clip:clip.name,clips:asset.animations.length};
}

export async function importUncle(gl,program,attr,restore){
 const loader=new GLTFLoader(),load=name=>loader.loadAsync(new URL(name,import.meta.url).href);
 const [asset,sword,shield]=await Promise.all(['guardian-game.glb','uncle-sword.glb','uncle-shield.glb'].map(load));
 const rig=rigUncle(asset,sword.scene,shield.scene),parts=[],maps=new Map();
 const position=new T.Vector3(),normal=new T.Vector3(),rootPos=new T.Vector3();
 const floorPosition=new T.Vector3();
 function skinFloor(){
  let y=Infinity;
  for(const mesh of rig.skin){
   const p=mesh.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    floorPosition.fromBufferAttribute(p,i);mesh.applyBoneTransform(i,floorPosition);floorPosition.applyMatrix4(mesh.matrixWorld);
    y=Math.min(y,floorPosition.y);
   }
  }
  return y;
 }
 function upload(tex){
  if(!tex?.image)return null;
  if(maps.has(tex))return maps.get(tex);
  const o=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,o);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!tex.flipY);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex.image);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  for(const [k,x] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,x);
  gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);maps.set(tex,o);return o;
 }
 let total=0;
 rig.root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const {attributes,index,groups}=mesh.geometry;const {position:p,normal:n,uv}=attributes;
  if(!p||!n)throw Error('Missing uncle mesh attributes');
  const count=index?.count??p.count,src=new Float32Array(p.count*6);
  for(const group of Array.isArray(mesh.material)?groups:[{start:0,count,materialIndex:0}]){
   const m=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
   const end=group.start+group.count;
   let node=mesh,gear=false;
   while(node){if(node===rig.sword||node===rig.shield){gear=true;break;}node=node.parent;}
   parts.push({mesh,p,n,uv,index,src,gear,begin:group.start,end,map:upload(m.map),col:m.color?.toArray()??[1,1,1],at:total,alpha:m.alphaTest??0});
   total+=group.count;
  }
 });
 const buf=gl.createBuffer(),data=new Float32Array(total*12);
 const uvLoc=gl.getAttribLocation(program,'ootUv'),on=gl.getUniformLocation(program,'ootMapOn'),tex=gl.getUniformLocation(program,'ootTex'),tp=gl.getUniformLocation(program,'ootAlpha');
 let last='';
 return {
  rig,triangles:total/3,
  draw(time,spot){
   const tick=spot.stage?time:Math.floor(time*15)/15;
   const key=[tick,spot.x,spot.y,spot.z,spot.yaw,!!spot.fallen,!!spot.moving,spot.walkMix,spot.walkTime,spot.equipped!==false,JSON.stringify(spot.stage)].join(':');
   if(key!==last){
    last=key;rig.pose(tick,!!spot.moving,spot.walkMix??1,spot.walkTime??time,!!spot.fallen);
    const staged=spot.stage&&!spot.fallen?rig.stage(spot,skinFloor()):(rig.restoreGear(),null);
    rig.bone('Hips').getWorldPosition(rootPos);
    const used=new Set();let bottom=Infinity;
    for(const part of parts){
     const {mesh,p,n,src}=part;if(used.has(mesh))continue;
     used.add(mesh);
     for(let i=0,j=0;i<p.count;i++,j+=6){
      position.fromBufferAttribute(p,i);normal.fromBufferAttribute(n,i).add(position);
      if(mesh.isSkinnedMesh){mesh.applyBoneTransform(i,position);mesh.applyBoneTransform(i,normal);}
      position.applyMatrix4(mesh.matrixWorld);normal.applyMatrix4(mesh.matrixWorld).sub(position).normalize();
      src[j]=position.x-rootPos.x;src[j+1]=position.y;src[j+2]=position.z-rootPos.z;
      src[j+3]=normal.x;src[j+4]=normal.y;src[j+5]=normal.z;if(mesh.isSkinnedMesh)bottom=Math.min(bottom,position.y);
     }
    }
    const sin=Math.sin(spot.yaw),cos=Math.cos(spot.yaw),S=UNCLE_WORLD_SCALE;
    for(const {index,uv,src,begin,end,at,col} of parts)
     for(let i=begin,k=at*12;i<end;i++,k+=12){
      const j=index?index.getX(i):i,a=j*6;
      data[k]=spot.x+S*(src[a]*cos+src[a+2]*sin);data[k+1]=staged?staged.baseY+S*src[a+1]:spot.y+.009+S*(src[a+1]-bottom);
      data[k+2]=spot.z+S*(src[a+2]*cos-src[a]*sin);
      data.set(col,k+3);data[k+6]=0;
      data[k+7]=src[a+3]*cos+src[a+5]*sin;data[k+8]=src[a+4];data[k+9]=src[a+5]*cos-src[a+3]*sin;
      data[k+10]=uv?.getX(j)??0;data[k+11]=uv?.getY(j)??0;
     }
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
   }
   restore();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   for(const [loc,off,n] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,48,off);}
   gl.enableVertexAttribArray(uvLoc);gl.vertexAttribPointer(uvLoc,2,gl.FLOAT,false,48,40);
   gl.activeTexture(gl.TEXTURE7);gl.uniform1i(tex,7);
   for(const a of parts){
    if(a.gear&&spot.equipped===false)continue;
    gl.bindTexture(gl.TEXTURE_2D,a.map);gl.uniform1f(on,a.map?1:0);gl.uniform1f(tp,a.alpha);
    gl.drawArrays(gl.TRIANGLES,a.at,a.end-a.begin);
   }
   gl.uniform1f(on,0);gl.disableVertexAttribArray(uvLoc);gl.activeTexture(gl.TEXTURE0);restore();
  }
 };
}
