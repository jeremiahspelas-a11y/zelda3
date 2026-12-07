// Maps are baked and uploaded once. The draw pass only culls what the camera cannot see.
function worldMeshBounds(v){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<v.length;i+=10)for(let k=0;k<3;k++){
  const p=v[i+k];if(p<lo[k])lo[k]=p;if(p>hi[k])hi[k]=p;
 }
 return v.length?[lo,hi]:null;
}
function packWorldMesh(v){
 const bytes=new ArrayBuffer(v.length/10*24),f=new Float32Array(bytes);
 const rgb=new Uint8Array(bytes),n=new Int8Array(bytes);
 for(let i=0,j=0;i<v.length;i+=10,j+=24){
  const k=j/4;f[k]=v[i];f[k+1]=v[i+1];f[k+2]=v[i+2];f[k+4]=v[i+6];
  for(let c=0;c<3;c++){
   rgb[j+12+c]=Math.round(255*Math.max(0,Math.min(1,v[i+3+c])));
   n[j+20+c]=Math.round(127*Math.max(-1,Math.min(1,v[i+7+c])));
  }
 }
 return bytes;
}
function bindWorldMesh(gl,attr){
 for(const [loc,off,size] of attr){
  if(loc<0)continue;
  gl.enableVertexAttribArray(loc);
  if(off===12)gl.vertexAttribPointer(loc,size,gl.UNSIGNED_BYTE,true,24,12);
  else if(off===28)gl.vertexAttribPointer(loc,size,gl.BYTE,true,24,20);
  else gl.vertexAttribPointer(loc,size,gl.FLOAT,false,24,off===24?16:0);
 }
}
function worldView(origin,b,halfX,halfY,perspective,far){
 const front=b.back.map(x=>-x),combine=(a,p,q,f)=>a.map((x,i)=>p*x+q*f[i]);
 return {origin,planes:perspective?[
  [front,-.06],[b.back,far],
  [combine(front,halfX,1,b.right),0],[combine(front,halfX,-1,b.right),0],
  [combine(front,halfY,1,b.up),0],[combine(front,halfY,-1,b.up),0]
 ]:[[front,120],[b.back,120],[b.right,halfX],[b.right.map(x=>-x),halfX],[b.up,halfY],[b.up.map(x=>-x),halfY]]};
}
function worldBoxVisible(box,view){
 if(!box||!view)return true;
 const [lo,hi]=box;
 for(const [n,offset] of view.planes){
  let furthest=offset;
  for(let k=0;k<3;k++)furthest+=n[k]*((n[k]>=0?hi[k]+.35:lo[k]-.35)-view.origin[k]);
  if(furthest<0)return false;
 }
 return true;
}
