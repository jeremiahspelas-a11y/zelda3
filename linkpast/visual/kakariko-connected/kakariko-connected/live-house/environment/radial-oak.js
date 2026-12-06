// Single Castle West study. Native bark tips and crown profile are generated
// privately from one registered tree stamp. Root depth on the back is inferred.
function radialOakStudy(profile,x,y,z,ground,put,style="umbrella"){
 const N=72, tau=2*Math.PI;
 const umbrella=style==="umbrella";
 const directions=(umbrella?profile.tips:profile.tips.flatMap(([u,v])=>[[u,v],[u,-v]])).map(([u,v])=>[Math.atan2(v,u),Math.hypot(u,v)/16]);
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
  [1.59,.96,0],[1.71,.80,0],[1.83,.57,0],[1.94,.34,0],[2.10,.27,0],...(umbrella?[[2.32,.23,0],[2.58,.16,0],[2.80,.12,0]]:[])];
 const leaf=old?profile.crown.map(([height,r,bands])=>[height,r/16,bands]):
  (umbrella?profile.umbrellaCrown:profile.layeredCrown).map(([height,r,bands,edge])=>[height,r/16,bands,edge]);
 const greenPeak=profile.leaf[1].map(c=>c/255), darkRim=crown[0].map(c=>c*.57);
 // Keep the terrain contact inside the observed sprite. Trace a ray from
 // the trunk center and stop as soon as it leaves the connected bark pixels.
 const rootCells=new Set();
 if(umbrella)for(const [j,l,r] of profile.groundRuns)
  for(let i=l;i<r;i++)rootCells.add(i+","+j);
 const rootPad=umbrella?[[0,0]]:[];
 const connected=new Set(rootPad.map(p=>p.join(",")));
 for(let k=0;k<rootPad.length;k++){
  const [a,b]=rootPad[k];
  for(const [u,v] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
   const key=u+","+v;
   if(rootCells.has(key)&&!connected.has(key)){connected.add(key);rootPad.push([u,v]);}
  }
 }
 const owns=(u,v)=>connected.has(u+","+v);
 const groundLimit=Array.from({length:N},(_,i)=>{
  if(!umbrella)return Infinity;
  const rad=tau*i/N,c=Math.cos(rad),s=Math.sin(rad);
  for(let p=.125;p<=36;p+=.125)
   if(!owns(Math.floor(c*p),Math.floor(s*p)))return (p-.125)/16;
  return 36/16;
 });
 const floor=(X,Z)=>ground(X,Z)??y;
 function groundTrace(){
  const xy=(u,v)=>{
   const X=x+u/16,Z=z+v/16;
   const inner=owns(u,v)&&owns(u-1,v)&&owns(u,v-1)&&owns(u-1,v-1);
   return [X,floor(X,Z)+(inner?.018:.003),Z];
  };
  for(const [u,v] of rootPad){
   const q=[xy(u,v),xy(u,v+1),xy(u+1,v+1),xy(u+1,v)];
   const tint=lo.map(t=>t*.82);
   put(q,Array(4).fill([0,1,0]),Array(4).fill(tint),5);
  }
 }
 function branch(a,index){
  const dir=[Math.cos(a),Math.sin(a)], fork=[-dir[1],dir[0]], sign=index%2?-1:1;
  const limb=[[.16,1.94,.16,0],[.32,2.08,.152,.018],[.61,2.21,.123,.07],
   [.89,2.29,.103,.11],[1.14,2.37,.076,.125],[1.38,2.46,.053,.103],[1.62,2.46,.030,.073]];
  function ring(j,i){
   const [r,h,w,s]=limb[j], t=i*2*Math.PI/10, c=Math.cos(t),f=Math.sin(t);
   const prev=limb[Math.max(0,j-1)],next=limb[Math.min(limb.length-1,j+1)];
   const slope=(next[1]-prev[1])/Math.max(.01,next[0]-prev[0]),l=Math.hypot(1,slope);
   const u=r-f*w*slope/l, v=s*sign+w*c;
   return [[x+dir[0]*u+fork[0]*v,y+h+f*w/l,z+dir[1]*u+fork[1]*v],
    [fork[0]*c-dir[0]*f*slope/l,f/l,fork[1]*c-dir[1]*f*slope/l],
    lo.map(v=>v*(.8+.24*Math.max(0,f)))];
  }
  for(let j=0;j<limb.length-1;j++)for(let i=0;i<10;i++){
   const q=[ring(j,i),ring(j+1,i),ring(j+1,i+1),ring(j,i+1)];
   put(q.map(v=>v[0]),q.map(v=>v[1]),q.map(v=>v[2]),5);
  }
 }
 function shell(rings,isLeaf){
  const pts=[], norms=[], shades=[], faces=[];
  for(const [h,b,amount,edge=0] of rings)for(let i=0;i<N;i++){
   const a=tau*i/N;
   const ripple=old?0:(.011*Math.cos(6*a+h*2.8)+.009*Math.sin(a*11-h*3.9));
   const want=b+lobe(a)*amount;
   const r=isLeaf?b*(1+ripple*(1-edge*.70)):
    umbrella&&h<=.23?Math.min(want,groundLimit[i]):want;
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
 if(umbrella)groundTrace();shell(woody,false);if(umbrella)directions.forEach(([angle],i)=>branch(angle,i));shell(leaf,true);
}
