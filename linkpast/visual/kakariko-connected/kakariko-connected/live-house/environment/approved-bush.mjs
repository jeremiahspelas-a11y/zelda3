import assert from 'node:assert/strict';
// Canonical approved green bush. Used by the studio and by the ROM prop catalog.
export function approvedBushMesh(stamp,greens,mat=8,quality="studio"){
 const game=quality==="game";
 function spriteBush(){
 const n=game?16:64,cx=8,cz=8.5,px=(x,z)=>stamp[Math.max(0,Math.min(15,z))*16+Math.max(0,Math.min(15,x))];
 const tau=Math.PI*2,angles=Array.from({length:n},(_,k)=>k*tau/n);
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const raw=angles.map(a=>{
  let last=0;
  for(let r=.25;r<12;r+=.10){
   const x=Math.floor(cx+r*Math.cos(a)),z=Math.floor(cz+r*Math.sin(a));
   if(x>=0&&x<16&&z>=0&&z<16&&px(x,z)[1]>85)last=r;
  }
  return last;
 });
 const edge=angles.map((_,k)=>[-3,-2,-1,0,1,2,3].reduce((v,d)=>v+(4-Math.abs(d))*raw[(k+d+n)%n],0)/16/16);
 // Centers of the four directional leaf masses, traced in sprite pixels.
 // Opposite backs are inferred, but take their bearings from the same motif.
 const leaves=[[4.5,6],[11.5,6],[4.5,10.2],[11.5,10.2]].map(([x,z])=>Math.atan2(z-cz,x-cx));
 // The little green tips on either shoulder of each primary mass get
 // their own shallow lobes, but share edges with the main surface.
 const offsets=[[.31,-.34],[.29,-.35],[.32,-.33],[.35,-.30]];
 const sprays=leaves.flatMap((a,k)=>offsets[k].map((d,j)=>[a+d,.79+.12*Math.sin(k*3.1+j*1.7),k,j]));
 const p=[],f=[],c=[];
 function add(x,y,z,r,a,t,lobe){
  const u=cx+Math.cos(a)*r*16,v=cz+Math.sin(a)*r*16;
  // A one-pixel-wide filter preserves the broad green and shadow pattern
  // while avoiding a checkerboard of jagged pixel edges on rotating faces.
  let ink=0,sum=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const sx=Math.floor(u)+i,sz=Math.floor(v)+j;
   const q=px(sx,sz),w=Math.exp(-.85*((u-sx-.5)**2+(v-sz-.5)**2));
   ink+=w*(q[1]>140?1:q[1]>85?.55:0);sum+=w;
  }
  const q=ink/sum,lit=clamp(.01+.82*q+.13*t+.18*lobe);
  const color=[22+56*lit,50+114*lit,29+48*lit];
  p.push([x,y,z]);c.push(color.map(Math.round));
 }
 // One skin from the ground contact through the rounded shoulder and
 // projecting lip, then back to the taller central leaf. No separate blades.
 let rings=[
  [.63,-.03,0,0],[.78,.015,.03,0],[.89,.095,.05,.025],[.99,.191,.07,.055],
  [.99,.283,.10,.072],[.90,.374,.12,.13],[.78,.469,.13,.15],[.63,.561,.105,.13],
  [.49,.625,.071,.09],[.34,.679,.04,.065],[.22,.753,.017,.023],[.11,.785,.005,.006]
 ];
 if(game)rings=rings.filter((_,i)=>i%2===0||i===rings.length-1);
 for(const [j,[rad,y,push,relief]] of rings.entries())for(const [k,a] of angles.entries()){
  const t=j/(rings.length-1);
  const lobe=Math.max(...leaves.map(b=>Math.pow(Math.max(0,Math.cos(a-b)),44)));
  const small=Math.max(...sprays.map(([b,w,i,j])=>{
   const tier=Math.exp(-((t-(.38+.16*j+.027*Math.sin(i*1.9)))**2)/.045);
   return w*tier*Math.pow(Math.max(0,Math.cos(a-b+(t-.42)*.13)),96);
  }));
  const flare=1+.225*Math.sin(Math.PI*t)**1.35;
  const r=rad*(.61*edge[k]+.39*.47)*flare+push*(lobe-.28)+.174*small*Math.sin(Math.PI*t);
  const rise=relief*(lobe-.29)+.116*small*Math.sin(Math.PI*t);
  add(r*Math.cos(a),y+rise,r*Math.sin(a),r/flare,a,t,clamp(lobe+.98*small));
 }
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
  const a=j*n+k,b=j*n+(k+1)%n;f.push([a,a+n,b+n],[a,b+n,b]);
 }
 const ground=p.length;add(0,-.03,0,0,0,0,0);
 const top=p.length;add(0,.795,0,0,0,1,1);
 const end=(rings.length-1)*n;
 for(let k=0;k<n;k++){const next=(k+1)%n;f.push([ground,k,next],[top,end+next,end+k]);}
 // The cached in-game normal builder expects consistently wound indexed faces.
 const edges=new Map();
 for(const face of f)for(let k=0;k<3;k++){
  const a=face[k],b=face[(k+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');
  const [count,balance]=edges.get(key)??[0,0];edges.set(key,[count+1,balance+Math.sign(a-b)]);
 }
 assert([...edges.values()].every(([n,b])=>n===2&&b===0),'closed single mesh');
 return {p,f,c,mat};
}
function layeredBush(){
 const m=spriteBush();
 // Retain the stamp's original green family on the planted inner cushion.
 // It's narrowed to sit behind the tiers instead of capping their edges.
 m.p=m.p.map(([x,y,z])=>[x*.64,y<=0?y:y*.87,z*.64]);
 m.c=m.c.map(()=>greens[0]);
 const steps=game?3:12,ribs=game?[0,Math.PI*.45,Math.PI*.82,Math.PI*1.18,Math.PI*1.55]:[0,.76,1.40,Math.PI/2,1.74,2.38,Math.PI,3.93,4.71,5.50],arc=ribs.length,tau=Math.PI*2,seeds=[];
 function leaf(a,r,y,L,W,drop,arch,light,curl){
  const start=m.p.length;
  const radial=[Math.cos(a),Math.sin(a)],side=[-radial[1],radial[0]];
  function add(t,b,end=false){
   const swell=end?0:Math.sin(Math.PI*t)**1.15*(1.17-.28*t);
   const cross=Math.cos(b),up=Math.sin(b);
   const s=W*swell*cross+curl*t*t;
   const R=r+t*L,Y=y-drop*t**1.36+arch*Math.sin(Math.PI*t)+
    (.031+.012*light)*swell*up-.045*cross*cross*swell+
    .009*swell*Math.max(0,up)*Math.exp(-140*cross*cross);
   m.p.push([R*radial[0]+s*side[0],Y,R*radial[1]+s*side[1]]);
   const vein=Math.exp(-140*cross*cross)*Math.max(0,up)*Math.sin(Math.PI*t)**.35;
   const v=(.18+.66*t+.13*vein-.075*Math.abs(cross))*light*(up<0?.69:1);
   m.c.push(greens[v>.56?1:0]);
  }
  add(0,0,true);
  for(let i=1;i<steps;i++)for(let j=0;j<arc;j++)add(i/steps,ribs[j]);
  const end=m.p.length;add(1,0,true);
  for(let j=0;j<arc;j++){
   const k=(j+1)%arc;
   m.f.push([start,start+1+j,start+1+k]);
   for(let i=0;i<steps-2;i++){
    const p=start+1+i*arc+j,q=start+1+i*arc+k;
    m.f.push([p,p+arc,q+arc],[p,q+arc,q]);
   }
   m.f.push([end,end-arc+k,end-arc+j]);
  }
  let vol=0;
  for(let i=m.f.length-(steps-1)*2*arc;i<m.f.length;i++){
   const [a,b,c]=m.f[i].map(k=>m.p[k]);
   vol+=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
  }
  assert(vol>0,'leaf closed with outward winding');seeds.push(start);
 }
 // The picture reads as a four-point crown above smaller interleaved
 // leaves. Side leaves hang downward like shingles; no flat cards.
 const tiers=[
  [9,.28,.142,.30,.335,.139,.285,.055,.62],
  [9,.47,.118,.43,.453,.164,.269,.065,.73],
  [8,.17,.085,.565,.500,.162,.217,.078,.85],
  [8,.392,.058,.688,.466,.133,.125,.066,.92],
  [4,0,.018,.766,.527,.173,.108,.058,1.14],
  [4,Math.PI/4,.018,.802,.374,.122,.088,.048,1.18]
 ];
 for(const [row,[count,shift,r,y,L,W,drop,arch,light]] of tiers.entries())for(let j=0;j<count;j++){
  const seed=(j+1)*7.74+row*13.51,main=row>=4;
  leaf(j*tau/count+shift+(main?0:.043*Math.sin(seed)),r,y+.009*Math.cos(seed),
   L*(1+.038*Math.sin(seed*2.2)),W*(1+.055*Math.sin(seed)),drop,arch,
   light*(1+.065*Math.cos(seed*1.57)),main?.008*Math.sin(seed):.042*Math.sin(seed));
 }
 assert.equal(seeds.length,42);
 return m;
}
 const mesh=layeredBush();
 if(game){
  // Fit the horizontal envelope to the original occupied tile. Preserve
  // the studio height, center pivot and all 42 leaf sweeps.
  const radius=Math.max(...mesh.p.map(([x,,z])=>Math.max(Math.abs(x),Math.abs(z))));
  const scale=Math.min(1,.50/radius);
  mesh.p=mesh.p.map(([x,y,z])=>[x*scale,y,z*scale]);
 }
 return mesh;
}
