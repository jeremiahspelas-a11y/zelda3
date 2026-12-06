import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const actions={roll:'gPlayerAnim_link_normal_landing_roll_free',swing:'gPlayerAnim_link_fighter_normal_kiru',guard:'gPlayerAnim_link_fighter_defense_wait'};
const clips={
 idle:'gPlayerAnim_link_normal_wait_free',
 walk:'gPlayerAnim_link_normal_walk_free',
 run:'gPlayerAnim_link_normal_run_free',
 drop:'gPlayerAnim_link_normal_landing_roll_free',
};
export async function importYoungLink(gl,program,attributes,restore){
 const loader=new GLTFLoader();
 const source=await loader.loadAsync(new URL('oot-22deba2f42229ddd.glb',import.meta.url).href);
 const root=source.scene,skinned=[];
 root.traverse(m=>{if(m.isSkinnedMesh)skinned.push(m);});
 if(!skinned.length||source.animations.length!==573||skinned[0].skeleton.bones.length!==21)throw Error('Unexpected Young Link source');
 root.updateMatrixWorld(true);
 const mix=new T.AnimationMixer(root), names=new Map(source.animations.map(a=>[a.name,a]));
 if(Object.values(clips).some(n=>!names.has(n)))throw Error('Source movement clips missing');
 const origin=skinned[0].skeleton.bones.find(x=>x.name==='bone000_gLinkChildRootLimb');
 const textures=new Map();
 const region=(tex)=>{
  if(!tex||!tex.image)return null;
  if(textures.has(tex))return textures.get(tex);
  const t=gl.createTexture();
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!tex.flipY);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex.image);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  const power=(x)=>x>0&&(x&(x-1))===0, npot=!power(tex.image.width)||!power(tex.image.height);
  const wrap=(v)=>npot?gl.CLAMP_TO_EDGE:v===T.RepeatWrapping?gl.REPEAT:v===T.MirroredRepeatWrapping?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap(tex.wrapS));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap(tex.wrapT));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,tex.magFilter===T.NearestFilter?gl.NEAREST:gl.LINEAR);
  textures.set(tex,t);gl.activeTexture(gl.TEXTURE0);return t;
 };
 let total=0, tri=0, min=Infinity,max=-Infinity;
 const parts=skinned.map(o=>{
  const {attributes,index}=o.geometry, m=o.material, tex=m.map,p=attributes.position,n=attributes.normal;
  const uv=attributes[tex?.channel?'uv'+tex.channel:'uv']??attributes.uv;
  for(let i=0;i<p.count;i++){min=Math.min(min,p.getY(i));max=Math.max(max,p.getY(i));}
  const count=index?.count??p.count,start=total;total+=count;tri+=count/3;
  return {o,p,n,uv,index,count,start,map:region(tex),color:m.color?.toArray()??[1,1,1],a:m.alphaTest??0};
 });
 if(tri!==696||!origin||!Number.isFinite(max-min)||textures.size<10)throw Error('Young Link geometry or textures incomplete');
 const S=1.26/(max-min),buffer=gl.createBuffer(),data=new Float32Array(total*12),P=new T.Vector3(),N=new T.Vector3(),B=new T.Vector3(),temp=new T.Vector3();
 const coord=gl.getAttribLocation(program,'ootUv'),mapLoc=gl.getUniformLocation(program,'ootTex'),use=gl.getUniformLocation(program,'ootMapOn'),cut=gl.getUniformLocation(program,'ootAlpha');
 const startX=origin.getWorldPosition(B).x,startZ=B.z,FLOOR=.012;
 let active=null,name='',override='',last=0,tick=0,floor=0,held=false,oneShot=null;
 function select(next,once=false,restart=false){
  if(next===name&&!restart)return;
  const src=names.get(next);if(!src)return;
  const a=mix.clipAction(src);
  a.reset().setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.setEffectiveWeight(1).play();
  if(active&&active!==a)active.crossFadeTo(a,.13,false);
  name=next;active=a;
 }
 select(clips.idle);
 return {
  animations:source.animations.map(a=>a.name),
  stats:{bones:21,animations:573,triangles:tri,textures:textures.size},
  preview(n){held=false;oneShot=null;override=names.has(n)?n:'';},
  guard(on){held=on;if(on){oneShot=null;override='';}},
  cancelAction(){held=false;oneShot=null;},
  action(key){
   const n=actions[key],src=names.get(n);if(!src)return 0;
   held=false;override='';oneShot={n,left:src.duration,new:true};return src.duration;
  },
  draw(clock,{x,y,z,yaw,moving,running,drop}){
   const elapsed=last?Math.min(.10,Math.max(0,clock-last)):0;last=clock;
   if(drop)oneShot=null;
   const shot=oneShot,wanted=override||(drop?clips.drop:shot?.n||(held?actions.guard:clips[moving?(running?'run':'walk'):'idle']));
   select(wanted,Boolean(shot),Boolean(shot?.new));
   if(shot){shot.new=false;shot.left-=elapsed;if(shot.left<=0)oneShot=null;}

   // Keep the imported clips as authored; remove only X/Z root translation
   // at the bridge so gameplay's accepted walk is the only position source.
   mix.update(elapsed);root.updateMatrixWorld(true);
   origin.getWorldPosition(B);
   const cx=B.x-startX,cz=B.z-startZ;
   const sy=Math.sin(yaw),cy=Math.cos(yaw);floor=Infinity;
   for(const a of parts){
    const {o,p,n,uv,index,count,start,color}=a;
    // Skin source vertices once; indices are expanded into one upload below.
    if(!a.skin)a.skin=new Float32Array(p.count*6);
    const b=a.skin;
    for(let i=0,offset=0;i<p.count;i++,offset+=6){
     P.fromBufferAttribute(p,i);N.fromBufferAttribute(n,i).add(P);
     o.applyBoneTransform(i,P).applyMatrix4(o.matrixWorld);o.applyBoneTransform(i,N).applyMatrix4(o.matrixWorld).sub(P).normalize();
     b[offset]=P.x-cx;b[offset+1]=P.y;b[offset+2]=P.z-cz;
     b[offset+3]=N.x;b[offset+4]=N.y;b[offset+5]=N.z;
     floor=Math.min(floor,P.y);
    }
    for(let j=0;j<count;j++){
     const i=index?index.getX(j):j,k=i*6,t=(start+j)*12;const xx=b[k]*S,zz=b[k+2]*S;
     data[t]=x+xx*cy+zz*sy;data[t+1]=y+b[k+1]*S;data[t+2]=z+zz*cy-xx*sy;
     data[t+3]=color[0];data[t+4]=color[1];data[t+5]=color[2];data[t+6]=0;
     data[t+7]=b[k+3]*cy+b[k+5]*sy;data[t+8]=b[k+4];data[t+9]=b[k+5]*cy-b[k+3]*sy;
     data[t+10]=uv?.getX(i)??0;data[t+11]=uv?.getY(i)??0;
    }
   }
   const shift=FLOOR-floor*S;for(let k=1;k<data.length;k+=12)data[k]+=shift;
   restore();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
   for(const [loc,off,sz] of attributes)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,48,off);}
   gl.enableVertexAttribArray(coord);gl.vertexAttribPointer(coord,2,gl.FLOAT,false,48,40);
   gl.activeTexture(gl.TEXTURE7);gl.uniform1i(mapLoc,7);
   for(const a of parts){
    gl.bindTexture(gl.TEXTURE_2D,a.map);gl.uniform1f(use,a.map?1:0);gl.uniform1f(cut,a.a);
    gl.drawArrays(gl.TRIANGLES,a.start,a.count);
   }
   gl.uniform1f(use,0);gl.disableVertexAttribArray(coord);gl.activeTexture(gl.TEXTURE0);restore();tick++;
   return {clip:name,floor:y,frames:tick};
  }
 };
}
