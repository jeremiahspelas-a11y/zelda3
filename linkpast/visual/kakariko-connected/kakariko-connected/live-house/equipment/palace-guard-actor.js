// Golden Sentinel, rendered with the existing world shader and rig clips.
import * as T from 'three';
import {GLTFLoader} from '../young/vendor/GLTFLoader.js';

export function rigSentinel(asset){
 const root=asset.scene;
 const skin=[];root.traverse(o=>{if(o.isSkinnedMesh)skin.push(o);});
 const hip=root.getObjectByName('mixamorigHips');
 const clip=name=>asset.animations.find(a=>a.name===name);
 if(skin.length!==1||skin[0].skeleton.bones.length!==58||!hip||!clip('Idle')||!clip('Alert'))
  throw Error('Unexpected Golden Sentinel rig');
 const mix=new T.AnimationMixer(root);
 const idle=mix.clipAction(clip('Idle')).play(),alert=mix.clipAction(clip('Alert')).play();
 function pose(t,watching){
  idle.enabled=true;alert.enabled=true;
  idle.setEffectiveWeight(watching?0:1);alert.setEffectiveWeight(watching?1:0);
  mix.setTime(t);root.updateMatrixWorld(true);
 }
 pose(0,false);
 const center=hip.getWorldPosition(new T.Vector3());
 const bounds=new T.Box3().setFromObject(root,true);
 return {root,skin,hip,center,pose,scale:1.92/(bounds.max.y-bounds.min.y),clips:asset.animations.length};
}

export async function importPalaceGuard(gl,program,attr,restore){
 const loader=new GLTFLoader();
 const asset=await loader.loadAsync(new URL('golden-sentinel-mobile.glb',import.meta.url).href);
 const rig=rigSentinel(asset),parts=[],maps=new Map();
 const position=new T.Vector3(),normal=new T.Vector3();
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
  if(!p||!n)throw Error('Missing Sentinel mesh attributes');
  const count=index?.count??p.count;
  for(const group of Array.isArray(mesh.material)?groups:[{start:0,count,materialIndex:0}]){
   const m=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
   const end=group.start+group.count;
   parts.push({mesh,p,n,uv,index,begin:group.start,end,map:upload(m.map),col:m.color?.toArray()??[1,1,1],at:total,alpha:m.alphaTest??0});
   total+=group.count;
  }
 });
 const buf=gl.createBuffer(),data=new Float32Array(total*12);
 const uvLoc=gl.getAttribLocation(program,'ootUv'),on=gl.getUniformLocation(program,'ootMapOn'),tex=gl.getUniformLocation(program,'ootTex'),tp=gl.getUniformLocation(program,'ootAlpha');
 const poses=new Map();
 let last='';
 return {
  rig,triangles:total/3,
  draw(time,spot){
   const tick=Math.floor(time*15);
   const poseKey=spot.alert?'alert':'idle';
   const key=[tick,poseKey,spot.x,spot.y,spot.z,spot.yaw].join(':');
   if(key!==last){
    last=key;
    let sample=poses.get(poseKey);
    if(sample?.tick!==tick){
     rig.pose(tick/15,spot.alert);
     let bottom=Infinity;
     const buffers=new Map();
     for(const {mesh,p,n} of parts){
      if(buffers.has(mesh))continue;
      const src=new Float32Array(p.count*6);buffers.set(mesh,src);
      for(let i=0,j=0;i<p.count;i++,j+=6){
       position.fromBufferAttribute(p,i);normal.fromBufferAttribute(n,i).add(position);
       if(mesh.isSkinnedMesh){mesh.applyBoneTransform(i,position);mesh.applyBoneTransform(i,normal);}
       position.applyMatrix4(mesh.matrixWorld);normal.applyMatrix4(mesh.matrixWorld).sub(position).normalize();
       src[j]=position.x-rig.center.x;src[j+1]=position.y;src[j+2]=position.z-rig.center.z;
       src[j+3]=normal.x;src[j+4]=normal.y;src[j+5]=normal.z;
       bottom=Math.min(bottom,position.y);
      }
     }
     sample={tick,bottom,buffers};poses.set(poseKey,sample);
    }
    const sin=Math.sin(spot.yaw),cos=Math.cos(spot.yaw),S=rig.scale;
    const bottom=sample.bottom;
    for(const {mesh,index,uv,begin,end,at,col} of parts){
     const src=sample.buffers.get(mesh);
     for(let i=begin,k=at*12;i<end;i++,k+=12){
      const j=index?index.getX(i):i,a=j*6;
      data[k]=spot.x+S*(src[a]*cos+src[a+2]*sin);data[k+1]=spot.y+.009+S*(src[a+1]-bottom);
      data[k+2]=spot.z+S*(src[a+2]*cos-src[a]*sin);
      data.set(col,k+3);data[k+6]=0;
      data[k+7]=src[a+3]*cos+src[a+5]*sin;data[k+8]=src[a+4];data[k+9]=src[a+5]*cos-src[a+3]*sin;
      data[k+10]=uv?.getX(j)??0;data[k+11]=uv?.getY(j)??0;
     }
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
