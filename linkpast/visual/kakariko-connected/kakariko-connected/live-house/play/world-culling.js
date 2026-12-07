// One static packed GPU buffer per sector. The extra ranges are only draw
// addresses, so camera motion can never unload, rebuild or fetch geometry.
function buildCullMesh(v,groundCount,ox,oz){
 const stride=30,total=v.length/30,totalVertices=v.length/10;
 const bins=Array.from({length:64},(_,i)=>({count:0,start:0,at:0,pass:i>>4,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],occluder:null,area:0}));
 const refs=new Uint8Array(total),flip=new Uint8Array(total);
 const closedFace=m=>m<2.5||m>=8.5&&m<=9.5||m===11||m===14||m===15||m===32||m===34;
 for(let t=0,i=0;t<total;t++,i+=stride){
  const u=(v[i]+v[i+10]+v[i+20])/3,z=(v[i+2]+v[i+12]+v[i+22])/3;
  const x=Math.min(3,Math.max(0,Math.floor((u-ox)/8))),j=Math.min(3,Math.max(0,Math.floor((z-oz)/8)));
  const m=v[i+6],y=v[i+8],floor=i<groundCount*10;
  const ax=v[i+10]-v[i],ay=v[i+11]-v[i+1],az=v[i+12]-v[i+2];
  const bx=v[i+20]-v[i],by=v[i+21]-v[i+1],bz=v[i+22]-v[i+2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
  // Only upward, opaque ground has a verified invisible back. Keep water,
  // deferred walls, foliage, NPCs, and thin panels double-sided.
  const backs=floor&&y>.9&&v[i+18]>.9&&v[i+28]>.9&&Math.abs(ny)>1e-7&&closedFace(m);
  if(backs&&ny<0)flip[t]=1;
  const pass=floor?(backs?1:0):m>=64?3:2;
  const g=bins[refs[t]=pass*16+j*4+x];
  g.count+=3;
  for(let k=0;k<3;k++)for(let n=i+k;n<i+stride;n+=10){
   const a=v[n];if(a<g.lo[k])g.lo[k]=a;if(a>g.hi[k])g.hi[k]=a;
  }
  // Conservative occluder: one actual opaque stone or timber wall triangle,
  // not a bounding box that could hide the open space inside a doorway.
  if(!floor&&pass===2&&(m===45||m===46||m===5||m===7)&&Math.abs(y)<.30){
   const area=nx*nx+ny*ny+nz*nz;
   if(area>g.area&&area>=4){
    g.area=area;g.occluder=[v.slice(i,i+3),v.slice(i+10,i+13),v.slice(i+20,i+23)];
   }
  }
 }
 let at=0;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const groups=bins.filter(g=>g.count);
 for(const g of groups){
  g.at=g.start=at;at+=g.count;
  for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],g.lo[k]);hi[k]=Math.max(hi[k],g.hi[k]);}
  g.box=[g.lo,g.hi];
 }
 const bytes=new ArrayBuffer(totalVertices*24),f=new Float32Array(bytes),rgb=new Uint8Array(bytes),n=new Int8Array(bytes);
 for(let t=0,i=0;t<total;t++,i+=stride){
  const g=bins[refs[t]],dest=g.at;g.at+=3;
  for(let h=0;h<3;h++){
   const k=i+(flip[t]&&h?3-h:h)*10,j=(dest+h)*24,l=j/4;
   f[l]=v[k];f[l+1]=v[k+1];f[l+2]=v[k+2];f[l+4]=v[k+6];
   for(let c=0;c<3;c++){
    rgb[j+12+c]=Math.round(255*Math.max(0,Math.min(1,v[k+3+c])));
    n[j+20+c]=Math.round(127*Math.max(-1,Math.min(1,v[k+7+c])));
   }
  }
 }
 return {bytes,count:totalVertices,groups,box:v.length?[lo,hi]:null};
}
const cullDecor=put=>(p,n,c,k=0)=>put(p,n,c,k+64);

function worldCullProject(v,view){
 const [x,y,z]=v,dx=x-view.origin[0],dy=y-view.origin[1],dz=z-view.origin[2];
 const dot=a=>a[0]*dx+a[1]*dy+a[2]*dz;
 const depth=-dot(view.b.back);
 if(!view.perspective)return [dot(view.b.right)/view.halfX,dot(view.b.up)/view.halfY,depth];
 if(depth<.15)return null;
 return [dot(view.b.right)/(view.halfX*depth),dot(view.b.up)/(view.halfY*depth),depth];
}
function worldProjectBounds(box,view,extra=.038){
 if(!box)return null;
 const [lo,hi]=box,range=[Infinity,Infinity,-Infinity,-Infinity,Infinity];
 for(let k=0;k<8;k++){
  const v=lo.map((a,i)=>(k&(1<<i))?hi[i]+extra:a-extra),p=worldCullProject(v,view);
  if(!p)return null;
  range[0]=Math.min(range[0],p[0]);range[1]=Math.min(range[1],p[1]);
  range[2]=Math.max(range[2],p[0]);range[3]=Math.max(range[3],p[1]);
  range[4]=Math.min(range[4],p[2]);
 }
 return range;
}
function createWorldDepth(view,triangles){
 if(!view.perspective||!triangles.length)return null;
 const W=44,H=28,sx=x=>(x+1)*W*.5,sy=y=>(y+1)*H*.5;
 const data=new Float32Array(W*H).fill(Infinity);
 const cross=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
 for(const raw of triangles){
  const q=raw.map(v=>worldCullProject(v,view));
  if(q.some(p=>!p)||q.some(p=>p[2]>=view.far))continue;
  const [a,b,c]=q.map(([x,y,d])=>[sx(x),sy(y),d]);
  const signed=cross(a,b,c[0],c[1]);if(Math.abs(signed)<4)continue;
  const s=Math.sign(signed),depth=Math.max(a[2],b[2],c[2])+.045;
  const minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),endX=Math.min(W,Math.floor(Math.max(a[0],b[0],c[0])));
  const minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),endY=Math.min(H,Math.floor(Math.max(a[1],b[1],c[1])));
  for(let j=minY;j<endY;j++)for(let i=minX;i<endX;i++){
   let ok=true;
   for(const [x,y] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){
    if(s*cross(a,b,x,y)<=.025||s*cross(b,c,x,y)<=.025||s*cross(c,a,x,y)<=.025){ok=false;break;}
   }
   if(ok){const k=j*W+i;if(depth<data[k])data[k]=depth;}
  }
 }
 return function occluded(box){
  const r=worldProjectBounds(box,view,.08);if(!r)return false;
  const a=Math.max(0,Math.floor(sx(r[0]))),b=Math.min(W,Math.ceil(sx(r[2])));
  const c=Math.max(0,Math.floor(sy(r[1]))),d=Math.min(H,Math.ceil(sy(r[3])));
  if(a>=b||c>=d)return false;
  for(let j=c;j<d;j++)for(let i=a;i<b;i++)if(data[j*W+i]>=r[4]-.12)return false;
  return true;
 };
}
function worldNearBox(box,view){
 let n=0;
 for(let i=0;i<3;i++){
  const x=view.origin[i],v=Math.max(0,box[0][i]-x,x-box[1][i]);n+=v*v;
 }
 return n;
}
function worldMicroDetail(box,view,width,height){
 if(!view.perspective||!width||!height)return false;
 const r=worldProjectBounds(box,view,.31);if(!r)return false;
 // Bounding radius of a single known meadow flower, not of the entire group.
 // Only decorative geometry with the dedicated tag may use this threshold.
 return Math.max(width/view.halfX,height/view.halfY)*.42/r[4]*.5<.70;
}
function cullingFrame(view,width,height,normal=true){
 return {view,width,height,normal,depth:null,frustumChunks:0,frustumBins:0,occludedBins:0,microBins:0,objectCull:0,drawCalls:0,vertices:0,frontFaceVertices:0,mergedGapVertices:0,multiDrawCalls:0};
}
const worldMultiDraw=new WeakMap();
function cullDrawRuns(gl,groups,frame,pass,debugBaseline){
 let first=0,last=0,current=-1,cull=false,canMerge=true,pending=0,pendingFace=false;
 const maxGap=frame.view?.origin[1]>25?4800:2100;
 if(!debugBaseline&&!worldMultiDraw.has(gl)){
  const ext=gl.getExtension?.('WEBGL_multi_draw');
  worldMultiDraw.set(gl,ext?.multiDrawArraysWEBGL?{ext,firsts:new Int32Array(64),counts:new Int32Array(64)}:null);
 }
 const multi=debugBaseline?null:worldMultiDraw.get(gl);
 function toggle(face){
  if(face===cull)return;
  if(face)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);
  cull=face;
 }
 function issue(){
  if(!pending)return;
  toggle(pendingFace);
  if(pending>1){
   multi.ext.multiDrawArraysWEBGL(gl.TRIANGLES,multi.firsts,0,multi.counts,0,pending);
   frame.multiDrawCalls++;
  }else gl.drawArrays(gl.TRIANGLES,multi.firsts[0],multi.counts[0]);
  frame.drawCalls++;
  pending=0;
 }
 function flush(){
  if(last<=first)return;
  const face=current===1&&!debugBaseline,count=last-first;
  if(multi){
   if(pending&&(face!==pendingFace||pending>=multi.firsts.length))issue();
   pendingFace=face;multi.firsts[pending]=first;multi.counts[pending++]=count;
  }else{
   toggle(face);gl.drawArrays(gl.TRIANGLES,first,count);frame.drawCalls++;
  }
  frame.vertices+=count;
  if(face)frame.frontFaceVertices+=count;
 }
 for(const g of groups){
  const category=g.pass<=1?0:1;
  if(pass!==null&&category!==pass)continue;
  if(!debugBaseline&&frame.view){
   if(!worldBoxVisible(g.box,frame.view)){frame.frustumBins++;continue;}
   if(frame.depth?.(g.box)){frame.occludedBins++;continue;}
   if(g.pass===3&&worldMicroDetail(g.box,frame.view,frame.width,frame.height)){frame.microBins++;canMerge=false;continue;}
  }
  const style=debugBaseline?0:g.pass===1?1:0;
  const gap=g.start-last;
  const merge=!debugBaseline&&canMerge&&gap>0&&gap<=maxGap&&current===style&&last>first;
  if(current!==style||gap!==0&&!merge){
   flush();first=g.start;last=g.start;current=style;
  }else if(merge)frame.mergedGapVertices+=gap;
  last=g.start+g.count;canMerge=true;
 }
 flush();issue();
 if(cull)gl.disable(gl.CULL_FACE);
}
