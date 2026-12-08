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
 const named=['Hips','LeftArm','LeftForeArm','LeftHand','LeftHandMiddle1','RightArm','RightForeArm','RightHand'];
 if(asset.animations.length!==15||skin.length!==1||skin[0].skeleton.bones.length!==66||named.some(n=>!bone(n)))throw Error('Unexpected uncle rig');
 const paw=sword.getObjectByName('SwordGrip'),strap=shield.getObjectByName('ShieldForearm');
 if(!paw||!strap)throw Error('Equipment sockets missing');
 const mix=new T.AnimationMixer(root),clip=asset.animations.find(x=>x.name==='Idle_4');
 if(!clip)throw Error('Missing original standing animation');
 mix.clipAction(clip).play();
 // Establish a guarded but relaxed stance over the imported standing clip. The
 // shoulder and elbow lengths and the original skinned hands remain intact.
 function aim(n,child,direction){
  const a=bone(n),b=bone(child),parent=a.parent.getWorldQuaternion(new T.Quaternion());
  const world=a.getWorldQuaternion(new T.Quaternion());
  const forward=b.getWorldPosition(new T.Vector3()).sub(a.getWorldPosition(new T.Vector3())).normalize();
  const turn=new T.Quaternion().setFromUnitVectors(forward,worldVector(direction).normalize());
  a.quaternion.copy(parent.invert().multiply(turn.multiply(world)));root.updateMatrixWorld(true);
 }
 function pose(t){
  mix.setTime(t%clip.duration);root.updateMatrixWorld(true);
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
 const swordPose=new T.Quaternion().setFromUnitVectors(worldVector([0,1,0]),direction);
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
 pose(0);
 return {root,skin,bone,sword:paw,shield:strap,pose,clip:clip.name,clips:asset.animations.length};
}

export async function importUncle(gl,program,attr,restore){
 const loader=new GLTFLoader(),load=name=>loader.loadAsync(new URL(name,import.meta.url).href);
 const [asset,sword,shield]=await Promise.all(['guardian-game.glb','uncle-sword.glb','uncle-shield.glb'].map(load));
 const rig=rigUncle(asset,sword.scene,shield.scene),parts=[],maps=new Map();
 const position=new T.Vector3(),normal=new T.Vector3(),rootPos=new T.Vector3(),v=new T.Vector3();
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
   parts.push({mesh,p,n,uv,index,src,begin:group.start,end,map:upload(m.map),col:m.color?.toArray()??[1,1,1],at:total,alpha:m.alphaTest??0});
   total+=group.count;
  }
 });
 const buf=gl.createBuffer(),data=new Float32Array(total*12);
 const uvLoc=gl.getAttribLocation(program,'ootUv'),on=gl.getUniformLocation(program,'ootMapOn'),tex=gl.getUniformLocation(program,'ootTex'),tp=gl.getUniformLocation(program,'ootAlpha');
 let last='';
 return {
  rig,triangles:total/3,
  draw(time,spot){
   const key=[Math.floor(time*15),spot.x,spot.y,spot.z,spot.yaw].join(':');
   if(key!==last){
    last=key;rig.pose(Math.floor(time*15)/15);rig.bone('Hips').getWorldPosition(rootPos);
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
      data[k]=spot.x+S*(src[a]*cos+src[a+2]*sin);data[k+1]=spot.y+.009+S*(src[a+1]-bottom);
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
    gl.bindTexture(gl.TEXTURE_2D,a.map);gl.uniform1f(on,a.map?1:0);gl.uniform1f(tp,a.alpha);
    gl.drawArrays(gl.TRIANGLES,a.at,a.end-a.begin);
   }
   gl.uniform1f(on,0);gl.disableVertexAttribArray(uvLoc);gl.activeTexture(gl.TEXTURE0);restore();
  }
 };
}
