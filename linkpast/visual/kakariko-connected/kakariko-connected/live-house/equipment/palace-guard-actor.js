// Golden Sentinel, rendered with the existing world shader and rig clips.
import * as T from 'three';
import {GLTFLoader} from '../young/vendor/GLTFLoader.js';

function buildGear(){
 // Palette and proportions are drawn from the approved orthographic gear sheet.
 const silver=0x9e9eb6, bright=0xcfcfe0, shade=0x646378, violet=0x341573, edge=0x513098;
 const steel=[0xd4d4e6,0x9696ab,0x808092,0xbebed1];
 function model(name){
  const root=new T.Group();root.name=name;
  const batches=new Map();
  function tri(color,a,b,c){
   if(!batches.has(color))batches.set(color,[]);
   batches.get(color).push(...a,...b,...c);
  }
  function quad(color,a,b,c,d){tri(color,a,b,c);tri(color,a,c,d);}
  function chunk(color,g,x,y,z){
   const m=g.index?g.toNonIndexed():g;
   const p=m.attributes.position;
   for(let i=0;i<p.count;i+=3)
    tri(color,...[i,i+1,i+2].map(j=>[p.getX(j)+x,p.getY(j)+y,p.getZ(j)+z]));
   if(m!==g)m.dispose();g.dispose();
  }
  function finish(){
   for(const [color,vertices] of batches){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const material=new T.MeshStandardMaterial({color});
    const mesh=new T.Mesh(geo,material);mesh.name=`${name}-${color.toString(16)}`;root.add(mesh);
   }
   return root;
  }
  return {tri,quad,chunk,finish};
 }
 const shield=model('SentinelShield');
 const {quad:sq,tri:st,chunk:sc}=shield;
 const outer=[[-.129,.435],[.129,.435],[.202,.359],[.202,-.336],[.122,-.435],[-.122,-.435],[-.202,-.336],[-.202,.359]].reverse();
 const contour=(scale,z)=>outer.map(([x,y])=>[x*scale,y*scale,z]);
 const rear=contour(.985,.041),rim=contour(1,.067),lip=contour(.949,.094),inside=contour(.807,.092),field=contour(.79,.074).map(([x,y,z])=>[x,y,z+(.20-Math.abs(x))*.07]);
 for(let i=0;i<outer.length;i++){
  const j=(i+1)%outer.length;
  sq(shade,rim[j],rim[i],rear[i],rear[j]);
  sq(silver,rim[i],rim[j],lip[j],lip[i]);
  sq(i===0||i===4?bright:silver,lip[i],lip[j],inside[j],inside[i]);
  sq(shade,inside[i],inside[j],field[j],field[i]);
  st(0x33204f,[0,0,.041],rear[j],rear[i]);
 }
 // Split the shield face down a real raised spine, matching the reference's two facets.
 const split=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,.108];
 const top=split(field[6],field[7]),bottom=split(field[2],field[3]);
 for(let i=0;i<field.length;i++){
  const j=(i+1)%field.length;const a=field[i],b=field[j];
  const pivot=[0,0,.110],col=a[0]+b[0]<0?violet:0x2d1166;
  if(i===6||i===2){const mid=i===6?top:bottom;st(a[0]<0?violet:0x2d1166,pivot,a,mid);st(b[0]<0?violet:0x2d1166,pivot,mid,b);}
  else st(col,pivot,a,b);
 }
 for(const y of [-.387,.386])for(const x of [-.097,0,.097])sc(silver,new T.IcosahedronGeometry(.025,1).scale(1,1,.6),x,y,.093);
 for(const x of [-.183,.183])for(const y of [-.22,-.018,.19])sc(silver,new T.IcosahedronGeometry(.022,1).scale(1,1,.65),x,y,.092);
 // Two curved leather brackets on the shield's back.
 for(const y of [-.086,.071]){
  for(const x of [-.078,.05])sc(0x52333f,new T.BoxGeometry(.022,.026,.032),x,y,.025);
  sc(0x52333f,new T.BoxGeometry(.143,.028,.018),-.014,y,.013);
 }
 const sword=model('SentinelSword');
 const {quad:wq,tri:wt,chunk:wc}=sword;
 const ring=(w,d,y)=>[[-w,y,0],[0,y,d],[w,y,0],[0,y,-d]];
 const heel=ring(.064,.020,.108),shoulder=ring(.069,.022,.145),end=ring(.061,.015,.605),tip=[0,.733,0];
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  wq(steel[i],heel[i],heel[j],shoulder[j],shoulder[i]);
  wq(steel[i],shoulder[i],shoulder[j],end[j],end[i]);
  wt(steel[i],end[i],end[j],tip);
 }
 // Octagonal grip and a real crossing leather wrap.
 wc(0x331366,new T.CylinderGeometry(.027,.026,.160,8),0,-.012,0);
 for(let i=0;i<9;i++){
  const y=-.085+i*.018;
  wc(i%2?violet:edge,new T.TorusGeometry(.0255,.0034,4,8).rotateX(Math.PI*.43),0,y,0);
 }
 function guardPiece(x,y,angle){
  wc(0x482187,new T.BoxGeometry(.074,.052,.057).rotateZ(angle),x,y,0);
  wc(edge,new T.BoxGeometry(.074,.012,.060).rotateZ(angle),x,y+.029,0);
 }
 wc(violet,new T.BoxGeometry(.162,.060,.070),0,.095,0);
 wc(edge,new T.BoxGeometry(.159,.013,.074),0,.128,0);
 guardPiece(-.101,.084,.25);guardPiece(.101,.084,-.25);
 wc(0x8f5e12,new T.CylinderGeometry(.034,.031,.023,6),0,-.105,0);
 wc(0xc99122,new T.CylinderGeometry(.040,.029,.041,6),0,-.135,0);
 wc(0xe4ad41,new T.CylinderGeometry(.002,.040,.036,6),0,-.174,0);
 return {sword:sword.finish(),shield:shield.finish()};
}

export function rigSentinel(asset){
 const root=asset.scene;
 const skin=[];root.traverse(o=>{if(o.isSkinnedMesh)skin.push(o);});
 const hip=root.getObjectByName('mixamorigHips');
 const clip=name=>asset.animations.find(a=>a.name===name);
 if(skin.length!==1||skin[0].skeleton.bones.length!==58||!hip||!clip('Idle')||!clip('Alert'))
  throw Error('Unexpected Golden Sentinel rig');
 const {sword,shield}=buildGear();
 function bone(name){
  const b=root.getObjectByName('mixamorig'+name);
  if(!b)throw Error('Missing Sentinel equipment bone: '+name);
  return b;
 }
 const right=bone('RightHand'),left=bone('LeftHand');
 const rightMiddle=bone('RightHandMiddle1'),leftMiddle=bone('LeftHandMiddle1');
 const pinky=bone('RightHandPinky1'),thumb=bone('RightHandThumb1');
 right.add(sword);left.add(shield);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const h=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),basis=new T.Matrix4();
 function seat(prop,parent,point,x,y,z){
  prop.position.copy(parent.worldToLocal(point));
  prop.quaternion.copy(parent.getWorldQuaternion(q).invert())
   .multiply(new T.Quaternion().setFromRotationMatrix(basis.makeBasis(x,y,z)));
  // Imported bones include a scale transform; compensate for it at the socket.
  prop.scale.setScalar(1/parent.getWorldScale(a).x);
 }
 const mix=new T.AnimationMixer(root);
 const idle=mix.clipAction(clip('Idle')).play(),alert=mix.clipAction(clip('Alert')).play();
 function pose(t,watching){
  idle.enabled=true;alert.enabled=true;
  idle.setEffectiveWeight(watching?0:1);alert.setEffectiveWeight(watching?1:0);
  mix.setTime(t);root.updateMatrixWorld(true);
  // The grip is inside the loaded model's palm, and its axis follows the
  // thumb-to-pinky line, with slight outward cant to clear the leg and helm.
  const palm=right.getWorldPosition(a).lerp(rightMiddle.getWorldPosition(b),.72).clone();
  v.copy(thumb.getWorldPosition(b)).sub(pinky.getWorldPosition(c)).normalize();
  v.set(v.x*.23-.43,Math.max(.26,v.y+.24),Math.max(.25,v.z)).normalize();
  n.set(-.16,0,1).addScaledVector(v,-v.dot(c.set(-.16,0,1))).normalize();
  h.crossVectors(v,n).normalize();
  seat(sword,right,palm,h,v,n);
  // Keep the shield visibly upright; a forward-and-outward cant clears the
  // elbow as its parent (the left hand) moves between the two imported clips.
  const grip=left.getWorldPosition(a).lerp(leftMiddle.getWorldPosition(b),.68).clone();
  v.set(.13,.99,-.055).normalize();
  n.set(.91,0,.41);n.addScaledVector(v,-n.dot(v)).normalize();
  h.crossVectors(v,n).normalize();
  seat(shield,left,grip,h,v,n);
  root.updateMatrixWorld(true);
 }
 pose(0,false);
 const center=hip.getWorldPosition(new T.Vector3());
 const bounds=new T.Box3().setFromObject(skin[0],true);
 return {root,skin,hip,center,pose,sword,shield,scale:1.92/(bounds.max.y-bounds.min.y),clips:asset.animations.length};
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
   const color=m.color?.clone();if(color&&!mesh.isSkinnedMesh)color.convertLinearToSRGB();
   const end=group.start+group.count;
   parts.push({mesh,p,n,uv,index,begin:group.start,end,map:upload(m.map),col:color?.toArray()??[1,1,1],at:total,alpha:m.alphaTest??0});
   total+=group.count;
  }
 });
 const bodyTriangles=parts.filter(p=>p.mesh.isSkinnedMesh).reduce((n,p)=>n+p.end-p.begin,0)/3;
 const buf=gl.createBuffer(),data=new Float32Array(total*12);
 const uvLoc=gl.getAttribLocation(program,'ootUv'),on=gl.getUniformLocation(program,'ootMapOn'),tex=gl.getUniformLocation(program,'ootTex'),tp=gl.getUniformLocation(program,'ootAlpha');
 const poses=new Map();
 let last='';
 return {
  rig,bodyTriangles,triangles:total/3,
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
       if(mesh.isSkinnedMesh)bottom=Math.min(bottom,position.y);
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
