// Landings share the terrain sampler. Only the geometry under the wooden
// deck drops to water; the ROM bridge remains a single walkable crossing.
function drawEastWoodBridge(spec,height,put){
 const {x:[a,b],z:[c,d],rails,water}=spec;
 const wood=[.58,.40,.235],endGrain=[.43,.29,.16],top=[.69,.51,.32];
 const P=(x,z,up=0)=>[x,(height(x,z)??0)+up,z];
 const tint=(rgb,t)=>rgb.map(v=>v*t);
 const Q=(u,v,w,q,up,n,col)=>put([P(u,w,up),P(u,q,up),P(v,q,up),P(v,w,up)],n,col,1);
 function slab(u,v,w,q,H,L,col,cap){
  Q(u,v,w,q,H,[0,1,0],cap);
  put([P(v,w,L),P(v,q,L),P(u,q,L),P(u,w,L)],[0,-1,0],col,1);
  for(const [x,z,X,Z,n] of [[u,w,u,q,[-1,0,0]],[u,q,v,q,[0,0,1]],[v,q,v,w,[1,0,0]],[v,w,u,w,[0,0,-1]]])
   put([P(x,z,L),P(X,Z,L),P(X,Z,H),P(x,z,H)],n,col,1);
 }
 for(let i=0;i<36;i++){
  const u=a+i*.25,v=u+.25;
  const seam=i===35?v:v-.016;
  const grain=.92+.13*(.5+.5*Math.cos(i*17.37));
  // Full-width backing closes the narrow plank seams so the river doesn't bleed through.
  slab(u,seam,c,d,.026,-.10,tint(endGrain,grain),tint(top,grain));
  if(seam<v)Q(seam,v,c,d,.012,[0,1,0],endGrain);
 }
 for(const [s,t] of rails){
  const z=(s+t)*.5;
  for(let j=0;j<=18;j++){
   const x=Math.min(b-.09,a+.09+j*.50);
   slab(x-.07,x+.07,z-.07,z+.07,.48,.015,wood,top);
  }
  slab(a,b,z-.069,z+.069,.40,.31,wood,top);
  slab(a,b,z-.053,z+.053,.212,.153,endGrain,wood);
 }
}
function drawMoundlands(spec,height,put){
 const N=24,tau=Math.PI*2;
 for(const [x,z,seed] of spec.items){
  const grass=[.38,.32,.18],soil=[.49,.39,.235],sand=[.57,.47,.30];
  const rings=[[1.52,.012,grass],[1.28,.16,soil],[1.04,.42,soil],[.85,.67,soil],
   [.68,.78,sand],[.49,.72,soil],[.25,.65,soil],[0,.66,sand]];
  const ground=height(x,z)??0;
  const coords=(j,i)=>{
   const [r,h]=rings[j],a=tau*(i%N)/N;
   const s=1+.045*Math.cos(a*6+seed)+.023*Math.sin(a*3+seed*.2);
   const X=x+Math.cos(a)*r*s,Z=z+Math.sin(a)*r*s;
   const lift=h*(.95+.06*Math.sin(seed*2.1))+.022*Math.cos(a*4+seed)*Math.min(r,1);
   return [X,(height(X,Z)??ground)+lift,Z];
  };
  for(let j=1;j<rings.length;j++)for(let i=0;i<N;i++){
   const a=tau*(i+.5)/N,y=j>=5?.88:.64,side=Math.sqrt(1-y*y);
   const color=rings[j][2].map(v=>v*(.92+.10*Math.cos(seed+i*.41+j*.82)));
   put([coords(j-1,i),coords(j-1,i+1),coords(j,i+1),coords(j,i)],[Math.cos(a)*side,y,Math.sin(a)*side],color,9);
  }
 }
}
