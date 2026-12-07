// A closed-to-the-ground mass of foliage with separate leaf sprays and
// layered rose petals. The projected mass is also Link's movement collider.
function makeRoseHedges(keys,X,Z,ground){
 const N=512,unit=.5,edge=.065,res=4,step=unit/res;
 const owned=new Set(keys),perimeter=[],fits=new Map(),groups=new Map(),samples=new Map();
 const has=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&owned.has(j*N+i);
 const mask=(x,z)=>has(Math.floor((x-X)*2),Math.floor((z-Z)*2));
 for(const id of owned){
  const i=id%N,j=Math.floor(id/N),x=X+unit*i,z=Z+unit*j;
  if(!has(i-1,j))perimeter.push([x,z,x,z+unit]);
  if(!has(i+1,j))perimeter.push([x+unit,z,x+unit,z+unit]);
  if(!has(i,j-1))perimeter.push([x,z,x+unit,z]);
  if(!has(i,j+1))perimeter.push([x,z+unit,x+unit,z+unit]);
  const owner=Math.floor(i/64)+8*Math.floor(j/64);
  if(!groups.has(owner))groups.set(owner,[]);
  groups.get(owner).push([id,i,j,x,z]);
 }
 const clamp=t=>Math.min(1,Math.max(0,t));
 function cross(a,b,c){
  return [(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),
          (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),
          (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];
 }
 function norm(v){const l=Math.hypot(...v)||1;return v.map(k=>k/l);}
 function edge2(x,z,a,b){
  const dx=b[0]-a[0],dz=b[2]-a[2];
  const f=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1));
  return (x-a[0]-f*dx)**2+(z-a[2]-f*dz)**2;
 }
 function rim(x,z){
  let d=.65**2;
  for(const [x0,z0,x1,z1] of perimeter){
   const dx=Math.max(0,x0-x,x-x1),dz=Math.max(0,z0-z,z-z1);
   if(dx*dx+dz*dz<d)d=dx*dx+dz*dz;
  }
  return (mask(x,z)?1:-1)*Math.sqrt(d);
 }
 const billow=(x,z)=>
    .72+.055*Math.sin(13*x+1.5*Math.cos(9*z))+.062*Math.cos(9*z+1.9*Math.sin(10*x));
 function hull(x,z,d= Math.max(0,rim(x,z)-edge)){
  const shape=Math.pow(clamp(d/.43),.57);
  return (ground(x,z)??0)-.008+shape*billow(x,z);
 }
 function sample(i,j){
  const key=i+','+j;
  if(samples.has(key))return samples.get(key);
  const x=X+i*step,z=Z+j*step,d=rim(x,z)-edge;
  const p={x,z,d};
  samples.set(key,p);return p;
 }
 function point(p){return [p.x,hull(p.x,p.z,Math.max(0,p.d)),p.z];}
 function triangle(a,b,c,out){
  const q=[];
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   if(u.d>=0)q.push(u);
   if((u.d>=0)!==(v.d>=0)){
    const t=u.d/(u.d-v.d);
    q.push({x:u.x+t*(v.x-u.x),z:u.z+t*(v.z-u.z),d:0});
   }
  }
  const p=q.map(point);
  for(let i=2;i<p.length;i++){
   const tri=[p[0],p[i-1],p[i]];
   // A zero-area triangle can occur when two threshold vertices agree.
   if(Math.abs(cross(...tri)[1])>1e-8)out.push(tri);
  }
 }
 function build(i,j){
  const out=[];
  for(let z=j*res;z<(j+1)*res;z++)for(let x=i*res;x<(i+1)*res;x++){
   const a=sample(x,z),b=sample(x,z+1),c=sample(x+1,z+1),d=sample(x+1,z);
   triangle(a,b,c,out);triangle(a,c,d,out);
  }
  return out;
 }
 for(const list of groups.values())for(const [key,i,j] of list)fits.set(key,build(i,j));
 function topOf(x,z,t){
  const [a,b,c]=t,ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2];
  const dx=x-a[0],dz=z-a[2],det=ax*bz-az*bx;
  const u=(dx*bz-dz*bx)/det,v=(ax*dz-az*dx)/det;
  if(u< -1e-9||v< -1e-9||u+v>1+1e-9)return null;
  return a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v;
 }
 function top(x,z){
  const i=Math.floor((x-X)*2),j=Math.floor((z-Z)*2);
  if(!has(i,j))return null;
  for(const tri of fits.get(j*N+i)){
   const y=topOf(x,z,tri);
   if(y!==null)return y;
  }
  return null;
 }
 function hit(x,z,r=0){
  if(top(x,z)!==null)return true;
  if(r<=0)return false;
  const r2=r*r;
  for(let j=Math.floor((z-r-Z)*2);j<=Math.floor((z+r-Z)*2);j++)
   for(let i=Math.floor((x-r-X)*2);i<=Math.floor((x+r-X)*2);i++){
    if(!has(i,j))continue;
    for(const [a,b,c] of fits.get(j*N+i)){
     if(edge2(x,z,a,b)<=r2||edge2(x,z,b,c)<=r2||edge2(x,z,c,a)<=r2)return true;
    }
   }
  return false;
 }
 // The three petal paints are sampled from the original Rosehedge stamp.
 const rose=[ [189,90,90], [222,132,148], [255,214,214] ].map(rgb=>rgb.map(c=>c/255));
 const greens=[[.18,.30,.155],[.239,.37,.171],[.292,.446,.205],[.355,.468,.233]];
 const random=(id,s)=>{const n=Math.imul((id+Math.imul(s+1,0x9e3779b9))^0x45d9f3b,0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
 // Thin jittered samples with a world-space density field and continuous
 // minimum separation. Pink gathers in loose sprays, not per-tile rows.
 const blooms=new Map(), flowerBins=new Map(),bin=.14;
 const fullness=(x,z)=>
  (Math.sin(x*3.3+z*1.61+.64*Math.cos(z*2.7))+
   .55*Math.cos(z*4.8-x*2.55)+.35*Math.sin(x*9.2+z*1.4))/1.9;
 for(const id of [...owned].sort((a,b)=>a-b)){
  const x0=X+unit*(id%N),z0=Z+unit*Math.floor(id/N),layout=[];
  for(let k=0;k<15;k++){
   const x=x0+unit*random(id,k*9+95),z=z0+unit*random(id,k*9+96);
   const patch=fullness(x,z),probability=.44+.20*patch;
   if(random(id,k*9+99)>probability)continue;
   const y=top(x,z),d=rim(x,z);
   if(y===null||d<.137)continue;
   const R=Math.min(.143,d-edge-.014)*(.65+.28*random(id,k*9+98)+.07*patch);
   if(R<.04)continue;
   const i=Math.floor(x/bin),j=Math.floor(z/bin),sep=.095-.023*patch;
   let near=false;
   for(let a=-1;a<=1&&!near;a++)for(let b=-1;b<=1&&!near;b++)
    near=(flowerBins.get((i+a)+','+(j+b))??[]).some(q=>Math.hypot(q.x-x,q.z-z)<(sep+q.sep)*.5);
   if(near)continue;
   const f={x,y,z,R,k,sep,a:6.2831853*random(id,k*9+97)};
   const key=i+','+j;
   if(!flowerBins.has(key))flowerBins.set(key,[]);
   flowerBins.get(key).push(f);layout.push(f);
  }
  blooms.set(id,layout);
 }
 function draw(s,emit){
  const tri=(a,b,c,col,mat)=>emit([a,b,c,c],norm(cross(a,b,c)),col,mat);
  const quad=(a,b,c,d,col,mat)=>emit([a,b,c,d],norm(cross(a,b,c)),col,mat);
  for(const [id,i,j,x0,z0] of groups.get(s.id)??[]){
   for(const t of fits.get(id)){
    const [x,y,z]=t[0],light=.97+.05*Math.sin(27*x+36*z);
    const tinge=clamp((y-(ground(x,z)??0))/.53);
    tri(...t,greens[0].map((v,k)=>(v*(1-tinge)+greens[1][k]*tinge)*light),8);
   }
   // Vary the height and orientation of individually shaped olive leaves.
   for(let k=0;k<9;k++){
    const x=x0+.08+.34*random(id,k*5),z=z0+.08+.34*random(id,k*5+1),y=top(x,z);
    if(y===null||rim(x,z)<.14)continue;
    const a=6.2831853*random(id,k*5+2),l=.084+.042*random(id,k*5+3),dx=Math.cos(a),dz=Math.sin(a);
    const p=(r,w,h)=>[x+dx*r-dz*w,(top(x+dx*r-dz*w,z+dz*r+dx*w)??y)+h,z+dz*r+dx*w];
    const A=p(-l*.72,0,.008),B=p(0,l*.33,.035),C=p(l*.96,0,.058),D=p(0,-l*.33,.030),E=p(0,0,.077);
    const c=greens[1+k%3];
    tri(A,B,E,c,8);tri(B,C,E,c,8);tri(C,D,E,c.map(t=>t*.87),8);tri(D,A,E,c.map(t=>t*.87),8);
   }
   for(const {x,y,z,R,k,a} of blooms.get(id)){
    const pitch=Math.max(-.45,Math.min(.45,((top(x+.045,z)??y)-(top(x-.045,z)??y))*5));
    const roll=Math.max(-.45,Math.min(.45,((top(x,z+.045)??y)-(top(x,z-.045)??y))*5));
    const p=(a,r,h)=>[x+Math.cos(a)*r,y+h+Math.cos(a)*r*pitch+Math.sin(a)*r*roll,z+Math.sin(a)*r];
    for(const [count,size,lift,phase] of [[6,R,0,a],[5,R*.68,.028,a+.42],[4,R*.37,.052,a-.21]]){
     for(let n=0;n<count;n++){
      const theta=phase+n*6.2831853/count;
      const u=p(theta-.54,size*.50,.027+lift),v=p(theta-.43,size*.9,.07+lift),w=p(theta,size,.09+lift);
      const b=p(theta+.43,size*.9,.07+lift),c=p(theta+.54,size*.50,.027+lift),r=p(theta,size*.50,.05+lift);
      quad(r,w,v,u,rose[n%3===0?0:1],0);
      quad(r,c,b,w,rose[(k+n)%5===0?2:1],0);
     }
    }
    const C=[x,y+.087,z],U=p(a,R*.29,.082),V=p(a+2.1,R*.29,.091),W=p(a+4.2,R*.29,.09);
    tri(U,C,V,rose[1],0);tri(V,C,W,rose[2],0);tri(W,C,U,rose[1],0);
   }
  }
 }
 return {has, owned, top, hit, draw, blooms};
}
