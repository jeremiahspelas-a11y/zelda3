// Read the pinned glTF vertex attributes and use Blender's own baked bone matrices.
const linkGameState={asset:null,lastAt:0,blend:0,phase:0};
const linkSkinLoc=gl.getUniformLocation(p,'linkSkin'), linkMatrixLoc=gl.getUniformLocation(p,'linkMatrices[0]'),linkRootLoc=gl.getUniformLocation(p,'linkRoot');
const linkJ=gl.getAttribLocation(p,'jointIndex'),linkW=gl.getAttribLocation(p,'jointWeight');
const linkPose=new Float32Array(12*16);
function loadLinkRig(){
 return Promise.all([fetch('./Link-Kakariko-Preview.glb').then(x=>{if(!x.ok)throw Error('GLB HTTP '+x.status);return x.arrayBuffer();}),fetch('./link-poses.json').then(x=>x.json())])
 .then(([bytes,poses])=>{
  const H=new DataView(bytes),n=H.getUint32(12,true),start=28+n;
  if(H.getUint32(0,true)!==0x46546c67)throw Error('invalid glTF');
  const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
  if(j.meshes.length!==1||j.meshes[0].primitives.length!==1||j.skins[0].joints.length!==12||poses.names.length!==12)throw Error('rig format');
  const q=j.meshes[0].primitives[0],att=q.attributes;
  const read=i=>{
   const a=j.accessors[i], b=j.bufferViews[a.bufferView],d={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],sz={5126:4,5125:4,5123:2,5121:1}[a.componentType];
   const off=start+(a.byteOffset||0)+(b.byteOffset||0),stride=b.byteStride||d*sz;
   const get={5126:'getFloat32',5125:'getUint32',5123:'getUint16',5121:'getUint8'}[a.componentType];
   if(!d||!sz||!get||a.sparse)throw Error('unsupported accessor');
   const den=a.normalized?(sz===1?255:65535):1;
   return Array.from({length:a.count},(_,k)=>Array.from({length:d},(_,i)=>H[get](off+k*stride+i*sz,true)/den));
  };
  const x=read(att.POSITION),v=read(att.NORMAL),c=read(att.COLOR_0),ii=read(att.JOINTS_0),ww=read(att.WEIGHTS_0);
  const ids=read(q.indices).flat();
  if(x.length>65535||ids.some(i=>i>=x.length)||poses.walk.length!==8)throw Error('skin limits');
  const pack=new Float32Array(x.length*18),toSRGB=m=>m<=.0031308?12.92*m:1.055*Math.pow(m,1/2.4)-.055;
  // Select the lowest foot vertices from both sides to keep landing and planted toes at ground level.
  const sole=[-1,1].flatMap(side=>x.map(([px,y],i)=>({i,y,px})).filter(o=>side*o.px>.04&&o.y<.15).sort((u,t)=>u.y-t.y).slice(0,25));
  for(let i=0;i<x.length;i++)pack.set([...x[i],...c[i].slice(0,3).map(toSRGB),0,...v[i],...ii[i],...ww[i]],i*18);
  const vertex=gl.createBuffer(),index=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,pack,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ids),gl.STATIC_DRAW);
  const high=Math.max(...x.map(o=>o[1]));if(Math.abs(high-poses.height)>.006||!sole.length)throw Error('unexpected mesh scale');
  linkGameState.asset={poses,vertex,index,count:ids.length,sole,x,ii,ww,total:poses.frames.reduce((n,f)=>n+f.originalTicks,0)};
  if(cameraMode==='third')$('cameraHint').textContent='Link · ROM-based sculpt and walk · left stick moves';
  window.linkRigVerification={type:'skinned GLB',bones:poses.names.length,triangles:ids.length/3,capHeight:high};dirty=true;
 }).catch(e=>{console.warn('Link model failed',e);window.linkRigVerification={error:String(e)};});
}
loadLinkRig();
function drawRiggedLink(clock){
 const a=linkGameState.asset,dt=linkGameState.lastAt?Math.min(.05,Math.max(0,clock-linkGameState.lastAt)):0;
 linkGameState.lastAt=clock;
 const moving=!!linkMoving&&!walker.drop;
 linkGameState.blend+=(Number(moving)-linkGameState.blend)*Math.min(1,dt*15);
 if(moving)linkGameState.phase=(linkGameState.phase+dt*60*(fastMode?1.34:1))%a.total;
 let tick=linkGameState.phase,k=0;
 for(;k<7&&tick>=a.poses.frames[k].originalTicks;k++)tick-=a.poses.frames[k].originalTicks;
 const u=tick/a.poses.frames[k].originalTicks, A=a.poses.walk[k],B=a.poses.walk[(k+1)%8],w=linkGameState.blend;
 const inAir=!!walker.drop, live=inAir?a.poses.drop:a.poses.idle;
 for(let i=0;i<linkPose.length;i++)linkPose[i]=inAir?live[i]:live[i]*(1-w)+(A[i]*(1-u)+B[i]*u)*w;
 let low=0;
 for(const z of a.sole){const p=a.x[z.i],ind=a.ii[z.i],ws=a.ww[z.i];let y=0;for(let v=0;v<4;v++){const t=ind[v]*16;y+=ws[v]*(linkPose[t+1]*p[0]+linkPose[t+5]*p[1]+linkPose[t+9]*p[2]+linkPose[t+13]);}low=Math.min(low,y);}
 gl.uniform1f(linkSkinLoc,1);gl.uniform4f(linkRootLoc,walker.x,visualHeight(walker)+.014+Math.min(.19,-low),walker.z,linkYaw);gl.uniformMatrix4fv(linkMatrixLoc,false,linkPose);
 gl.bindBuffer(gl.ARRAY_BUFFER,a.vertex);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,a.index);
 for(const [loc,off,size]of attr){if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,72,off);}
 for(const [loc,off]of [[linkJ,40],[linkW,56]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,72,off);}
 gl.drawElements(gl.TRIANGLES,a.count,gl.UNSIGNED_SHORT,0);
 gl.disableVertexAttribArray(linkJ);gl.disableVertexAttribArray(linkW);gl.uniform1f(linkSkinLoc,0);bindMain();
}
