// Source registration: Light World cell 19, origin [64,-64], 16 px/unit.
// These relative tiers are interpreted from the sprite and collision, not ROM height values.
function sanctuaryGrade(x,z,base){
 const u=x-64,v=z+64;
 const smooth=t=>{const q=Math.min(1,Math.max(0,t));return q*q*(3-2*q);};
 if(u<=0||u>=35||v<=-2||v>=33)return base;
 // Forecourt and the road are level, including the west trail where it meets Northern Pond.
 const gradeMask=smooth((u+.05)/2.8)*smooth((35-u)/4)*smooth((v+2)/4)*smooth((33-v)/5);
 const terraceBottom=u<3.2?18.6:u<7.5?18.6+(u-3.2)*.78:u<9.2?21.95:21.95-(u-9.2)*.95;
 const shelf=smooth((u-.12)/2.35)*smooth((11.35-u)/1.8)*smooth((v-5.75)/2.1)*smooth((terraceBottom-v)/1.45);
 return base+(2.20513-base)*gradeMask+.83*shelf;
}
function sanctuaryArchitecture(ground,put){
 const Y=ground(86,-59),stone=[.52,.40,.43],trim=[.72,.58,.60],dark=[.29,.21,.27],roof=[.29,.38,.58],lip=[.55,.62,.75],wood=[.37,.25,.15],brass=[.70,.55,.28];
 const x0=82.01,x1=89.96,z0=-63.92,z1=-59.05,cx=85.50,center=(x0+x1)*.5;
 function box(x,y,z,w,h,d,c,m=0){
  const a=x+w,b=y+h,e=z+d;
  put([[x,b,z],[x,b,e],[a,b,e],[a,b,z]],[0,1,0],c,m);
  put([[x,y,e],[a,y,e],[a,b,e],[x,b,e]],[0,0,1],c,m);
  put([[a,y,z],[x,y,z],[x,b,z],[a,b,z]],[0,0,-1],c,m);
  put([[x,y,z],[x,y,e],[x,b,e],[x,b,z]],[-1,0,0],c,m);
  put([[a,y,e],[a,y,z],[a,b,z],[a,b,e]],[1,0,0],c,m);
 }
 const triangle=(a,b,c,n,t)=>put([a,b,c,c],n,t,0);
 const H=Y+2.94,peak=Y+4.52;
 // Continuous main shell. The entrance steps and door bay project toward the road.
 box(x0,Y-.11,z0,x1-x0,2.96,z1-z0,stone,11);
 for(const x of [x0+.08,x0+.58,x1-.72,x1-.24])box(x,Y-.03,z1-.09,.16,2.7,.30,trim,11);
 box(x0-.06,Y+.12,z1-.01,x1-x0+.12,.20,.16,trim,11);
 box(x0-.14,H-.16,z0-.07,x1-x0+.28,.17,z1-z0+.34,trim,11);
 for(const z of [z0-.10,z1+.13])triangle([x0,H,z],[x1,H,z],[center,peak,z],[0,0,z>z0?1:-1],stone);
 function pitch(x){return H+(peak-H)*(1-Math.abs(x-center)/((x1-x0)*.5+.22));}
 for(const [a,b,n] of [[x0-.22,center,[-.42,.91,0]],[center,x1+.22,[.42,.91,0]]]){
  const N=13;
  for(let j=0;j<N;j++){
   const z=z0-.12+(z1-z0+.50)*j/N,to=z0-.12+(z1-z0+.50)*(j+1)/N;
   const c=roof.map(v=>v*(.92+(j%4)*.038));
   put([[a,pitch(a),z],[a,pitch(a),to],[b,pitch(b),to],[b,pitch(b),z]],n,c,0);
   put([[a,pitch(a)+.022,to-.032],[a,pitch(a)+.022,to],[b,pitch(b)+.022,to],[b,pitch(b)+.022,to-.032]],n,lip.map(v=>v*.71),0);
  }
 }
 box(center-.06,peak-.03,z0-.15,.12,.13,z1-z0+.55,lip,0);
 const front=z1+.39;
 for(let j=0;j<3;j++)box(cx-1.11+j*.055,Y-.025,front-.20,2.22-j*.11,.12+j*.124,1.01-j*.265,trim,11);
 for(const x of [cx-1.06,cx+.80])box(x,Y+.28,z1-.08,.27,2.30,.75,trim,11);
 box(cx-.89,Y+2.39,z1-.04,1.78,.17,.67,trim,11);
 for(const f of [-1,1]){
  const X=f<0?cx-.73:cx+.022;
  box(X,Y+.39,z1+.354,.704,1.78,.073,wood,5);
  for(const u of [X+.08,X+.63])box(u,Y+.47,z1+.409,.034,1.61,.035,brass);
  box(X+.045,Y+1.1,z1+.412,.617,.09,.031,brass);
  box(cx+f*.115-.026,Y+1.14,z1+.455,.052,.096,.042,dark);
 }
 // Round stained glass bevels and the pointed pediment read at the original sprite proportions.
 function window(x,y,r){
  const z=z1+.036;
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6,b=(k+1)*Math.PI/6;
   const P=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z];
   triangle([x,y,z],P(a,r),P(b,r),[0,0,1],k%3===1?[.55,.52,.25]:[.28,.43,.55]);
   put([P(a,r),P(b,r),P(b,r+.074),P(a,r+.074)],[0,0,1],trim,0);
  }
  box(x-.028,y-r,z,.056,r*2,.023,dark);
  box(x-r,y-.025,z,r*2,.05,.023,dark);
 }
 window(83.18,Y+1.48,.35);window(88.59,Y+1.48,.35);window(cx,Y+2.70,.25);
 // Low stone enclosures frame the path, without bridging its openings.
 const wallStone=[.53,.58,.52],edgeStone=[.66,.71,.63];
 const runs=[
  [78.14,-50.30,78.14,-42.64],[78.14,-50.30,84.25,-50.30],[78.14,-42.64,84.25,-42.64],
  [84.25,-50.30,84.25,-42.64],[86.92,-50.30,86.92,-42.64],[86.92,-50.30,92.43,-50.30],
  [86.92,-42.64,92.43,-42.64],[92.43,-50.30,92.43,-42.64]
 ];
 for(const [a,b,c,d] of runs){
  const len=Math.hypot(c-a,d-b),n=Math.round(len/.56);
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t;
   const w=a===c?.37:len/n-.033,h=b===d?.37:len/n-.033,base=ground(x,z);
   box(x-w*.5,base-.035,z-h*.5,w,.36,h,wallStone.map(v=>v*(.89+(i%3)*.038)),11);
   box(x-w*.5-.015,base+.317,z-h*.5-.015,w+.03,.071,h+.03,edgeStone,11);
  }
 }
}

function sanctuaryFoliage(field,put){
 const kit=[[.03,.51],[.16,.57],[.37,.45],[.56,.28],[.60,.02]];
 for(let z=-53;z<-42;z+=.5)for(let x=78;x<94;x+=.5){
  const k=field.at(x+.25,z+.25);
  if(k!==0x50&&k!==0x52)continue;
  if(field.at(x+.25,z-.25)===k&&field.at(x-.25,z+.25)===k&&field.at(x-.25,z-.25)===k)continue;
  if(field.at(x-.25,z+.25)===k||field.at(x+.25,z-.25)===k)continue;
  const w=field.at(x+.75,z+.25)===k?1:.5,d=field.at(x+.25,z+.75)===k?1:.5;
  const X=x+w*.5,Z=z+d*.5,Y=field.height(X,Z);
  for(let j=0;j<kit.length-1;j++)for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9,b=(i+1)*Math.PI*2/9,c=(a+b)/2;
   const P=(q,t)=>{const [h,r]=kit[q],wobble=1+.08*Math.cos(t*5+X*1.7+Z);return [X+Math.cos(t)*r*w*wobble,Y+h,Z+Math.sin(t)*r*d*wobble];};
   const g=.89+((i*7+j*3)%9)*.024;
   put([P(j,a),P(j+1,a),P(j+1,b),P(j,b)],[Math.cos(c)*.74,.67,Math.sin(c)*.74],[.23*g,.40*g,.20*g],8);
  }
 }
}
