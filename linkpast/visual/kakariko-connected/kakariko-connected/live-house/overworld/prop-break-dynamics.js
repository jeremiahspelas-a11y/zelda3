// Effects only: do not own removal, player collision, rewards, sound or room state.
const PROP_BURST_STEP=1/60, PROP_BURST_CAP=64;
const propBurstClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const propBurstHash=(a)=>{
 let x=Math.imul((a>>>0)^0xa511e9b3,0x45d9f3b);
 x=Math.imul(x^(x>>>16),0x45d9f3b);
 return ((x^(x>>>16))>>>0)/4294967296;
};
function propBurstShape(leaf,variant){
 if(leaf){
  // Two creased faces on each side; silhouettes hold from below and above.
  const p=[[0,.01,-1],[-.56,0,-.23],[0,.18,-.09],[.58,.02,.09],[0,-.07,1]];
  return {p,faces:[[0,1,2],[1,4,2],[0,2,3],[2,4,3],[2,1,0],[2,4,1],[3,2,0],[3,4,2]]};
 }
 // Curved vessel wall with two fired faces and a visibly chipped cross-section.
 const outlines=[
  [[-.72,-.58],[-.95,.44],[.20,.92],[.86,.30],[.59,-.75]],
  [[-.72,-.88],[-.91,.33],[.11,.76],[.91,.43],[.46,-.62]],
  [[-.91,-.33],[-.57,.61],[.57,.84],[.84,-.12],[.12,-.86]]
 ];
 const loop=outlines[variant%outlines.length],N=loop.length;
 const p=[1,-1].flatMap(side=>loop.map(([x,z])=>[x,.24*(1-x*x)+side*.115,z]));
 const faces=[];
 // In the x/z plane the above loops run clockwise looking down +Y.
 for(let i=1;i<N-1;i++)faces.push([0,i,i+1],[N,N+i+1,N+i]);
 for(let i=0;i<N;i++){const j=(i+1)%N;faces.push([i,i+N,j+N],[i,j+N,j]);}
 return {p,faces};
}
function propBurstCreate(o,yaw,at,sample,hitGround=false){
 const leaf=o.kind==='bush',N=leaf?10:8,duration=leaf?1280:1450;
 const originY=Number.isFinite(o.y)?o.y:0,seed=(Math.round(o.x*64)*73856093^Math.round(o.z*64)*19349663^(leaf?83492791:18671721))>>>0;
 const originSample=sample(o.x,o.z);
 const ground0=Number.isFinite(originSample)&&Math.abs(originSample-originY)<.75?originSample:originY;
 const impactLift=Number.isFinite(o.impactY)?propBurstClamp(o.impactY-ground0,0,1.40):0;
 const particles=[];
 for(let i=0;i<N;i++){
  const rand=k=>propBurstHash(seed+i*31+k);
  const heading=i/N*Math.PI*2+(rand(1)-.5)*.61, speed=(leaf?.49:.62)+rand(2)*(leaf?1.12:.97);
  let x=o.x,z=o.z,floor=ground0,y=ground0+Math.max(impactLift,hitGround?.11:leaf?.25:.19);
  let ux=Math.sin(heading)*speed+Math.sin(yaw)*(leaf?.35:.16),uz=Math.cos(heading)*speed+Math.cos(yaw)*(leaf?.35:.16);
  let uy=(leaf?1.51:1.29)+rand(3)*(leaf?1.13:.80),ay=rand(4)*6.283,ax=(rand(5)-.5)*2.3,az=(rand(6)-.5)*2.1;
  const spinX=(rand(7)-.5)*(leaf?7.5:15.4),spinY=(rand(8)-.5)*12,spinZ=(rand(9)-.5)*(leaf?9.3:14);
  const phase=rand(10)*6.28,sizes=leaf?[.077+rand(11)*.053,.054+rand(12)*.05]:[.055+rand(11)*.05,.051+rand(12)*.047];
  const color=leaf?[[.24,.52,.19],[.14,.37,.20],[.34,.61,.22],[.22,.46,.16]][i%4]:
   (i===0?[.43,.212,.136]:[.656+rand(13)*.038,.359+rand(14)*.052,.208+rand(15)*.037]);
  const frames=new Float32Array((Math.ceil(duration*.001/PROP_BURST_STEP)+1)*6);
  let contacts=0,rest=false, restAt=-1;
  for(let k=0;k<frames.length/6;k++){
   frames.set([x,y,z,ax,ay,az],k*6);
   if(rest)continue;
   const t=k*PROP_BURST_STEP,d=PROP_BURST_STEP;
   const flutter=leaf&&contacts===0;
   const nx=x+(ux+(flutter?Math.sin(t*15+phase)*.44:0))*d;
   const nz=z+(uz+(flutter?Math.cos(t*11+phase)*.23:0))*d;
   const h=sample(nx,nz);
   if(Number.isFinite(h)&&Math.abs(h-floor)<.31){
    x=nx;z=nz;floor=h;
   }else{
    // No contact beyond the authored walkable floor or through a tile wall.
    ux*= -.31;uz*= -.31;
   }
   uy=Math.max(leaf?-1.46:-5,uy-(leaf?(uy>0?6.2:4.15):9.2)*d);y+=uy*d;
   const drag=contacts?(leaf?.78:.85):(leaf?.980:.994);
   ux*=drag;uz*=drag;
   if(y<=floor){
    y=floor;if(!leaf&&contacts<2&&uy<-.39){
     uy=-uy*(contacts?.18:.28);ux*=.73;uz*=.73;contacts++;
    }else{
     uy=0;if(!contacts)contacts=1;
     if(Math.hypot(ux,uz)<.10){rest=true;restAt=(k+1)*d;}
    }
   }
   if(contacts&&Math.abs(uy)<.45){
    // Ease onto a broad face, leaving rim and broken edges visibly solid.
    ax*=.72;az*=.72;ay+=spinY*d*.16;
   }else{
    ax=propBurstClamp(ax+(spinX+(flutter?Math.sin(t*15+phase)*6.3:0))*d,-4*Math.PI,4*Math.PI);
    ay+=spinY*d;
    az=propBurstClamp(az+(spinZ+(flutter?Math.cos(t*11+phase)*5.2:0))*d,-4*Math.PI,4*Math.PI);
   }
   if(rest){ax=0;az=0;}
  }
  particles.push({frames,restAt,shape:propBurstShape(leaf,i),sizes,color});
 }
 return {at,until:at+duration,leaf,particles};
}
function propBurstRead(p,seconds){
 const f=p.frames,u=propBurstClamp(seconds/PROP_BURST_STEP,0,f.length/6-1),i=Math.floor(u),j=Math.min(f.length/6-1,i+1);
 return Array.from({length:6},(_,k)=>f[i*6+k]+(f[j*6+k]-f[i*6+k])*(u-i));
}
function propBurstLimit(list){
 let n=0;
 for(let i=list.length-1;i>=0;i--){
  n+=list[i].fx?.particles.length??(list[i].kind?6:0);
  if(n>PROP_BURST_CAP){list.splice(0,i+1);return;}
 }
}
function drawPropBurst(fx,now,put){
 const seconds=Math.max(0,(now-fx.at)*.001);
 // Keep the settled pieces visible before a short settle-out. No dead particles pile up.
 const scale=propBurstClamp((fx.until-now)/195,0,1);
 if(!scale)return;
 for(const p of fx.particles){
  const [x,y,z,a,b,c]=propBurstRead(p,seconds),sx=Math.sin(a),cx=Math.cos(a),sy=Math.sin(b),cy=Math.cos(b),sz=Math.sin(c),cz=Math.cos(c);
  const [r,w]=p.sizes.map(v=>v*scale);
  const rot=p.shape.p.map(pos=>{
   const U=pos[0]*r,V=pos[1]*r,W=pos[2]*w;
   const A=U*cz-V*sz,B=U*sz+V*cz, C=B*cx-W*sx,D=B*sx+W*cx;
   return [A*cy+D*sy,C,D*cy-A*sy];
  });
  const floorOffset=Math.min(...rot.map(q=>q[1]));
  const pts=rot.map(([u,v,e])=>[u+x,y+v-floorOffset+.003,e+z]);
  p.shape.faces.forEach(([i,j,k],f)=>{
   const gain=fx.leaf?(f<2?1:f<4?.83:.66):f<6?(f%2?.70:1):.85;
   put(pts[i],pts[j],pts[k],p.color.map(v=>v*gain));
  });
 }
}
