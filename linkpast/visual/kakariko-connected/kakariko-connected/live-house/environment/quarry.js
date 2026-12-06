 function quarryAt(z,rows=QUARRY){
  if(z<rows[0][0]||z>rows.at(-1)[0])return null;
  let lo=0,hi=rows.length-1;
  while(hi-lo>1){const m=(hi+lo)>>1;if(rows[m][0]>z)hi=m;else lo=m;}
  const a=rows[lo],b=rows[hi],u=(z-a[0])/(b[0]-a[0]);
  return [a[3]+(b[3]-a[3])*u,a[4]+(b[4]-a[4])*u];
 }
 function quarryInterior(x,z){
  if(x<32||x>40)return false;
  const a=quarryAt(z);
  return !!a&&x<a[0]-1e-7;
 }
 function quarryGrade(x,z,y){
  if(x<31.99||x>42)return y;
  const data=quarryAt(z);if(!data)return y;
  const [xR,crest]=data,d=x-xR;
  if(d<-.00001)return HYDRO.surfaces[3]-.26;
  const lip=crest+.022;
  // Infill the former slope outside the crisp drop. Leaving that eroded
  // grade in place would create a moat and a raised ribbon around the rim.
  const cap=y+(lip-y)*(1-smooth(Math.max(0,d)/1.16));
  const grade=lip-.11*Math.max(0,d-2.35);
  const infill=y+(grade-y)*(1-smooth((d-2.4)/1.34));
  return Math.max(cap,infill);
 }
 function emitQuarryGround(s,v,put,mat){
  const zz=Array.from({length:65},(_,i)=>s.oz+i*.5);
  for(const [z] of QUARRY_RENDER)if(z>s.oz&&z<s.oz+32&&!zz.some(a=>Math.abs(a-z)<1e-7))zz.push(z);
  zz.sort((a,b)=>a-b);
  const xx=Array.from({length:65},(_,i)=>s.ox+i*.5);
  if(s.id===34)for(const [u] of SMITHY_MODULE.cliff.toeLine)if(!xx.includes(s.ox+u))xx.push(s.ox+u);
  xx.sort((a,b)=>a-b);
  // Clip against a line in plan, retaining exact intersection vertices.
  function clip(poly,distance){
   const result=[];
   for(let k=0;k<poly.length;k++){
    const p=poly[k],q=poly[(k+1)%poly.length],a=distance(p),b=distance(q);
    if(a>=-1e-9)result.push(p);
    if((a>1e-9&&b< -1e-9)||(a< -1e-9&&b>1e-9)){
     const t=a/(a-b);result.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
    }
   }
   return result;
  }
  function h(x,z,bankSide,stairSide){
   if(s.id===34&&x>=40&&x<=59.25&&z>=10&&z<=16&&bankSide!==undefined)
    return smithyLocalHeight(x,z,bankSide,stairSide)-.022;
   const R=quarryAt(z,QUARRY_RENDER),N=quarryAt(z);
   if(!R||!N)return areaHeight(s,x,z)-.022;
   const d=Math.max(0,x-R[0]),f=1-smooth(d/1.1);
   // Barycentric shoreline clipping follows the visual rim. Warp only the
   // render sample so it picks the same grade as the authoritative dry side.
   return areaHeight(s,x+(N[0]-R[0])*f,z)-.022;
  }
  // Use a one-sided dry-side normal at the lip. Sampling an underwater
  // neighbor gives the turf a dark zig-zag without changing its triangles.
  const dry=(x,z)=>h(Math.max(x,quarryAt(z,QUARRY_RENDER)?.[0]??x),z);
  const cache=new Map();
  function vertex(x,z,bankSide,stairSide){
   const onFace=s.id===34&&Math.abs(z-smithyToeAt(x-s.ox))<1e-8&&smithyFaceWeight(x-s.ox)>0;
   const key=x+'/'+z+(s.id===34?'/'+bankSide+'/'+stairSide:'');
   if(cache.has(key))return cache.get(key);
   // The terrain on each side is flat here. A centered normal probe
   // crossing the height discontinuity makes a fake stepped shadow.
   const insideLip=s.id===34&&smithyFaceWeight(x-s.ox)>.99&&Math.abs(z-smithyToeAt(x-s.ox))<.32;
   const R=quarryAt(z,QUARRY_RENDER),inside=R&&x-.14<R[0];
   const x0=inside?x:x-.14;
   const n=[dry(x0,z)-dry(x+.14,z),x+.14-x0,
    (dry(x,z-.14)-dry(x,z+.14))*(x+.14-x0)/.28];
   const d=Math.hypot(...n)||1;
   const packed=[x,h(x,z,bankSide,stairSide),z,1,1,1,mat,...(onFace||insideLip?[0,1,0]:n.map(k=>k/d))];
   cache.set(key,packed);return packed;
  }
  for(let j=0;j<zz.length-1;j++){
   const z=zz[j],Z=zz[j+1],A=quarryAt(z,QUARRY_RENDER)?.[0]??32,B=quarryAt(Z,QUARRY_RENDER)?.[0]??32;
   for(let i=0;i<xx.length-1;i++){
    const x=xx[i],X=xx[i+1];
    if(X<=Math.min(A,B)||s.id===34&&smithyShaft(s,(x+X)*.5,(z+Z)*.5))continue;
    const q=[[x,z],[x,Z],[X,Z],[X,z]];
    const outline=clip(q,([a,b])=>a-(A+(B-A)*(b-z)/(Z-z)));
    if(outline.length<3)continue;
    function emit(poly,bankSide,stair){
     if(poly.length<3)return;
     const pts=poly.map(p=>vertex(...p,bankSide,stair));
     for(let k=1;k<pts.length-1;k++)for(const V of [pts[0],pts[k],pts[k+1]])v.push(...V);
    }
    if(s.id!==34){emit(outline);continue;}
    const stair=x>=s.ox+SMITHY_MODULE.stairs[0][0]&&X<=s.ox+SMITHY_MODULE.stairs[0][2];
    if(x<s.ox+8||X>s.ox+27.25){emit(outline,z<smithyToeAt((x+X)*.5-s.ox),stair);continue;}
    const distance=([x,z])=>smithyToeAt(x-s.ox)-z;
    emit(clip(outline,distance),true,stair);
    emit(clip(outline,p=>-distance(p)),false,stair);
   }
  }
 }
