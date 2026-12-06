// Shared Castle West oak. Native bark tips and crown profile are generated
// privately from one registered tree stamp. Root depth on the back is inferred.
function radialOakStudy(profile,x,y,z,ground,put,style="umbrella",seed=0){
 const N=72, tau=2*Math.PI;
 const tapered=style==="taper", varied=style==="knots"||tapered, umbrella=style==="umbrella"||varied;
 const clamp=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 // Low-frequency, coherent variation in world-placement seeded local space.
 const hash=k=>{const v=Math.sin((seed+17)*24.7151+k*83.17)*46139.215;return v-Math.floor(v);};
 const warp=(a,h,k)=>.55*Math.sin(a*2.0+h*1.7+hash(k)*tau)
   +.31*Math.cos(a*3.0-h*2.15+hash(k+1)*tau)+.14*Math.sin(a*7+h*4.2+hash(k+2)*tau);
 const dAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const knobs=[
  [1.22+hash(6)*.65,1.22+hash(7)*.22,.24,.18,.16],
  [3.70+hash(8)*.82,1.24+hash(9)*.23,.23,.19,.13],
  [5.45+hash(10)*.57,1.40+hash(11)*.21,.21,.15,.105],
  [.48+hash(12)*.31,.45+hash(13)*.11,.20,.13,.105],
 ];
 function knots(a,h){
  let raise=0,dark=0,rim=0;
  for(const [p,y,w,t,b] of knobs){
   const v=(h-y)/t,u=(dAngle(a,p)+v*.025)/w,dist=(u*u+v*v);
   raise+=b*(1.24*Math.exp(-dist*.61)-.60*Math.exp(-dist*5.7));
   dark=Math.max(dark,Math.exp(-dist*4.2));
   rim=Math.max(rim,Math.exp(-((Math.sqrt(dist)-.67)**2)*19));
  }
  return [raise,dark,rim];
 }
 const directions=(umbrella?profile.tips:profile.tips.flatMap(([u,v])=>[[u,v],[u,-v]])).map(([u,v])=>[Math.atan2(v,u),Math.hypot(u,v)/16]);
 // Five smaller rear roots are modeled, not identified in the stamp.
 // Keep the three registered front tips exact, and do not add extra branches.
 const rear=tapered?[[3.39,.85],[4.02,.94],[4.68,.94],[5.35,.9],[5.98,.82]]:[];
 const wrap=[...directions,...rear];
 const lo=profile.bark.map(c=>c/255), crown=profile.leaf.map(rgb=>rgb.map(c=>c/255));
 const mix=(a,b,w)=>a.map((c,i)=>c+(b[i]-c)*w);
 function lobe(a,h=0){
  return Math.max(...wrap.map(([b,r],i)=>{
   const rise=varied?smooth(h/.28)*(1-smooth((h-.45)/.36)):0;
   const curl=rise*(hash(20+i)-.5)*.24;
   const spread=(i<directions.length?.39:.24)+rise*(.16+(hash(24+i)-.5)*.12);
   const d=Math.abs(dAngle(a,b+curl));
   // Separately rounded shoulders, with a real valley between spokes.
   return Math.max(0,Math.cos(Math.min(1,d/spread)*Math.PI/2))**1.8*Math.max(0,r-.29);
  }));
 }
 const legacyWood=[[0,.29,1],[.09,.31,.87],[.23,.37,.57],[.43,.44,.24],[.62,.44,.06],
              [.82,.37,0],[1.04,.39,0],[1.23,.52,0],[1.47,.57,0],[1.63,.48,0],[1.92,.31,0],[2.12,.19,0]];
 const old=style==="v1";
 // Preserve the original six root tips and base rings. The exposed stem
 // contracts above their shoulders and swells to nearly twice its old radius.
 const woody=tapered?[[0,.29,1],[.09,.43,.87],[.23,.65,.58],[.36,.87,.29],
  [.50,.98,.13],[.68,1.01,.065],[.83,1.015,.018],[1,1.005,0],[1.18,.982,0],[1.35,.934,0],
  [1.53,.86,0],[1.72,.75,0],[1.91,.60,0],[2.11,.46,0],[2.36,.31,0],[2.58,.19,0],[2.80,.12,0]]:
  old?legacyWood:[...legacyWood.slice(0,5),[.76,.34,.014],[.86,.33,0],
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
   const [r,H,W,S]=limb[j], t=i*2*Math.PI/10, c=Math.cos(t),f=Math.sin(t);
   const h=H+(varied?(hash(34+index)-.5)*.10*Math.sin(r/1.62*Math.PI):0);
   const w=W*(varied?.92+hash(41+index)*.16:1),s=S*(varied?.75+hash(45+index)*.55:1);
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
  if(varied&&!isLeaf){
   // Add subdivisions for the bark eyes without duplicating the runtime asset.
   rings=rings.flatMap((a,i)=>{
    if(!i)return [a];
    const prev=rings[i-1], count=Math.ceil((a[0]-prev[0])/.045);
    return Array.from({length:count},(_,j)=>prev.map((v,k)=>v+(a[k]-v)*(j+1)/count));
   });
  }
  const pts=[], norms=[], shades=[], faces=[];
  for(const [h,b,amount,edge=0] of rings)for(let i=0;i<N;i++){
   const a=tau*i/N;
   const flex=varied&&!isLeaf?smooth((h-.055)/.36):0;
   const k=varied&&!isLeaf?knots(a,h):[0,0,0];
   const ripple=old?0:(.011*Math.cos(6*a+h*2.8)+.009*Math.sin(a*11-h*3.9));
   const leafNoise=varied?.038*warp(a,h,1):0;
   const broadRoot=varied?1+.34*smooth(h/.22)*(1-smooth((h-.35)/.35)):1;
   const want=b+(lobe(a,h)*amount)*broadRoot+flex*((tapered?.58:1)*k[0]+.052*warp(a,h,4));
   const behind=tapered&&Math.sin(a)<-.08;
   const r=isLeaf?b*(1+(ripple+leafNoise)*(1-edge*.70)):
    umbrella&&h<=.23&&!behind?Math.min(want,groundLimit[i]):Math.max(.065,want);
   const drift=(varied?Math.sin(h*.98)*.075*smooth(h/.9):0);
   const X=x+Math.cos(a)*r+drift*Math.cos(hash(14)*tau),Z=z+Math.sin(a)*r+drift*Math.sin(hash(14)*tau);
   const base=isLeaf?y:floor(X,Z)*Math.max(0,1-h/.65)+y*Math.min(1,h/.65);
   const scallop=isLeaf&&!old?b*(.014*Math.cos(a*8+h*3.6)+.009*Math.sin(a*5)+.031*(varied?warp(a,h,18):0)) : 0;
   pts.push([X,base+h+scallop-(isLeaf?0:.024),Z]);norms.push([0,0,0]);
   const variegation=.065*Math.sin(a*13+h*14)+.052*Math.cos(a*17-h*9)+(varied?.075*warp(a,h,16):0);
   const barkTone=.88+.14*Math.cos(a*6)+.11*Math.min(1,h)+flex*(.24*k[2]-.43*k[1]+.095*warp(a,h,13));
   const tone=isLeaf?(old?mix(crown[0],crown[1],amount):
    mix(mix(crown[0],greenPeak,clamp(amount+variegation)),darkRim,edge)):
    lo.map(v=>clamp(v*barkTone));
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
