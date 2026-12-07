// One family of eight root sweeps. The traced toes keep the same heading and
// reach. Curvature changes sign across the sweep and goes to zero at each tip.
function sculptOakRootProfile(directions,seed){
 const salt=(i,j)=>{
  const n=Math.sin((seed+31)*.17321+i*31.359+j*49.13)*47961.317;
  return n-Math.floor(n);
 };
 return directions.map(([a,r],i)=>{
  const curve=(i%3===1?-1:1)*(.115+.086*salt(i,0));
  const swell=[.55,.71,.61,.48,.64,.76,.57,.69][i]+(salt(i,1)-.5)*.07;
  const width=.239+.055*salt(i,2),rise=.136+.096*salt(i,3);
  const off=t=>t<=0||t>=1?0:curve*Math.sin(Math.PI*t)*(.75+(t-.5)*1.0)
   +.042*Math.sin(t*Math.PI*2+salt(i,4)*Math.PI)*Math.sin(Math.PI*t);
  const radius=t=>{const peak=Math.exp(-((t-swell)**2)/.039);
   return Math.max(.049, (.055+width*peak)*Math.min(1,Math.max(0,(1.04-t)/.14)));
  };
  return {a,r,swell,width,rise,off,radius};
 });
}
// The observed middle toe sets the phase. Use the lengths and body language
// of the three traced toes as templates, not their uneven projected angles.
function evenOakRootProfile(tips,seed){
 const polar=tips.map(([x,z])=>[Math.atan2(z,x),Math.hypot(x,z)/16]).sort((a,b)=>a[0]-b[0]);
 const phase=polar[1][0]-Math.PI/4;
 const reaches=[polar[0][1],polar[1][1],polar[2][1],polar[1][1]*1.08,
  polar[0][1]*.85,polar[1][1]*1.13,polar[2][1]*.88,polar[1][1]*1.08];
 return sculptOakRootProfile(reaches.map((r,i)=>[phase+i*Math.PI/4,r]),seed);
}
// Placement is shared by visible geometry and its movement collider.
function castleOakPlacement({base:[px,pz]}){
 return {x:px/16-32,z:pz/16-128,seed:(Math.imul(px-32,73856093)^Math.imul(pz-61,19349663))>>>0};
}
// Shared Castle West oak. Native bark tips and crown profile are generated
// privately from one registered tree stamp. Root depth on the back is inferred.
function radialOakStudy(profile,x,y,z,ground,put,style="umbrella",seed=0,woodOnly=false,game=false){
 const N=game?24:72, tau=2*Math.PI;
 const even=style==="even", writhe=style==="writhe", outer=style==="outer"||writhe||even, rounded=style==="smooth"||outer, joined=style==="join"||rounded, fused=style==="cap"||joined, tapered=style==="taper"||fused, varied=style==="knots"||tapered, umbrella=style==="umbrella"||varied;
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
 const rear=outer?[[3.39,1.21],[4.02,1.24],[4.68,1.30],[5.35,1.23],[5.98,1.15]]:
  tapered?[[3.39,.85],[4.02,.94],[4.68,.94],[5.35,.9],[5.98,.82]]:[];
 const evenRoots=even?evenOakRootProfile(profile.tips,seed):null;
 const wrap=even?evenRoots.map(({a,r})=>[a,r]):[...directions,...rear];
 const roots=writhe?sculptOakRootProfile(wrap,seed):null;
 function rootSample(root,U,V){
  const c=Math.cos(root.a),s=Math.sin(root.a),t=(U*c+V*s)/root.r;
  return [t,Math.abs(-U*s+V*c-root.off(t))/root.radius(t)];
 }
 function rearSwept(U,V){
  return roots.slice(3).some(root=>{const [t,d]=rootSample(root,U,V);return t>=.21&&t<=1.02&&d<=1;});
 }
 function sculptRelief(U,V){
  return Math.max(0,...roots.map(root=>{
   const [t,d]=rootSample(root,U,V);
   if(t<=.23||t>=1.01||d>=1.35)return 0;
   const along=Math.exp(-((t-root.swell)**2)/.051)*smooth((1.015-t)/.20)*smooth((t-.23)/.17);
   const cross=Math.max(0,1-(d/1.35)**2)**1.45;
   return root.rise*along*cross;
  }));
 }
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
 const half=profile.canopyWidthPx*.5;
 const capCrown=[...profile.umbrellaCrown.slice(0,10),[2.39,half-.02,.15,.63],[2.55,half-.08,.22,.49],
  [2.71,half-.39,.31,.25],[2.85,half-.78,.51,.10],[2.96,half-1.65,.82,0],
  [3.03,half-2.81,.58,0],[3.08,half-4.45,.27,0],[3.20,half-6.08,.37,0],
  [3.31,half-7.89,.77,0],[3.39,half-9.48,.64,0],[3.46,half-11.18,.28,0],
  [3.55,half-13.22,.34,0],[3.67,half-15.59,.48,0],[3.79,half-18.01,.79,0],
  [3.88,half-20.02,.63,0],[3.97,half-22.08,.37,0],[4.08,half-24.81,.50,0],
  [4.19,half-27.08,.69,0],[4.27,half-28.8,.72,0],[4.315,half-30.38,.69,0],[4.329,.22,.63,0]];
 const leaf=old?profile.crown.map(([height,r,bands])=>[height,r/16,bands]):
  (fused?capCrown:umbrella?profile.umbrellaCrown:profile.layeredCrown).map(([height,r,bands,edge])=>[height,r/16,bands,edge]);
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
 // Use one bark field over the root skin and trunk instead of tinting the
 // ground-to-stem graft as a separate piece.
 function bark(a,h,k,flex){
  const v=.88+.14*Math.cos(a*6)+.11*Math.min(1,h)
   +flex*(.24*k[2]-.43*k[1]+.095*warp(a,h,13));
  return lo.map(c=>clamp(c*v));
 }
 const flare=a=>clamp(lobe(a,.32)/.96);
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
 let neck=null;
 function shell(rings,isLeaf){
  const welded=fused&&!isLeaf&&!even;
  if(welded)rings=joined?
   [[.382,1.033,.092],[.455,1.010,.066],...rings.filter(r=>r[0]>=.50)]:
   [[.385,.70,.12],[.447,.84,.11],...rings.filter(r=>r[0]>=.50)];
  if(even&&!isLeaf)rings=[
   [-.023,.710,1],[.015,.710,1],[.052,.724,.980],[.094,.742,.930],
   [.14,.768,.838],[.19,.808,.706],[.25,.870,.515],[.32,.951,.265],
   [.38,1.023,.079],[.455,1.010,.025],...rings.filter(r=>r[0]>=.50).map(([h,b])=>[h,b,0])];
  if(outer&&!isLeaf)rings=[...rings.filter(([h])=>h<=2.36),[2.55,.30,0],[2.743,.286,0]];
  if(outer&&isLeaf)rings=rings.slice(1);
  if(game){
   // Keep the tapered collar, every root-sweep stage, and the rim/center.
   // Only decimate intermediate surface rings.
   rings=rings.filter(([h],i)=>!i||i===rings.length-1||
    (isLeaf?i%2===0:h<.38?i%2===0:i%2===1));
  }
  if(varied&&!isLeaf&&!game){
   // Add subdivisions for the bark eyes without duplicating the runtime asset.
   rings=rings.flatMap((a,i)=>{
    if(!i)return [a];
    const prev=rings[i-1],count=Math.ceil((a[0]-prev[0])/.045);
    return Array.from({length:count},(_,j)=>prev.map((v,k)=>v+(a[k]-v)*(j+1)/count));
   });
  }
  const pts=[], norms=[], shades=[], faces=[];
  const add=(position,color)=>{const id=pts.length;pts.push(position);norms.push([0,0,0]);shades.push(color);return id;};
  let liveLoop=null,M=N,angles=null;
  if(welded){
   const cells=new Set(connected), coords=[...rootPad];
   // The rear roots stay inside the already-solid native area. The visible
   // front cells are never changed. Weld the square collar to the grid skin.
   for(let V=outer?-24:-19;V<0;V++)for(let U=-22;U<22;U++){
    const key=U+","+V;if(cells.has(key))continue;
    const u=U+.5,v=V+.5,a=Math.atan2(v,u),r=Math.hypot(u,v)/16;
    if((writhe? r<=.56||rearSwept(u/16,v/16):r<=.450+.92*lobe(a,.02))||Math.max(Math.abs(u),Math.abs(v))<=7.5){cells.add(key);coords.push([U,V]);}
   }
   if(writhe){
    const nbr=([u,v])=>[[u+1,v],[u-1,v],[u,v+1],[u,v-1]];
    const flood=(queue,pass)=>{
     const reached=new Set(queue.map(p=>p.join(",")));
     for(let k=0;k<queue.length;k++)for(const p of nbr(queue[k])){
      const id=p.join(",");if(!reached.has(id)&&pass(p,id)){reached.add(id);queue.push(p);}
     }
     return reached;
    };
    // The curved toes can enclose a one-pixel basin in the source-resolution
    // grid. Fill only enclosed rear silence; never edit the traced front.
    const exterior=flood([[-23,-25]],([u,v],id)=>u>=-23&&u<=23&&v>=-25&&v<=1&&!cells.has(id));
    for(let v=-24;v<0;v++)for(let u=-22;u<22;u++){
     const k=u+","+v;
     if(!exterior.has(k)&&!cells.has(k)){cells.add(k);coords.push([u,v]);}
    }
    const live=flood([[0,0]],(_,id)=>cells.has(id));
    for(let i=coords.length-1;i>=0;i--){
     const k=coords[i].join(",");
     if(!live.has(k)){cells.delete(k);coords.splice(i,1);}
    }
   }
   const has=(u,v)=>cells.has(u+","+v), block=7;
   const inner=(u,v)=>has(u,v)&&has(u-1,v)&&has(u,v-1)&&has(u-1,v-1);
   const outline=new Map(), graph=new Map(), original=new Map();
   const edge=(a,b)=>{
    const A=a.join(","),B=b.join(",");
    if(!graph.has(A)){graph.set(A,new Set());original.set(A,a);}
    if(!graph.has(B)){graph.set(B,new Set());original.set(B,b);}
    graph.get(A).add(B);graph.get(B).add(A);
   };
   if(rounded){
    for(const [u,v] of coords){
     if(!has(u-1,v))edge([u,v],[u,v+1]);
     if(!has(u+1,v))edge([u+1,v],[u+1,v+1]);
     if(!has(u,v-1))edge([u,v],[u+1,v]);
     if(!has(u,v+1))edge([u,v+1],[u+1,v+1]);
    }
    for(const [k,p] of original)outline.set(k,p);
    // Smooth only the outside marching-grid contour. The root base and
    // sidewall share these points; no cracks or decal overlap are introduced.
    // Bounded relaxation stays under one source pixel and retains the lobes.
    for(const f of [.56,.56,.52,.48,-.28]){
     const next=new Map();
     for(const [k,p] of outline){
      const ns=[...graph.get(k)];
      if(ns.length!==2){next.set(k,p);continue;}
      const a=outline.get(ns[0]),b=outline.get(ns[1]),g=original.get(k);
      const q=p.map((v,j)=>v+f*((a[j]+b[j])*.5-v));
      const d=Math.hypot(q[0]-g[0],q[1]-g[1]),s=Math.min(1,.72/(d||1));
      next.set(k,g.map((v,j)=>v+(q[j]-v)*s));
     }
     for(const [k,p] of next)outline.set(k,p);
    }
   }
   const grid=new Map(), gridId=(u,v,top)=>{
    const key=[u,v,top].join(",");
    if(grid.has(key))return grid.get(key);
    const r=Math.hypot(u,v)/16,a=Math.atan2(v,u), S=Math.max(Math.abs(u),Math.abs(v));
    const seam=S===block;
    // Round the top collar out toward the stem. The outer rim and the
    // underside remain in exact pixel-map coordinates.
    const ridge=flare(a), radius=joined?1.049+.11*ridge:.65;
    const easing=joined?smooth(1-Math.abs(S-block)/7):Math.max(0,1-Math.abs(S-block)/5);
    const spreadWarp=top&&inner(u,v)?Math.max(0,radius-r)*easing:0;
    const [pu,pv]=outline.get(u+","+v)??[u,v];
    const X=x+pu/16+Math.cos(a)*spreadWarp,Z=z+pv/16+Math.sin(a)*spreadWarp;
    const spread=.49+1.06*lobe(a,.17), body=clamp(1-r/Math.max(.55,spread));
    const g=inner(u,v)?(.065+.38*body+.032*warp(a,r,29)+(writhe?sculptRelief(u/16,v/16):0)):0;
    const surface=joined&&inner(u,v)?g+( .296+.11*ridge-g)*easing:g+.009;
    const local=top?(seam?.296+(joined?.11*ridge:0):surface):-.023;
    const color=joined?bark(a,Math.max(0,local),knots(a,local),smooth(local/.36)):
     lo.map(t=>t*(.74+.26*body+.06*warp(a,r,30)));
    const n=add([X,floor(X,Z)+local,Z],color);grid.set(key,n);return n;
   };
   for(const [u,v] of coords){
    const rim=[[u,v],[u,v+1],[u+1,v+1],[u+1,v]];
    const B=rim.map(([u,v])=>gridId(u,v,false)),T=rim.map(([u,v])=>gridId(u,v,true));
    faces.push([...B].reverse());
    if(!(u>=-block&&u<block&&v>=-block&&v<block))faces.push(T);
    for(const [i,j,du,dv] of [[0,1,-1,0],[1,2,0,1],[2,3,1,0],[3,0,0,-1]])
     if(!has(u+du,v+dv))faces.push([B[i],B[j],T[j],T[i]]);
   }
   const square=[];
   for(let i=0;i<block;i++)square.push([block,i]);
   for(let i=block;i>-block;i--)square.push([i,block]);
   for(let i=block;i>-block;i--)square.push([-block,i]);
   for(let i=-block;i<block;i++)square.push([i,-block]);
   for(let i=-block;i<0;i++)square.push([block,i]);
   M=square.length; angles=square.map(([u,v])=>Math.atan2(v,u));
   liveLoop=square.map(([u,v])=>gridId(u,v,true));
  }
  if(even&&!isLeaf)angles=Array.from({length:M},(_,i)=>i*tau/M);
  if(outer&&isLeaf){angles=neck.angles;M=angles.length;}
  const offset=pts.length;
  for(const [row,[h,b,amount,edge=0]] of rings.entries())for(let i=0;i<M;i++){
   const a=angles?angles[i]:tau*i/M+(game&&even?evenRoots[0].a:0);
   const flex=varied&&!isLeaf?smooth((h-.055)/.36):0;
   const k=varied&&!isLeaf?knots(a,h):[0,0,0];
   const ripple=old?0:(.011*Math.cos(6*a+h*2.8)+.009*Math.sin(a*11-h*3.9));
   const leafNoise=varied?.038*warp(a,h,1):0;
   const broadRoot=varied?1+.34*smooth(h/.22)*(1-smooth((h-.35)/.35)):1;
   const want=b+(lobe(a,h)*amount)*broadRoot+flex*((tapered?.58:1)*k[0]+.052*warp(a,h,4));
   const behind=tapered&&Math.sin(a)<-.08;
   const evenLobe=even&&!isLeaf&&amount>0?Math.max(0,...evenRoots.map(root=>{
    // Every root has the same 45-degree spoke center and collar; between
    // toe and collar the continuous surface can lean and swell individually.
    const turn=root.off(clamp(1-amount))*1.0;
    const d=Math.abs(dAngle(a,root.a+turn));
    const w=.245+(root.width-.24)*.63+.058*Math.sin(amount*Math.PI);
    const bell=Math.cos(Math.min(1,d/w)*Math.PI/2)**1.3;
    const bulge=smooth(h/.09)*(1-smooth((h-.13)/.18))*(root.rise-.09);
    return Math.max(0,root.r-.710+bulge)*bell;
   })):0;
   const shaped=b+amount*evenLobe+(amount<.99?flex*(.36*k[0]+.039*warp(a,h,4)):0);
   const r=even&&!isLeaf?shaped:isLeaf?b*(1+(ripple+leafNoise)*(1-edge*.70)):
    umbrella&&h<=.23&&!behind?Math.min(want,groundLimit[i]):Math.max(.065,want);
   const drift=(varied?Math.sin(h*.98)*.075*smooth(h/.9):0);
   const X=x+Math.cos(a)*r+drift*Math.cos(hash(14)*tau),Z=z+Math.sin(a)*r+drift*Math.sin(hash(14)*tau);
   const base=even&&!isLeaf&&row<=1?floor(X,Z):isLeaf?y:floor(X,Z)*Math.max(0,1-h/.65)+y*Math.min(1,h/.65);
   const scallop=isLeaf&&!old?b*(.014*Math.cos(a*8+h*3.6)+.009*Math.sin(a*5)+.031*(varied?warp(a,h,18):0)) : 0;
   const rise=joined&&!isLeaf&&!even?.11*flare(a)*(1-smooth((h-.38)/.40)):0;
   const position=outer&&isLeaf&&row===0?neck.points[i]:
    [X,base+h+rise+scallop-(isLeaf||even?0:.024),Z];
   const variegation=.065*Math.sin(a*13+h*14)+.052*Math.cos(a*17-h*9)+(varied?.075*warp(a,h,16):0);
   const tone=isLeaf?(old?mix(crown[0],crown[1],amount):
    mix(mix(crown[0],greenPeak,clamp(amount+variegation)),darkRim,edge)):
    bark(a,h+rise,k,flex);
   add(position,tone);
  }
  if(liveLoop)for(let k=0;k<M;k++){
   const n=(k+1)%M;faces.push([liveLoop[k],offset+k,offset+n,liveLoop[n]]);
  }
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<M;k++){
   const n=(k+1)%M,a=offset+j*M+k,b=a+M,c=offset+(j+1)*M+n,d=offset+j*M+n;
   faces.push([a,b,c,d]);
  }
  if(outer&&!isLeaf)neck={angles,points:pts.slice(offset+(rings.length-1)*M,offset+rings.length*M)};
  // A shared neck loop takes the place of the internal wooden lid and
  // foliage bottom cap; only the final outside shell is emitted.
  // Crown poles are tapered rings, not large flat lids.
  for(const [j,h,flip] of [[0,rings[0][0],true],[rings.length-1,rings.at(-1)[0],false]]){
   if(welded&&flip||!welded&&!isLeaf&&!flip||outer&&(isLeaf===flip)&&!(even&&!isLeaf&&flip))continue;
   const idx=pts.length;
   pts.push([x,y+h-(isLeaf||even?0:.03),z]);norms.push([0,0,0]);shades.push(shades[offset+j*M]);
   for(let i=0;i<M;i++){
    const a=offset+j*M+i,b=offset+j*M+(i+1)%M;
    faces.push(flip?[idx,a,b,b]:[idx,b,a,a]);
   }
  }
  if(joined&&welded){
   // Relax only the root shoulder using neighbors across the same topology.
   // Source ground pixels, the upper bole and the cap stay pinned.
   const links=pts.map(()=>new Set());
   for(const f of faces)for(let i=0;i<4;i++){
    const u=f[i],v=f[(i+1)%4];if(u!==v){links[u].add(v);links[v].add(u);}
   }
   const weights=pts.map(([X,Y,Z])=>{
    const h=Y-floor(X,Z);
    return .30*smooth((h-.12)/.16)*(1-smooth((h-.49)/.18));
   });
   for(let pass=0;pass<4;pass++){
    const positions=pts.map((p,i)=>{
     const w=weights[i],n=[...links[i]];if(w===0||!n.length)return p;
     return p.map((c,j)=>c+w*(n.reduce((t,k)=>t+pts[k][j],0)/n.length-c));
    });
    for(let i=0;i<pts.length;i++)pts[i]=positions[i];
   }
  }
  if(woodOnly){for(const f of faces)put(f.map(i=>pts[i]),null,null,5);return;}
  for(const f of faces){
   const [a,b,c]=f.map(i=>pts[i]), u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   for(const i of new Set(f))for(let k=0;k<3;k++)norms[i][k]+=n[k];
  }
  for(const f of faces)put(f.map(i=>pts[i]),f.map(i=>{
   const n=norms[i],l=Math.hypot(...n)||1;return n.map(v=>v/l);
  }),f.map(i=>shades[i]),isLeaf?8:5);
 }
 if(umbrella&&!fused)groundTrace();shell(woody,false);if(umbrella&&!outer)directions.forEach(([angle],i)=>branch(angle,i));if(!woodOnly)shell(leaf,true);
}
