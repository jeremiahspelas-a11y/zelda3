// Closed, real-depth components. The sprite fixes the front composition;
// rear hardware and depth are reconstructed, not additional ROM art.
export function sanctuaryModel(palette) {
 const {stone,rose,light,shade,seam,lead,glass,glassLight,oak,oakLight,oakDark,iron,gold}=palette;
 const p=[],c=[],surfaces=[],round=x=>Math.round(x*10000)/10000;
 function tri(a,b,d,color,kind=6){for(const point of [a,b,d]){p.push(...point.map(round));c.push(...color.map(x=>round(x/255)));surfaces.push(kind===0?9:kind);}}
 function quad(a,b,d,e,color,kind){tri(a,b,d,color,kind);tri(a,d,e,color,kind);}
 function depth(poly,z0,z1,color,kind=6){
  const pt=(q,z)=>[...q,z];
  for(let i=1;i+1<poly.length;i++){
   tri(pt(poly[0],z1),pt(poly[i],z1),pt(poly[i+1],z1),color,kind);
   tri(pt(poly[0],z0),pt(poly[i+1],z0),pt(poly[i],z0),color,kind);
  }
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];quad(pt(a,z0),pt(b,z0),pt(b,z1),pt(a,z1),color,kind);}
 }
 function box(x,y,w,h,Z,W,color,kind){depth([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],Z,W,color,kind);}
 function bevelBox(x,y,w,h,z0,z1,r,color,edge=color,kind=6){
  box(x,y,w,h,z0+r,z1-r,color,kind);
  for(const s of [-1,1]){
   const z=s>0?z1:z0,zz=z-s*r;
   box(x+r,y+r,w-2*r,h-2*r,Math.min(z,zz),Math.max(z,zz),color,kind);
   const A=[[x,y,zz],[x+w,y,zz],[x+w,y+h,zz],[x,y+h,zz]],B=[[x+r,y+r,z],[x+w-r,y+r,z],[x+w-r,y+h-r,z],[x+r,y+h-r,z]];
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(A[i],A[j],B[j],B[i],edge,kind);}
  }
 }
 function cylinder(x,y,z,radius,half,color,kind=0){
  for(let i=0;i<14;i++){
   const at=(j,h)=>[x+radius*Math.cos(j*Math.PI/7),y+h,z+radius*Math.sin(j*Math.PI/7)];
   const a=at(i,-half),b=at(i+1,-half),d=at(i+1,half),e=at(i,half);
   quad(a,b,d,e,color,kind);tri([x,y-half,z],b,a,color,kind);tri([x,y+half,z],e,d,color,kind);
  }
 }
 const ox=.31,half=.69,shoulder=1.23,innerH=.62,outerH=.91;
 const ellipse=(a,r,h)=>[r*Math.cos(a),shoulder+h*Math.sin(a)];
 // The two rose-stone jambs and full-depth, jointed arch. Each curve is
 // built from analytic radial sections, not scaled squares from the sprite.
 for(const s of [-1,1]){
  const x=s<0?-1.02:half;
  bevelBox(x-.045,0,.42,.19,-ox,ox,.031,shade,rose);
  for(let k=0;k<3;k++)bevelBox(x,.19+k*.346,.33,.342,-ox+.015,ox-.015,.025,k===0?rose:stone,k===0?light:rose);

 }
 // Recessed structural arch closes the narrow mortar joints between wedges.
 for(let k=0;k<52;k++){
  const a=Math.PI*k/52,b=Math.PI*(k+1)/52;
  depth([ellipse(a,.705,.635),ellipse(a,1.007,.891),ellipse(b,1.007,.891),ellipse(b,.705,.635)],-.272,.272,shade);
 }
 for(let j=0;j<12;j++){
  const a=Math.PI*j/12+.003,b=Math.PI*(j+1)/12-.003;
  for(let k=0;k<4;k++){
   const u=a+(b-a)*k/4,v=a+(b-a)*(k+1)/4;
   const inner0=ellipse(u,half,innerH),inner1=ellipse(v,half,innerH),
         outer0=ellipse(u,1.02,outerH),outer1=ellipse(v,1.02,outerH);
   depth([inner0,outer0,outer1,inner1],-.29,.29,j%3===1?rose:stone);
   const tr=(t,r,h)=>ellipse(t,r,h);
   depth([tr(u,.978,.862),tr(u,1.022,.912),tr(v,1.022,.912),tr(v,.978,.862)],-.309,.309,light);
   depth([tr(u,.688,.614),tr(u,.734,.672),tr(v,.734,.672),tr(v,.688,.614)],-.307,.307,shade);
  }
 }
 // Mirrored, cast crest above the fanlight: gilded wings beside a blue inset.
 for(const side of [-1,1]){
  const z=side*.319;
  const dz=(z0,z1)=>[Math.min(z0*side,z1*side),Math.max(z0*side,z1*side)];
  for(const wing of [-1,1]){
   const map=(pts)=>pts.map(([x,y])=>[x*wing,y]);
   depth(map([[.055,2.010],[.280,2.208],[.372,2.208],[.105,1.935]]),...dz(.270,.351),iron,0);
   depth(map([[.056,2.020],[.294,2.204],[.349,2.204],[.097,1.957]]),...dz(.348,.358),gold,0);
  }
  bevelBox(-.070,1.923,.14,.260,z-.028,z+.028,.012,iron,gold,0);
  bevelBox(-.042,1.977,.084,.134,z-.044,z+.044,.011,glass,glassLight,7);
 }
 // The pink, dark and blue fanlight is separate from the leaves.
 // Its 3D colored pieces and lead bars are legible from both sides.
 box(-half,shoulder-.055,2*half,.058,-.22,.22,rose);
 for(let k=0;k<42;k++){
  const a=Math.PI*k/42,b=Math.PI*(k+1)/42;
  depth([[0,shoulder],ellipse(a,.687,.616),ellipse(b,.687,.616)],-.098,.098,seam,7);
 }
 const pivotY=shoulder+.028;
 function lancet(a,len,w,color){
  const at=(u,v)=>[Math.cos(a)*u-Math.sin(a)*v,pivotY+Math.sin(a)*u+Math.cos(a)*v];
  const leaf=(pad)=>[at(.12-pad,0),at(len*.49,-w-pad),at(len*.84,-w*.62-pad),at(len+pad,0),at(len*.84,w*.62+pad),at(len*.49,w+pad)];
  depth(leaf(.024),-.126,.126,lead,8);
  depth(leaf(0),-.134,.134,color,7);
 }
 for(let k=0;k<5;k++)lancet((k+1)*Math.PI/6,k===2?.563:.537,k===2?.064:.072,k%2?glass:glassLight);
 for(let k=0;k<28;k++){
  const a=Math.PI*k/28,b=Math.PI*(k+1)/28;
  const at=(u,r)=>[r*Math.cos(u),shoulder+.023+r*.90*Math.sin(u)];
  depth([at(a,.122),at(a,.157),at(b,.157),at(b,.122)],-.149,.149,lead,8);
 }
 // Stone threshold and fixed hinge pins. Only the wood leaves move.
 bevelBox(-.713,-.052,1.426,.071,-.288,.337,.013,shade,rose);
 const hinges=[{x:-.56,z:0,sign:-1},{x:.56,z:0,sign:1}];
 for(const h of hinges)for(const y of [.24,.996]){
  box(h.x-.022,y-.079,.044,.158,-.09,.083,iron,0);
  cylinder(h.x,y,h.z,.018,.066,iron);
 }
 const parts=[];
 for(const h of hinges){
  const start=p.length,side=h.sign;
  const x=side<0?-.626:.012,w=.614,z=.086;
  bevelBox(x,.037,w,1.126,-z,z,.013,oak,oakLight,5);
  for(const s of [-1,1]){
   const sl=(v)=>v*s;
   const panel=(X,Y,W,H,Z,r,color,edge,kind=5)=>bevelBox(X,Y,W,H,Math.min(sl(Z),sl(Z+.026)),Math.max(sl(Z),sl(Z+.026)),r,color,edge,kind);
   panel(x+.066,.11,w-.132,.972,.081,.009,oakDark,oakLight);
   panel(x+.112,.16,w-.224,.872,.101,.009,oak,oakDark);
   // Central gold-tone chevron from the original paired panel motif.
   const cx=x+w*.5,yy=.606,zz=.143;
   const a=[cx-side*.160,yy-.044],c=[cx+side*.133,yy+.029],d=[cx+side*.024,yy+.112];
   const lo=Math.min(sl(zz-.009),sl(zz)),hi=Math.max(sl(zz-.009),sl(zz));
   depth([a,[a[0],a[1]+.045],c,[c[0],c[1]-.042]],lo,hi,gold,0);
   depth([d,[d[0]+side*.039,d[1]],c,[c[0],c[1]-.042]],lo,hi,gold,0);
   for(const yy of [.24,.996])panel(x+.035,yy-.022,.143,.044,.094,.009,iron,oakDark,0);
   panel(side<0?-.079:.044,.481,.034,.080,.126,.007,iron,gold,0);
  }
  parts.push({start,end:p.length,...h});
 }
 return {p,c,surfaces,parts};
}
