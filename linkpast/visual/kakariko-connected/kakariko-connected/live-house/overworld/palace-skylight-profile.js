// Inside a sprite-aligned 1m square, carve a smooth, slightly squared circle.
// The same baked profiles register soil, curved throat, roof and escape view.
const PALACE_APERTURE_SIDES=48, PALACE_APERTURE_N=2.7, PALACE_APERTURE_R=.454;
function palaceRoundedSocket(room,mouth,height,roof,ground){
 const left=room.ox+26,near=room.oz+9.5,center={x:left+.5,z:near+.5};
 const shift={x:mouth.x-center.x,y:height(mouth.x,mouth.z)-PALACE_SHAFT_DEPTH,z:mouth.z-center.z};
 const local=p=>({x:p.x-shift.x,y:p.y-shift.y,z:p.z-shift.z});
 const outdoor=p=>({x:p.x+shift.x,y:p.y+shift.y,z:p.z+shift.z});
 const top=(x,z)=>height(x+shift.x,z+shift.z)-shift.y;
 const seat=(x,z)=>ground(room,x,z);
 const lp=(x,z)=>Math.hypot(x,z)<1e-8?0:(Math.abs(x)**PALACE_APERTURE_N+Math.abs(z)**PALACE_APERTURE_N)**(1/PALACE_APERTURE_N);
 const inside=(x,z,r=0)=>lp(x-center.x,z-center.z)<=PALACE_APERTURE_R-r+1e-9;
 const deck=(x,z)=>roof(room,(x-room.ox)*2,(z-room.oz)*2);
 const edge=(x,z,heightAt)=>{
  // Interpolate only between the actual neighboring half-tile mesh vertices.
  const y0=(x-left)/.5,z0=(z-near)/.5,alongX=Math.abs(y0-Math.round(y0))>1e-7;
  const t=alongX?y0:z0,i=Math.min(1,Math.floor(t+1e-8)),u=Math.max(0,Math.min(1,t-i));
  const a=alongX?heightAt(left+i*.5,z):heightAt(x,near+i*.5),b=alongX?heightAt(left+(i+1)*.5,z):heightAt(x,near+(i+1)*.5);
  return a+(b-a)*u;
 };
 const groundEdge=(x,z)=>edge(x,z,top),vaultEdge=(x,z)=>edge(x,z,deck);
 const rings=Array.from({length:PALACE_APERTURE_SIDES},(_,i)=>{
  const a=-i*Math.PI*2/PALACE_APERTURE_SIDES,dx=Math.cos(a),dz=Math.sin(a);
  const s=.5/Math.max(Math.abs(dx),Math.abs(dz)), ox=center.x+dx*s,oz=center.z+dz*s;
  const y0=groundEdge(ox,oz),y1=vaultEdge(ox,oz),rr=1/lp(dx,dz),P=(radius,y)=>[center.x+dx*rr*radius,y,center.z+dz*rr*radius];
  return {
   turf:[ox,y0+.008,oz],soil:P(.471,y0+.020),rim:P(.456,y0-.035),
   throat:P(PALACE_APERTURE_R,y0-.164),lower:P(PALACE_APERTURE_R,y1+.31),
   bevel:P(.465,y1+.055),stone:[ox,y1,oz],stoneTop:[ox,y1+.2,oz],
   cover:[center.x+dx*rr*.457,y0-.016,center.z+dz*rr*.457],
  };
 });
 function shape(put){
  function face(a,b,c,d,col,mat){
   const p=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]);
   const cross=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],D=Math.hypot(...cross)||1;
   put([a,b,c,d],cross.map(x=>x/D),col,mat);
  }
  for(let i=0;i<rings.length;i++){
   const a=rings[i],b=rings[(i+1)%rings.length],gain=.93+.09*Math.sin(i*3.212);
   const C=(r,g,b)=>[r*gain,g*gain,b*gain];
   face(a.turf,b.turf,b.soil,a.soil,C(.483,.384,.220),11);
   face(a.soil,b.soil,b.rim,a.rim,C(.443,.302,.169),11);
   face(a.rim,b.rim,b.throat,a.throat,C(.335,.228,.140),11);
   face(a.throat,b.throat,b.lower,a.lower,C(.221,.156,.118),11);
   face(a.lower,b.lower,b.bevel,a.bevel,C(.295,.269,.382),193);
   face(a.bevel,b.bevel,b.stone,a.stone,C(.265,.243,.362),194);
   // Blend the shaped underside to the original ceiling grid without an open cut edge.
   face(a.stoneTop,b.stoneTop,b.bevel,a.bevel,C(.239,.219,.316),194);
  }
 }
 function aperture(put,color=[1,1,1]){
  const y=top(center.x,center.z)-.016,c=[center.x,y,center.z];
  for(let i=0;i<rings.length;i++){
   const a=rings[i].cover,b=rings[(i+1)%rings.length].cover;
   put([c,b,a,c],[0,-1,0],color,11);
  }
 }
 const cap=put=>aperture(put,[.215,.145,.082]);
 const mouthBox=[[left,top(center.x,center.z)-.13,near],[left+1,top(center.x,center.z)+.15,near+1]];
 return {local,outdoor,top,seat,inside,shell:shape,cap,aperture,mouthBox,rings,left,near,center};
}


// First-person look ray reaches the center of the actual shared aperture.
function palaceLookAt(w,s){
 const dx=s.center.x-w.x,dz=s.center.z-w.z;
 return {yaw:Math.atan2(-dx,-dz),pitch:Math.min(1.565,Math.atan2(s.top(s.center.x,s.center.z)-w.y-.966,Math.hypot(dx,dz)))};
}
function palaceCinemaView(f,p,s){
 const shot=liveShaftView(f,p,s);
 const dx=shot.eye.x-p.x,dz=shot.eye.z-p.z,dist=Math.hypot(dx,dz);
 const t=shaftEase((f.age-.10)/.26);
 const target=dist>.045?Math.atan2(dx,dz):f.yaw;
 const pitch=Math.max(-1.51,Math.atan2(p.y+.64-shot.eye.y,Math.max(.06,dist)));
 return {...shot, yaw:f.yaw+Math.atan2(Math.sin(target-f.yaw),Math.cos(target-f.yaw))*t,
  pitch:shot.pitch+(pitch-shot.pitch)*t};
}
