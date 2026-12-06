// Spatial proof of the two original mouths and the intervening chamber connection.
// The back-and-forth footprint and grades are authored, not a room-for-room replica.
function makeMountainPassage(record,ground){
 const [low,high]=record.mouths;
 const a=ground(low.x,low.z+1),b=ground(high.x,high.z+1);
 const points=[[low.x,a,low.z+.55],[low.x,a-.04,low.z-.24],
  [low.x,a-.16,low.z-2.45],[low.x+2.5,a-.31,low.z-4.02],
  [low.x+5.2,a-.19,low.z-3.64],[low.x+7.65,(a+b)*.5-.24,low.z-4.72],
  [high.x-2.25,b-.46,high.z-5.25],[high.x,b-.29,high.z-3.15],
  [high.x,b-.08,high.z-.42],[high.x,b,high.z+.55]];
 const width=.83;
 const segments=points.slice(1).map((v,i)=>{
  const u=points[i],dx=v[0]-u[0],dz=v[2]-u[2];return {u,v,dx,dz,l:Math.hypot(dx,dz),i};
 });
 function sample(x,z){
  let best=null;
  for(const {u,v,dx,dz,l,i} of segments){
   const t=Math.max(0,Math.min(1,((x-u[0])*dx+(z-u[2])*dz)/(l*l)));
   const r=Math.hypot(x-u[0]-dx*t,z-u[2]-dz*t);
   if(!best||r<best.r)best={r,y:u[1]+(v[1]-u[1])*t,i,t};
  }
  return best;
 }
 function mouthStep(p,x,z){
  return [low,high].some(m=>Math.abs(x-m.x)<.54&&p.z>=m.z+.37&&z<m.z+.37);
 }
 function step(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.052));
  let q=p,started=!!p.tunnel;
  for(let j=0;j<n;j++){
   const x=q.x+dx/n,z=q.z+dz/n;
   if(!started){if(!mouthStep(q,x,z)){q={...q,x,z};continue;}started=true;}
   const c=sample(x,z);
   if(c.r>width-.15)return {...q,reason:'Cave wall'};
   const exit=[low,high].some(m=>Math.abs(x-m.x)<.68&&z>=m.z+.38&&q.z<z);
   const y=exit?ground(x,z):c.y;
   q={x,z,y:y??c.y,tunnel:!exit,reason:''};
   if(exit)return q;
  }
  return started?q:null;
 }
 function render(put,external){
  const floor=[.296,.239,.199],wall=[.257,.20,.154],trim=[.405,.319,.233];
  const wallFace=(u,v,h,n,c=wall)=>put([u,v,[v[0],v[1]+h,v[2]],[u[0],u[1]+h,u[2]]],n,c,11);
  const side=(i,f)=>{
   const u=points[i],p=segments[Math.max(0,i-1)],q=segments[Math.min(i,segments.length-1)];
   const ax=p.dz/p.l+q.dz/q.l,az=-p.dx/p.l-q.dx/q.l,l=Math.hypot(ax,az)||1;
   const m=Math.min(1.22,1/Math.max(.82,(ax*q.dz-az*q.dx)/(l*q.l)));
   return [u[0]+ax/l*width*m*f,u[1],u[2]+az/l*width*m*f];
  };
  if(!external)for(const {i,dx,dz,l} of segments){
   const A=side(i,-1),B=side(i,1),C=side(i+1,1),D=side(i+1,-1);
   put([A,B,C,D],[0,1,0],floor.map(x=>x*(.86+i%3*.069)),14);
   // Recessed roof cutaway for the follow camera. Wall height and collision remain intact.
   wallFace(A,D,1.9,[dz/l,0,-dx/l]);wallFace(C,B,1.9,[-dz/l,0,dx/l]);
  }
  for(const [m,y] of [[low,a],[high,b]]){
   for(let k=0;k<10;k++){
    const u=k*Math.PI/10,v=(k+1)*Math.PI/10,c=(u+v)/2;
    const p=(t,r,d)=>[m.x+Math.cos(t)*r,y+Math.sin(t)*r+.96,m.z+d];
    const A=p(u,.71,.31),B=p(v,.71,.31),C=p(v,1,.31),D=p(u,1,.31);
    put([A,B,C,D],[0,0,1],trim.map(x=>x*(.91+.08*Math.cos(k*4))),11);
    put([A,p(u,.71,-.25),p(v,.71,-.25),B],[-Math.cos(c),-Math.sin(c),0],wall,11);
   }
   for(const f of [-1,1]){
    const x=m.x+f*.71,u=m.x+f;
    put([[x,y,m.z+.31],[u,y,m.z+.31],[u,y+.96,m.z+.31],[x,y+.96,m.z+.31]],[0,0,1],trim,11);
   }
  }
 }
 return {points,step,sample,render,mouths:[low,high],width};
}
