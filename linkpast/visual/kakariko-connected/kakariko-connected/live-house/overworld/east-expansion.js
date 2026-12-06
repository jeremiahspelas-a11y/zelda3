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

// One weathered stone pier, instanced at all six exact original footprints.
// Its plinth matches the blocker rectangle; upper courses taper into a lathed
// shaft and flared, octagonal carved capital. Material 45 is the Castle kit.
function drawRuinPillars({items},height,put){
 const rings=[
  [0,1,1.25,.15,[.46,.54,.45]], [.12,1,1.25,.17,[.56,.64,.53]],
  [.28,.92,1.14,.16,[.64,.70,.59]], [.38,.82,.97,.24,[.49,.60,.48]],
  [.47,.76,.80,.30,[.60,.69,.57]], [.62,.64,.69,.32,[.62,.70,.57]],
  [1.10,.54,.59,.26,[.63,.71,.59]], [1.22,.61,.69,.29,[.51,.62,.50]],
  [1.39,.81,.91,.30,[.64,.74,.60]], [1.52,.86,.96,.28,[.70,.77,.62]],
  [1.61,.72,.81,.24,[.63,.72,.55]]
 ];
 for(const [x,z] of items){
  const base=height(x,z)??0;
  const shape=(a,b,k)=>[[-a+k,-b],[-a,-b+k],[-a,b-k],[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],[a-k,-b]];
  const row=([y,a,b,cut])=>shape(a,b,cut).map(([du,dv])=>[x+du,base+y+(height(x+du,z+dv)-base)*Math.max(0,1-y/.47),z+dv]);
  const P=rings.map(row);
  for(let j=1;j<P.length;j++)for(let i=0;i<8;i++){
   const k=(i+1)%8,A=P[j-1][i],B=P[j-1][k],C=P[j][k],D=P[j][i];
   const u=B.map((v,h)=>v-A[h]),v=D.map((v,h)=>v-A[h]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
   put([A,B,C,D],n.map(q=>q/l),rings[j][4],45);
  }
  const rim=P.at(-1),inner=rim.map(([u,y,v])=>[x+(u-x)*.63,y-.045,z+(v-z)*.63]);
  const center=[x,base+1.565,z],edge=[.72,.78,.62],face=[.47,.58,.43];
  for(let i=0;i<8;i++){
   const k=(i+1)%8;
   put([rim[i],rim[k],inner[k],inner[i]],[0,1,0],edge,45);
   put([inner[i],inner[k],center,center],[0,1,0],face,45);
  }
 }
}
