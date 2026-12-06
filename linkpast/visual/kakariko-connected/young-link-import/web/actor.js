import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const oot='gPlayerAnim_link_';
const actions={
 roll:[oot+'normal_landing_roll_free'],
 swing:[oot+'fighter_normal_kiru',oot+'fighter_normal_kiru_end'],
 raise:[oot+'normal_defense'],guard:[oot+'normal_defense_wait'],
 lower:[oot+'normal_defense_end'],block:[oot+'normal_defense_hit'],
};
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
 if([...Object.values(clips),...Object.values(actions).flat()].some(n=>!names.has(n)))throw Error('Source movement clips missing');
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
 const S=1.26/(max-min);
 const baseParts=parts.length;
 addTrainingGear(T,parts,skinned[0].skeleton.bones,S);
 for(const entry of parts.slice(baseParts)){entry.start=total;total+=entry.count;}
 const buffer=gl.createBuffer(),data=new Float32Array(total*12),P=new T.Vector3(),N=new T.Vector3(),B=new T.Vector3(),temp=new T.Vector3();
 const coord=gl.getAttribLocation(program,'ootUv'),mapLoc=gl.getUniformLocation(program,'ootTex'),use=gl.getUniformLocation(program,'ootMapOn'),cut=gl.getUniformLocation(program,'ootAlpha');
 const startX=origin.getWorldPosition(B).x,startZ=B.z,FLOOR=.012;
 let active=null,name='',override='',last=0,tick=0,floor=0,held=false,sequence=null,mode='',sequenceId=0,selectedId=-1;
 const retiring=new Map();
 function select(next,once=false,restart=false,fade=.13){
  if(next===name&&!restart)return;
  const src=names.get(next);if(!src)return;
  const a=mix.clipAction(src);
  a.reset().setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.setEffectiveWeight(1).play();
  retiring.delete(a);
  if(active&&active!==a){active.crossFadeTo(a,fade,false);retiring.set(active,fade);}
  name=next;active=a;
 }
 function begin(key,next=[]){
  const list=[...actions[key],...next];mode=key;const entries=list.map(n=>({n,left:names.get(n).duration,id:sequenceId++}));
  sequence={entries};return entries.reduce((t,v)=>t+v.left,0);
 }
 select(clips.idle);
 return {
  animations:source.animations.map(a=>a.name),
  stats:{bones:21,animations:573,triangles:tri,textures:textures.size},
  preview(n){held=false;sequence=null;mode='';override=names.has(n)?n:'';},
  guard(on){if(on===held)return;held=on;override='';begin(on?'raise':'lower');},
  block(){if(held)begin('block');},
  cancelAction(){held=false;sequence=null;mode='';},
  action(key){
   if(held||sequence||!actions[key])return 0;
   override='';return begin(key,key==='guard'?actions.lower:[]);
  },
  draw(clock,{x,y,z,yaw,moving,running,drop}){
   const elapsed=last?Math.min(.10,Math.max(0,clock-last)):0;last=clock;
   if(drop){sequence=null;mode='';}
   const shot=sequence?.entries[0],wanted=override||(drop?clips.drop:shot?.n||(held?actions.guard[0]:clips[moving?(running?'run':'walk'):'idle']));
   const changed=Boolean(shot&&shot.id!==selectedId);
   if(changed)selectedId=shot.id;
   select(wanted,Boolean(shot),changed,shot?Math.min(.09,Math.max(.03,names.get(wanted).duration*.55)):.13);
   const swordActive=mode==='swing'&&!!shot||Boolean(override&&actions.swing.includes(override));
   const shieldActive=held||['raise','lower','guard','block'].includes(mode)&&!!shot||Boolean(override&&Object.values(actions).slice(2).flat().includes(override));
   if(shot){shot.left-=elapsed;if(shot.left<=0){sequence.entries.shift();if(!sequence.entries.length){sequence=null;mode='';}}}
   for(const [old,left] of retiring){if(left<=elapsed){old.stop();retiring.delete(old);}else retiring.set(old,left-elapsed);}

   // Keep the imported clips as authored; remove only X/Z root translation
   // at the bridge so gameplay's accepted walk is the only position source.
   mix.update(elapsed);root.updateMatrixWorld(true);
   origin.getWorldPosition(B);
   const cx=B.x-startX,cz=B.z-startZ;
   const sy=Math.sin(yaw),cy=Math.cos(yaw);floor=Infinity;
   for(const a of parts){
    const {o,p,n,uv,index,count,start,color,bone}=a;
    if((a.gear==='sword'&&!swordActive)||(a.gear==='shield'&&!shieldActive))continue;
    // Skin source vertices once; indices are expanded into one upload below.
    if(!a.skin)a.skin=new Float32Array(p.count*6);
    const b=a.skin;
    for(let i=0,offset=0;i<p.count;i++,offset+=6){
     P.fromBufferAttribute(p,i);N.fromBufferAttribute(n,i).add(P);
     if(bone){P.applyMatrix4(bone.matrixWorld);N.applyMatrix4(bone.matrixWorld).sub(P).normalize();}
     else{o.applyBoneTransform(i,P).applyMatrix4(o.matrixWorld);o.applyBoneTransform(i,N).applyMatrix4(o.matrixWorld).sub(P).normalize();}
     b[offset]=P.x-cx;b[offset+1]=P.y;b[offset+2]=P.z-cz;
     b[offset+3]=N.x;b[offset+4]=N.y;b[offset+5]=N.z;
     if(!bone)floor=Math.min(floor,P.y);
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
    if((a.gear==='sword'&&!swordActive)||(a.gear==='shield'&&!shieldActive)||(!a.bone&&swordActive&&a.o.material.name==='f3dlite_material_039'))continue;
    if(!a.bone&&swordActive&&a.o.material.name==='f3dlite_material.039')continue;
    gl.bindTexture(gl.TEXTURE_2D,a.map);gl.uniform1f(use,a.map?1:0);gl.uniform1f(cut,a.a);
    gl.drawArrays(gl.TRIANGLES,a.start,a.count);
   }
   gl.uniform1f(use,0);gl.disableVertexAttribArray(coord);gl.activeTexture(gl.TEXTURE0);restore();tick++;
   return {clip:name,floor:y,frames:tick};
  }
 };
}

// Original source has a sword hilt on the back bone, but no equipped blade/shield.
// These low-poly practice props are mounted in existing hand-local coordinates.
function addTrainingGear(T,parts,bones,scale){
 const left=bones.find(b=>b.name.includes('LeftHand')),right=bones.find(b=>b.name.includes('RightHand'));
 if(!left||!right)throw Error('Young Link equipment bones missing');
 function material(gear,bone,geometry,color,pos,rotate=null){
  if(rotate)geometry[rotate[0]](rotate[1]);geometry.translate(...pos);
  const p=geometry.attributes.position,n=geometry.attributes.normal,index=geometry.index;
  parts.push({bone,gear,p,n,index,color,count:index?.count??p.count,map:null,a:0});
 }
 const box=(gear,bone,whd,color,p)=>material(gear,bone,new T.BoxGeometry(...whd),color,p);
 const L=(x)=>x/scale;
 box('sword',left,[.48,.19,.14],[.22,.13,.08],[-.13,.25,-.03]);
 box('sword',left,[.12,.19,.62],[.94,.64,.29],[.14,.25,-.03]);
 const blade=new T.BufferGeometry(),x=.18,d=.073,z=.21,end=L(.49),point=end+.42;
 const verts=[[-x,0,z],[0,d,z],[x,0,z],[0,-d,z],[-x*.8,0,end],[0,d,end],[x*.8,0,end],[0,-d,end],[0,0,point]];
 const ix=[];for(let i=0;i<4;i++){const v=(i+1)%4;ix.push(i,v,4+v,i,4+v,4+i,4+i,4+v,8);}
 blade.setIndex(ix);blade.setAttribute('position',new T.BufferAttribute(new Float32Array(verts.flat()),3));blade.computeVertexNormals();
 material('sword',left,blade,[.72,.82,.89],[0,.25,-.03],['rotateY',Math.PI/2]);
 // A domed shield. Local hand +Y runs toward the knuckles; shield front faces local -Z in the source guard pose.
 const face=(radius,offset,color)=>material('shield',right,new T.CylinderGeometry(radius,radius,.115,9),color,[0,.31,-offset],['rotateX',Math.PI/2]);
 face(L(.241),.25,[.75,.65,.43]);face(L(.216),.32,[.37,.22,.11]);
 material('shield',right,new T.SphereGeometry(.27,8,5),[.76,.66,.42],[0,.31,-.365]);
}
