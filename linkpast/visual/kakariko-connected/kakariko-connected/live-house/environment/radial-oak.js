// Single Castle West study. Native bark tips and crown profile are generated
// privately from one registered tree stamp. Root depth on the back is inferred.
function radialOakStudy(profile,x,y,z,ground,put,style="swell"){
 const N=72, tau=2*Math.PI;
 const directions=profile.tips.flatMap(([u,v])=>[[u,v],[u,-v]]).map(([u,v])=>[Math.atan2(v,u),Math.hypot(u,v)/16]);
 const lo=profile.bark.map(c=>c/255), crown=profile.leaf.map(rgb=>rgb.map(c=>c/255));
 const mix=(a,b,w)=>a.map((c,i)=>c+(b[i]-c)*w);
 function lobe(a){
  return Math.max(...directions.map(([b,r])=>{
   const d=Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
   // Separately rounded shoulders, with a real valley between spokes.
   return Math.max(0,Math.cos(Math.min(1,d/.39)*Math.PI/2))**1.8*Math.max(0,r-.29);
  }));
 }
 const legacyWood=[[0,.29,1],[.09,.31,.87],[.23,.37,.57],[.43,.44,.24],[.62,.44,.06],
              [.82,.37,0],[1.04,.39,0],[1.23,.52,0],[1.47,.57,0],[1.63,.48,0],[1.92,.31,0],[2.12,.19,0]];
 const old=style==="v1";
 // Preserve the original six root tips and base rings. The exposed stem
 // contracts above their shoulders and swells to nearly twice its old radius.
 const woody=old?legacyWood:[...legacyWood.slice(0,5),[.76,.34,.014],[.86,.33,0],
  [.98,.47,0],[1.08,.69,0],[1.21,.91,0],[1.36,1.03,0],[1.47,1.03,0],
  [1.59,.96,0],[1.71,.80,0],[1.83,.57,0],[1.94,.34,0],[2.10,.27,0]];
 const leaf=old?profile.crown.map(([height,r,bands])=>[height,r/16,bands]):
  profile.layeredCrown.map(([height,r,bands,edge])=>[height,r/16,bands,edge]);
 const greenPeak=profile.leaf[1].map(c=>c/255), darkRim=crown[0].map(c=>c*.57);
 const floor=(X,Z)=>ground(X,Z)??y;
 function shell(rings,isLeaf){
  const pts=[], norms=[], shades=[], faces=[];
  for(const [h,b,amount,edge=0] of rings)for(let i=0;i<N;i++){
   const a=tau*i/N;
   const ripple=old?0:(.011*Math.cos(6*a+h*2.8)+.009*Math.sin(a*11-h*3.9));
   const r=isLeaf?b*(1+ripple*(1-edge*.70)): b+lobe(a)*amount;
   const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;
   const base=isLeaf?y:floor(X,Z)*Math.max(0,1-h/.65)+y*Math.min(1,h/.65);
   const scallop=isLeaf&&!old?b*(.014*Math.cos(a*8+h*3.6)+.009*Math.sin(a*5)) : 0;
   pts.push([X,base+h+scallop-(isLeaf?0:.024),Z]);norms.push([0,0,0]);
   const variegation=.065*Math.sin(a*13+h*14)+.052*Math.cos(a*17-h*9);
   const tone=isLeaf?(old?mix(crown[0],crown[1],amount):
    mix(mix(crown[0],greenPeak,Math.max(0,Math.min(1,amount+variegation))),darkRim,edge)):
    lo.map(v=>v*(.88+.14*Math.cos(a*6)+.11*Math.min(1,h)));
   shades.push(tone);
  }
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<N;k++){
   const n=(k+1)%N,a=j*N+k,b=a+N,c=(j+1)*N+n,d=j*N+n;
   faces.push([a,b,c,d]);
  }
  // Crown poles are tapered rings, not large flat lids.
  for(const [j,h,flip] of [[0,rings[0][0],true],[rings.length-1,rings.at(-1)[0],false]]){
   if(!isLeaf&&!flip)continue;
   const idx=pts.length;
   pts.push([x,y+h-(isLeaf?0:.03),z]);norms.push([0,0,0]);shades.push(shades[j*N]);
   for(let i=0;i<N;i++){
    const a=j*N+i,b=j*N+(i+1)%N;
    faces.push(flip?[idx,a,b,b]:[idx,b,a,a]);
   }
  }
  for(const f of faces){
   const [a,b,c]=f.map(i=>pts[i]), u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   for(const i of new Set(f))for(let k=0;k<3;k++)norms[i][k]+=n[k];
  }
  for(const f of faces)put(f.map(i=>pts[i]),f.map(i=>{
   const n=norms[i],l=Math.hypot(...n)||1;return n.map(v=>v/l);
  }),f.map(i=>shades[i]),isLeaf?8:5);
 }
 shell(woody,false);shell(leaf,true);
}
