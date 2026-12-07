// Exterior fitting only. The registered front grille is a native solid edge.
function drawCastleMasonry(s,plan,field,put){
 const stone=[.68,.61,.47],trim=[.87,.78,.60],shadow=[.34,.31,.24],iron=[.22,.22,.22],red=[.47,.16,.16];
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
 function arch(x,y,z,r,h,width,C,k=45){
  function pt(a,r0,back){return [x+Math.cos(a)*r0,y+h+Math.sin(a)*r0*.69,z-back];}
  for(let j=0;j<14;j++){
   const a=j*Math.PI/14,b=(j+1)*Math.PI/14;
   const r1=r+width,m=(a+b)*.5,n=[-Math.cos(m),-Math.sin(m),0];
   put([pt(a,r,0),pt(a,r1,0),pt(b,r1,0),pt(b,r,0)],[0,0,1],C.map(v=>Math.min(v*(j%2?.94:1.04),1)),k);
   put([pt(a,r,.16),pt(a,r,0),pt(b,r,0),pt(b,r,.16)],n,shadow,k);
  }
 }
 function shoulders(x,y,z,r,spring){
  for(const f of [-1,1]){
   const a=f<0?x-r-.54:x+r;
   box(a,y-.04,z-.46,.54,spring+.14,.65,stone);
   box(a-.04,y-.02,z-.47,.62,.24,.74,trim);
   box(a-.037,y+spring-.13,z-.48,.62,.13,.80,trim);
  }
 }
 // Original symmetrical axes remain registered. The user requested
 // full-height stone supports here, so no inset green panels or emblems.
 for(const [x,z] of plan.lower?.pillars??plan.corbels){
  if(field.idAt(x,z)!==s.id)continue;
  const y=field.height(x,z)??0, inner=Math.abs(x-plan.lower.x)<6;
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
  const {x,z,x0,x1}=plan.gate,y=field.height(x,z+.05)??0;
  const r=(x1-x0)/2+.06,spring=2.08;
  const front=z+.035;
  shoulders(x,y,front,r,spring);
  // A lintel that ties both native wall cheeks together, not a closed full-height box.
  box(x-r-.64,y+2.95,front-.91,2*r+1.28,.48,1.17,stone);
  box(x-r-.71,y+3.35,front-.93,2*r+1.42,.16,1.26,trim);
  arch(x,y,front+.20,r,spring,.26,trim);
  // Closed iron grille from the original palette. This is intentionally not interactive yet.
  const g=front+.07;
  for(let i=0;i<=12;i++){
   const u=x-r+i*2*r/12,k=(u-x)/r;
   const h=spring+r*.69*Math.sqrt(Math.max(0,1-k*k))-.045;
   box(u-.029,y+.125,g-.075,.058,h-.125,.066,i%3===0?red:iron,5);
  }
  for(const h of [.40,1.13,1.85])box(x-r,y+h,g-.027,r*2,.071,.072,red,5);
  for(let j=0;j<=4;j++){
   const u=x-1.28+j*.64;
   box(u-.085,y+3.19,front+.225,.17,.22,.10,[.34,.51,.26],45);
  }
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
  box(L,y-.005,rear,R-L,spring+.45,.023,[.11,.087,.065],45);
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
 const top=height+plan.capHeight;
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
 function point(i,j,h,inset){
  const nw=+railAt(i-1,j-1),ne=+railAt(i,j-1),sw=+railAt(i-1,j),se=+railAt(i,j);
  const dx=Math.sign(ne+se-nw-sw),dz=Math.sign(sw+se-nw-ne);
  return [i*.25-32+dx*inset,h,j*.25-128+dz*inset];
 }
 function draw(s,put){
  for(const [i,j] of screens.get(s.id)??[]){
   const b=i+1,d=j+1;
   const c=[.79,.73,.62],stone=[.67,.62,.53],round=[.75,.69,.58],m=46;
   put([point(i,j,top,.036),point(i,d,top,.036),point(b,d,top,.036),point(b,j,top,.036)],[0,1,0],c,m);
   const edges=[[-1,0,i,j,i,d],[1,0,b,d,b,j],[0,-1,b,j,i,j],[0,1,i,d,b,d]];
   for(const [u,v,X,Z,A,B] of edges){
    if(railAt(i+u,j+v))continue;
    const rings=[[height,0],[top-.080,0],[top-.027,.011],[top,.036]];
    for(let k=1;k<rings.length;k++){
     const [lo,a]=rings[k-1],[hi,b]=rings[k],slant=k===1?0:k===2?.29:.70;
     const n=Math.hypot(1,slant);
     put([point(X,Z,lo,a),point(A,B,lo,a),point(A,B,hi,b),point(X,Z,hi,b)],
         [u/n,slant/n,v/n],k===1?stone:round,m);
    }
   }
  }
 }
 return {isSupport,isShoulder:isPaving,isPaving,isRailCell,hitRail,topAt,draw};
}
