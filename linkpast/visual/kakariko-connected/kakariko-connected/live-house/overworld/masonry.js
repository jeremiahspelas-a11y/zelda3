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
 // Paired round stone corbels at the green emblems, found in the registered sprite.
 for(const [x,z] of plan.corbels){
  if(field.idAt(x,z)!==s.id)continue;
  const y=field.height(x,z)??0,rings=[[0,.65],[.21,.65],[.36,.50],[1.16,.49],[1.34,.60],[1.50,.69],[2.04,.62],[2.20,.47],[2.34,.48],[2.43,.35]];
  const at=(k,[h,r])=>[x+r*Math.cos(k),y+h,z+Math.min(.49,r*.74)*Math.sin(k)];
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<12;k++){
   const a=k*Math.PI/6,b=(k+1)*Math.PI/6,mid=(a+b)*.5;
   const c=i===0||i===4||i===7?trim:i===2?shadow.map(v=>v*1.47):stone;
   put([at(a,rings[i]),at(a,rings[i+1]),at(b,rings[i+1]),at(b,rings[i])],[Math.cos(mid),0,Math.sin(mid)],c,45);
  }
  const v=.081,col=[.32,.51,.21];
  box(x-v,y+2.16,z+.335,v*2,.175,.053,col,45);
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
 }else if(s.id===27){
  const {x,z}=plan.lower,y=field.height(x,z+.05)??0,r=1.15;
  shoulders(x,y,z,r,1.62);
  arch(x,y,z+.218,r,1.62,.24,trim);
  box(x-1.69,y+2.30,z-.77,3.38,.24,1.04,trim);
  for(const k of [-1,1]){
   box(x+k*.30-.25,y+.05,z-.08,.50,1.86,.035,[.26,.18,.12],5);
   box(x+k*.12-.034,y+.82,z-.038,.068,.11,.037,[.61,.52,.28],5);
  }
 }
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
