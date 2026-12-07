// Exterior fitting only. The registered front grille is a native solid edge.
function drawCastleMasonry(s,plan,field,put){
 const stone=[.68,.61,.47],trim=[.87,.78,.60],shadow=[.34,.31,.24];
 if(field.castleLower)plan={...plan,lower:field.castleLower};
 // Put the frontispiece once, in the western render cell along the centerline.
 // Its faces are owned by the same native Castle region on both sides of x=96.
 if(![27,28,35].includes(s.id))return;
 function box(x,Y,z,w,h,d,c,m=45){
  const a=x+w,b=Y+h,e=z+d;
  put([[x,Y,e],[a,Y,e],[a,b,e],[x,b,e]],[0,0,1],c,m);
  put([[a,Y,z],[x,Y,z],[x,b,z],[a,b,z]],[0,0,-1],c,m);
  put([[x,Y,z],[x,Y,e],[x,b,e],[x,b,z]],[-1,0,0],c,m);
  put([[a,Y,e],[a,Y,z],[a,b,z],[a,b,e]],[1,0,0],c,m);
  put([[x,b,z],[x,b,e],[a,b,e],[a,b,z]],[0,1,0],c,m);
 }
 // Original symmetrical axes remain registered. The user requested
 // full-height stone supports here, so no inset green panels or emblems.
 for(const [x,z] of plan.lower?.pillars??plan.corbels){
  if(field.idAt(x,z)!==s.id)continue;
  const y=field.height(x,z)??0, inner=Math.abs(x-plan.lower.x)<6;
  const plinth=plan.lower.fittedPlinths?.find(p=>p.axis[0]===x);
  if(plinth){const [,front]=plinth.front,w=plinth.width;
   box(x-w/2,y-.04,front-1.0,w,.20,1.0,stone,46);
   box(x-w/2+.035,y+.154,front-.96,w-.07,.075,.924,trim,46);
  }
  const h=inner?2.94:2.57;
  const rings=[[0,.69],[.08,.74],[.24,.74],[.29,.69],[.38,.62],[.47,.59],
   [h-.58,.565],[h-.44,.59],[h-.37,.64],[h-.29,.72],[h-.16,.74],[h-.08,.74],[h,.675]];
  const at=(k,[v,r])=>[x+r*Math.cos(k),y+v,z+Math.min(.53,r*.72)*Math.sin(k)];
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<20;k++){
   const a=k*Math.PI/10,b=(k+1)*Math.PI/10,mid=(a+b)*.5;
   const c=i===0||i===2||i>=8?trim:i===3?stone.map(v=>v*.92):stone;
   put([at(a,rings[i]),at(a,rings[i+1]),at(b,rings[i+1]),at(b,rings[i])],[Math.cos(mid),0,Math.sin(mid)],c,46);
  }
  const cap=[x,y+h,z];
  for(let k=0;k<20;k++){
   const a=at((k+1)*Math.PI/10,rings.at(-1)),b=at(k*Math.PI/10,rings.at(-1));
   put([cap,a,b,b],[0,1,0],trim,46);
  }
 }
 if(s.id===35){
  const {x,z,x0:L,x1:R}=plan.gate,y=field.height(x,z+.05)??0;
  const north=z-1.75,south=z+.55,g=(north+south)*.5;
  const radius=(R-L)/2,spring=1.64,arcRise=.87;
  const hood=y+spring+arcRise+.29,lit=[.89,.83,.69],pale=[.94,.89,.78];
  const q=(a,r,h,Z)=>[x+Math.cos(a)*r,y+spring+arcRise*Math.sin(a)+h,Z];
  const shade=[.57,.51,.43],bars=[.31,.23,.22],bands=[.41,.26,.23];
  // Full depth springing and square piers sit outside the registered opening.
  // No dark rectangular base spans the path; both floors read as one passage.
  for(const k of [-1,1]){
   const a=k<0?L-.78:R;
   box(a,y-.060,north,.78,spring+.095,south-north,shade,46);
   box(a-.025,y-.041,north-.071,.83,.19,south-north+.142,stone,46);
   for(const Z of [north-.05,south-.25]){
    box(a-.037,y+.12,Z,.854,spring-.13,.29,stone,46);
    box(a-.052,y+spring-.03,Z-.026,.884,.19,.342,lit,46);
   }
   // Raised jamb notches hold the two ends of the red iron lattice.
   box(k<0?L-.026:R,y+.04,g-.078,.026,spring+.05,.156,[.28,.27,.25],48);
  }
  // A continuous stone soffit spans both distinct arch faces and the gate.
  for(let j=0;j<24;j++){
   const a=j*Math.PI/24,b=(j+1)*Math.PI/24,mid=(a+b)*.5;
   const N=[-arcRise*Math.cos(mid),-radius*Math.sin(mid),0],n=Math.hypot(...N);
   put([q(a,radius,0,north),q(a,radius,0,south),q(b,radius,0,south),q(b,radius,0,north)],
       N.map(v=>v/n),shade,46);
   for(const [Z,sign] of [[north-.027,-1],[south+.027,1]]){
    const inner=a=>q(a,radius,0,Z),outer=a=>q(a,radius+.26,.18,Z);
    const f=[inner(a),outer(a),outer(b),inner(b)],A=outer(a),B=outer(b);
    put(sign>0?f:[...f].reverse(),[0,0,sign],lit.map(v=>v*(j%3===1?.93:1)),46);
    const fill=[A,[A[0],hood,Z],[B[0],hood,Z],B];
    put(sign>0?fill:[...fill].reverse(),[0,0,sign],stone,45);
   }
  }
  // Light stone copings cap the full roof; remove ornamental green bleed.
  box(L-.87,hood-.035,north-.067,R-L+1.74,.20,south-north+.134,lit,46);
  box(L-.96,hood+.131,north-.123,R-L+1.92,.102,south-north+.246,pale,46);
  // Paving is a thin continuous skin slightly above the underlying field.
  // Solid behavior of the 24 native blocker cells is intentionally unchanged.
  for(let j=0;j<7;j++){
   const a=north+(south-north)*j/7,b=north+(south-north)*(j+1)/7;
   const A=(field.height(x,a)??y)+.014,B=(field.height(x,b)??y)+.014;
   put([[L,A,a],[L,B,b],[R,B,b],[R,A,a]],[0,1,0],[.48,.65,.55],2);
  }
  // Closed-state portcullis centered half way between the two arch faces.
  // Each end sits in a metal guide. Lower tips touch paving without a plinth.
  for(let i=0;i<=15;i++){
   const u=L+.08+i*(R-L-.16)/15,s=(u-x)/radius;
   const hi=spring+arcRise*Math.sqrt(Math.max(0,1-s*s))-.048;
   box(u-.027,y+.024,g-.044,.054,hi-.024,.088,bars,48);
  }
  for(const h of [.59,1.16,1.54])
   box(L+.03,y+h,g-.058,R-L-.06,.056,.116,bands,48);
 }else if(s.id===27&&plan.lower.bounds){
  const {x,foot,landing,back,bounds:[L,R],treads,rise}=plan.lower;
  const base=field.height(x,foot+.015)??0, mat=rise*treads, y=base+mat;
  const run=(foot-landing)/treads;
  for(let i=0;i<treads;i++){
   const a=foot-(i+1)*run;
   box(L,base-.05,a,R-L,.05+rise*(i+1),run,stone,46);
  }
  box(L,base-.025,back,R-L,mat+.025,landing-back,[33/255,107/255,123/255],47);
  // Keep the existing open three-unit travel lane. Deep cheeks and a real
  // barrel vault conceal raw masonry cuts on both sides, not the doorway.
  const mouth=plan.lower.cut+.36,radius=(R-L)/2,spring=1.67,arcRise=.50;
  const rear=back+.014, port=(mouth+rear)*.5, T=y+spring+arcRise+.20;
  const capstone=[.90,.85,.72],jamb=[.74,.68,.57],wall=[.54,.48,.39];
  const crown=a=>spring+arcRise*Math.sin(a);
  for(const k of [-1,1]){
   const edge=k<0?L:R,a=edge-(k<0?.90:0);
   box(a,base-.025,rear,.90,y+spring-base+.025,mouth-rear+.035,jamb,46);
   box(a-.025,base-.027,landing+.035,.95,.22,.93,capstone,46);
   box(a,base+.19,landing+.035,.90,.20,.90,jamb,46);
   box(a-.022,base+.39,landing+.025,.944,.12,.94,trim,46);
   // Stone lining and matching narrow cut channels for the overhead iron.
   const z=port-.063;
   for(const [f,b] of [[rear,z],[z+.126,mouth+.015]])
    box(k<0?L-.018:R,y,f,.018,spring,b-f,wall,46);
   box(k<0?L-.055:R,y+1.28,z,.05,spring-.96,.126,[.26,.24,.21],46);
   box(k<0?L-.022:R,y+1.53,z+.018,.022,.55,.024,[.26,.28,.28],48);
  }
  const frame=(a,r,h,Z)=>[x+Math.cos(a)*r,y+crown(a)+h,Z];
  for(let j=0;j<20;j++){
   const a=j*Math.PI/20,b=(j+1)*Math.PI/20;
   const outer=a=>frame(a,radius+.21,.145,mouth+.035),inner=a=>frame(a,radius,0,mouth+.035);
   put([inner(a),outer(a),outer(b),inner(b)],[0,0,1],capstone.map(c=>c*(j%3===2?.93:1)),46);
   const mid=(a+b)*.5,n=[-Math.cos(mid)*.35,-Math.sin(mid),0],len=Math.hypot(...n);
   for(const [A,B,c] of [[mouth+.035,port,[.52,.47,.39]],[port,rear,[.41,.37,.31]]]) {
    put([frame(a,radius,0,B),frame(a,radius,0,A),frame(b,radius,0,A),frame(b,radius,0,B)],
        n.map(v=>v/len),c,46);
   }
   const tip=o=>[o[0],T,o[2]],A=outer(a),B=outer(b);
   put([A,tip(A),tip(B),B],[0,0,1],jamb,45);
  }
  // Pale coping carries over the arch and ties its crown into the flanking
  // stonework. Separate mouldings are architectural, not a door panel.
  box(L-.92,T-.025,rear-.030,R-L+1.84,.17,mouth-rear+.13,capstone,46);
  box(L-1.03,T+.107,rear-.055,R-L+2.06,.087,mouth-rear+.22,[.94,.90,.80],46);
  box(x-.14,y+spring+arcRise+.08,mouth+.042,.28,.16,.062,jamb,46);
  // Portcullis halfway back: raised teeth and visible ties; all of the
  // central lane stays physically clear beneath it.
  const gate=[.26,.29,.30],cross=[.30,.33,.34],bottom=1.79;
  for(let i=0;i<=12;i++){
   const u=L+.11+i*(R-L-.22)/12;
   const upper=spring+arcRise*Math.sqrt(Math.max(0,1-((u-x)/radius)**2))-.027;
   box(u-.023,y+bottom+.082,port-.042,.046,Math.max(.025,upper-bottom-.082),.084,gate,48);
   for(const k of [-1,1]){
    const z=port+k*.044,A=[u-.030,y+bottom+.094,z],B=[u+.03,y+bottom+.094,z],C=[u,y+bottom,z];
    put(k>0?[A,C,B,B]:[A,B,C,C],[0,0,k],gate,48);
   }
  }
  for(const h of [bottom+.112,bottom+.184])
   box(L+.09,y+h,port-.052,R-L-.18,.032,.104,cross,48);
  // The dark depth remains an exterior portal: A still loads native room 97.
  if(!field.castleVestibule)box(L,y-.005,rear,R-L,spring+.45,.023,[.11,.087,.065],45);
 }
}

function makeCastleFront(plan){
 if(!plan?.bounds)return null;
 const {x,foot,landing,back,cut,bounds:[L,R],treads,rise}=plan;
 const allows=(u,v)=>u>=L&&u<R&&v>=back&&v<foot;
 const hitColumn=(u,v,r=0)=>(plan.pillars??[]).some(([x,z])=>
   ((u-x)/(.74+r))**2+((v-z)/(.53+r))**2<=1);
 const carve=(i,j)=>{
  const u=i*.5-31.75,v=j*.5-127.75;
  return u>=L&&u<R&&v>=back&&v<cut;
 };
 const height=(u,v,ground)=>{
  if(!allows(u,v))return null;
  const run=(foot-landing)/treads;
  const steps=Math.min(treads,Math.ceil((foot-v)/run-1e-8));
  return (ground(x,foot+.015)??0)+rise*steps;
 };
 return {allows,carve,height,hitColumn};
}

// Registered south arrow-grille footprint: suppress only the generic wall
// proxy. Collision retains the original 0x01/0x02 blocked bank and gate.
function castleSouthThroat(plan,i,j){
 if(!plan)return false;
 const x=i*.5-31.75,z=j*.5-127.75,far=Math.floor(plan.z*2)/2+.5;
 return x>=plan.x0&&x<plan.x1&&z>=far-1.5&&z<far;
}

// The original cobalt terrace stays dry. Extend its paving to the verified
// outside shoulder, then guard only the drop-side edge with short stone.
function makeCastleRamparts(plan,height){
 if(!plan)return null;
 const supports=new Set(plan.supports),rails=new Set(plan.rails),pinholes=new Set(plan.pinholes);
 const railAt=(i,j)=>i>=0&&i<1024&&j>=0&&j<1024&&rails.has(j*1024+i);
 const railCells=new Set(),screens=new Map();
 for(const key of rails){
  const i=key%1024,j=key>>10,s=(i>>7)+8*(j>>7);
  railCells.add((j>>1)*512+(i>>1));
  if(!screens.has(s))screens.set(s,[]);
  screens.get(s).push([i,j]);
 }
 // The old storage (microcell coverage) still drives all collision. Only
 // the certified outer normals influence the sculpted crown toward open air.
 const edges=new Map(), P=(i,j)=>j*1025+i;
 const measured=plan.profile&&plan.edgeFaces;
 if(measured)for(const [i,j,a,b] of plan.edgeFaces){
  const x=2*i+(a>0?2:0),z=2*j+(b>0?2:0);
  for(let k=0;k<=2;k++){
   const key=P(x+(b?k:0),z+(a?k:0)),v=edges.get(key)??[0,0];
   edges.set(key,[Math.max(-1,Math.min(1,v[0]+a)),Math.max(-1,Math.min(1,v[1]+b))]);
  }
 }
 const top=height+plan.capHeight,inner=.036;
 const crown=measured?plan.profile.crownWidth-plan.profile.footWidth+inner:0;
 const isSupport=(i,j)=>i>=0&&i<512&&j>=0&&j<512&&supports.has(j*512+i);
 const isRailCell=(i,j)=>i>=0&&i<512&&j>=0&&j<512&&railCells.has(j*512+i);
 const isPaving=(i,j)=>isSupport(i,j)||(i>=0&&i<512&&j>=0&&j<512&&pinholes.has(j*512+i));
 const micro=(x,z)=>[(x+32)*4,(z+128)*4];
 function hitRail(x,z,r=0){
  const [u,v]=micro(x,z),radius=r*4;
  for(let j=Math.floor(v-radius);j<=Math.floor(v+radius);j++)
   for(let i=Math.floor(u-radius);i<=Math.floor(u+radius);i++){
    if(!railAt(i,j))continue;
    const d=Math.max(i-u,u-(i+1),0),f=Math.max(j-v,v-(j+1),0);
    if(d*d+f*f<=radius*radius)return true;
   }
  return false;
 }
 const topAt=(x,z,i,j)=>isPaving(i,j)?(hitRail(x,z)?top:height):null;
 // One consistent bevel at every grid corner, including render buffers.
 // Shrink only the exposed outline (not each block), leaving no cap cracks.
 function point(i,j,h,inset,flange=0){
  const nw=+railAt(i-1,j-1),ne=+railAt(i,j-1),sw=+railAt(i-1,j),se=+railAt(i,j);
  const dx=Math.sign(ne+se-nw-sw),dz=Math.sign(sw+se-nw-ne);
  const [ox,oz]=edges.get(P(i,j))??[0,0];
  return [i*.25-32+(ox?ox*flange:dx*inset),h,j*.25-128+(oz?oz*flange:dz*inset)];
 }
 function draw(s,put){
  for(const [i,j] of screens.get(s.id)??[]){
   const b=i+1,d=j+1;
   const c=[.79,.73,.62],stone=[.67,.62,.53],round=[.75,.69,.58],m=46;
   put([point(i,j,top,inner,crown),point(i,d,top,inner,crown),point(b,d,top,inner,crown),point(b,j,top,inner,crown)],[0,1,0],c,m);
   const edges=[[-1,0,i,j,i,d],[1,0,b,d,b,j],[0,-1,b,j,i,j],[0,1,i,d,b,d]];
   for(const [u,v,X,Z,A,B] of edges){
    if(railAt(i+u,j+v))continue;
    const rings=measured?[[height,0,0],[height+.055,0,.031],[height+.086,0,.033],
      [top-.112,0,.038],[top-.071,.006,.122],[top-.031,.018,crown+.018],[top,inner,crown]]:
      [[height,0,0],[top-.080,0,0],[top-.027,.011,0],[top,inner,0]];
    for(let k=1;k<rings.length;k++){
     const [lo,a,c0]=rings[k-1],[hi,b,c1]=rings[k];
     const q=[point(X,Z,lo,a,c0),point(A,B,lo,a,c0),point(A,B,hi,b,c1),point(X,Z,hi,b,c1)];
     const g=q[1].map((v,i)=>v-q[0][i]),f=q[3].map((v,i)=>v-q[0][i]);
     const n=[g[1]*f[2]-g[2]*f[1],g[2]*f[0]-g[0]*f[2],g[0]*f[1]-g[1]*f[0]];
     const norm=Math.hypot(...n);
     if(norm>1e-9)put(q,n.map(v=>v/norm),k===1?stone:round,m);
    }
   }
  }
 }
 return {isSupport,isShoulder:isPaving,isPaving,isRailCell,hitRail,topAt,draw};
}
