// Closed, real-depth components. The sprite fixes the front composition;
// rear hardware and depth are reconstructed, not additional ROM art.
function thresholdMesh() {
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
 return {p,c,surfaces,tri,quad,depth,box,bevelBox,cylinder};
}

export function sanctuaryModel(palette) {
 const {stone,rose,light,shade,seam,lead,glass,glassLight,oak,oakLight,oakDark,iron,gold}=palette;
 const {p,c,surfaces,depth,box,bevelBox,cylinder}=thresholdMesh();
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

// The Castle sprite is the same across the west, central, east and tower
// thresholds. The ROM draws two side remnants before the passage clears.
// A mirrored inward swing interprets those frames in real depth.
export function palaceModel({ivory,limestone,olive,edge,forest,highlight}) {
 const {p,c,surfaces,depth,box,bevelBox,cylinder,quad}=thresholdMesh();
 const U=[ // inside of the arch: broaden at the carved shoulder, then return to the jamb
  [.995,.015],[1.007,.50],[1.033,.85],[1.090,1.08],[1.105,1.29],[1.073,1.48],
  [.992,1.65],[.884,1.788],[.745,1.876],[.583,1.928],[.405,1.937],[0,1.937],
 ];
 const L=[
  [1.361,.015],[1.374,.50],[1.403,.85],[1.507,1.08],[1.547,1.29],[1.515,1.48],
  [1.426,1.65],[1.302,1.788],[1.143,1.947],[.925,2.076],[.707,2.125],[0,2.125],
 ];
 const line=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const faces=0.29,back=-0.34;
 // Forms the dressed sandstone surround: wrapped geometry, not a facade
 // texture. The center channel follows the bulge then tapers into the jamb.
 for(const sign of [-1,1])for(let k=0;k<U.length-1;k++){
  const q=(i,f)=>{const [x,y]=line(U[i],L[i],f);return [sign*x,y]};
  const strip=(f,g,z0,z1,col,kind)=>depth([q(k,f),q(k,g),q(k+1,g),q(k+1,f)],z0,z1,col,kind);
  strip(0,1,back,faces,limestone,6);
  strip(.03,.115,-.357,.322,edge,6);
  strip(.115,.24,-.365,.328,ivory,6);
  strip(.25,.50,-.368,.330,olive,6);
  strip(.52,.78,-.364,.326,ivory,6);
  strip(.81,.94,-.357,.318,limestone,6);
  // Padded collars repeat on the two dressed jambs, below the carved arch.
  if(k===0||k===2||k===4||k===6)
   strip(.29,.44,-.381,.343,limestone,6);
 }
 bevelBox(-1.015,-.042,2.03,.068,-.37,.332,.012,olive,limestone,6);
 // Native lintel shows four evenly spaced vertical bosses.
 bevelBox(-1.47,2.10,2.94,.109,-.35,.314,.022,olive,limestone,6);
 for(const x of [-.53,-.18,.18,.53]){
  for(const z of [-.352,.307])
   bevelBox(x-.088,2.177,.176,.172,z-.018,z+.032,.012,limestone,ivory,6);
 }
 const hinges=[{x:-.828,z:-.155,sign:-1},{x:.828,z:-.155,sign:1}];
 for(const h of hinges)for(const y of [.33,1.37]){
  box(h.x-.019,y-.087,.038,.174,h.z-.042,h.z+.051,edge,0);
  const footing=(y>.8?1.12:1.028)*h.sign;
  bevelBox(Math.min(footing,h.x),y-.023,Math.abs(footing-h.x),.046,h.z+.049,h.z+.075,.008,olive,edge,0);
  cylinder(h.x,y,h.z,.021,.074,edge);
 }
 const parts=[];
 for(const h of hinges){
  const start=p.length,side=h.sign;
  // Inner tile rows outline a rounded shoulder above a straight gold stile.
  const leaf=[[.014,.053],[.939,.053],[.949,.45],[.958,.78],
    [.999,1.024],[1.002,1.212],[.974,1.368],[.908,1.516],
    [.809,1.650],[.680,1.755],[.541,1.810],[.400,1.766],
    [.303,1.659],[.186,1.612],[.014,1.606]];
  const reflect=shape=>shape.map(([x,y])=>[x*side,y]);
  depth(reflect(leaf),-.046,.046,edge,0);
  const inset=leaf.map(([x,y])=>[.47+(x-.47)*.933,.91+(y-.91)*.94]);
  depth(reflect(inset),-.052,.052,forest,10);
  const draw=(shape,a,b,rgb,kind=11)=>{
   for(const s of [-1,1])depth(reflect(shape),Math.min(s*a,s*b),Math.max(s*a,s*b),rgb,kind);
  };
  // Framed bottom inset and center stile match the dark-and-olive source rails.
  const rectangular=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  draw(rectangular(.043,.10,.898,.427),.047,.063,edge,9);
  for(const [x,X] of [[.079,.382],[.482,.851]])
   draw(rectangular(x,.146,X,.363),.059,.068,forest,10);
  draw(rectangular(.392,.14,.452,.388),.061,.073,olive,11);
  draw(rectangular(.018,.081,.088,1.613),.051,.075,olive,11);
  draw(rectangular(.048,.427,.931,.486),.054,.073,limestone,11);
  // The mirrored bright diagonal is a raised heraldic rib, not stained glass
  // or a pasted sprite. A dark undercut and pale lip carry around the edges.
  // Concave outline split strip-by-strip, so no fan triangle crosses the notch.
  const ridgeT=[[.088,.652],[.261,.671],[.418,.794],[.572,.968],[.748,1.144],[.866,1.194]];
  const ridgeB=[[.088,.553],[.184,.548],[.334,.601],[.489,.746],[.793,1.018],[.902,1.102]];
  for(let j=0;j<ridgeT.length-1;j++){
   const a=ridgeT[j],b=ridgeT[j+1],c0=ridgeB[j+1],d=ridgeB[j];
   draw([a,b,c0,d],.052,.080,ivory);
   const E=line(a,d,.22),F=line(b,c0,.22);
   draw([a,b,F,E],.079,.084,highlight);
  }
  // Smaller dark-outlined blade above the main pale rib, matching the
  // alternating olive and green islands inside the original emblem.
  const upper=[[.129,.987],[.253,1.091],[.392,1.249],[.512,1.382],[.650,1.485],[.749,1.492]];
  const lower=[[.113,.879],[.205,.970],[.340,1.110],[.458,1.257],[.604,1.390],[.744,1.439]];
  for(let j=0;j<upper.length-1;j++){
   const a=upper[j],b=upper[j+1],c0=lower[j+1],e=lower[j];
   draw([a,b,c0,e],.051,.064,edge,9);
   draw([line(a,e,.08),line(b,c0,.08),line(b,c0,.31),line(a,e,.31)],.063,.069,limestone,11);
  }
  // Loft the raised border from the same outline, keeping geometry for
  // the rear view as well as the front. Move the whole leaf and rib together.
  for(let j=3;j<leaf.length-1;j++){
   const a=leaf[j],b=leaf[j+1],e=line(a,[.47,.91],.12),f=line(b,[.47,.91],.12);
   draw([a,b,f,e],.043,.076,j%3?ivory:limestone);
  }
  // Pull rings seat toward the center. The pins and dark hinge keepers
  // are deliberately modest; the relief remains the focal point.
  for(const z of [-.083,.083]){
   const x=.134*side;
   bevelBox(x-.034,.464,.068,.097,z-.014,z+.014,.008,edge,olive,0);
   for(let j=0;j<14;j++){
    const at=(k,r)=>[x+r*Math.cos(k*Math.PI/7),.485+r*Math.sin(k*Math.PI/7)];
    depth([at(j,.038),at(j+1,.038),at(j+1,.025),at(j,.025)],z-.020,z+.020,olive,0);
   }
  }
  for(let j=start+2;j<p.length;j+=3)p[j]=Math.round((p[j]+h.z)*10000)/10000;
  parts.push({start,end:p.length,...h});
 }
 return {p,c,surfaces,parts,clearance:U};
}

// The mint façade is a masonry tunnel. The six round stone details
// are up on the deck, not a pair of doors in front of the passage.
export function watergateModel({mint,light,gleam,green,shadow,water,shore}) {
 const {p,c,surfaces,depth,box,bevelBox,quad,tri}=thresholdMesh();
 const half=.78,front=.37,back=-2.12,shoulder=1.03;
 const radius=(a,r,h)=>[r*Math.cos(a),shoulder+h*Math.sin(a)];
 // Straight sidewalls with chamfered ashlar returns. Leave the tunnel
 // physically open from the stone steps to the far side of the chamber.
 for(const side of [-1,1]){
  const x=side<0?-1.323:half;
  bevelBox(x-.044,-.02,.628,.17,back-.07,front+.07,.032,green,mint);
  for(let band=0;band<4;band++)for(let j=0;j<6;j++){
   const z0=back+(front-back)*j/6,z1=back+(front-back)*(j+1)/6;
   bevelBox(x,.15+band*.219,.543,.216,z0+.008,z1-.008,.018,(j+band)%4?mint:green,light);
  }
 }
 // Hood lip, real vault soffit, and matching rear opening.
 for(let k=0;k<38;k++){
  const a=k*Math.PI/38,b=(k+1)*Math.PI/38;
  const ring=(x,X,y,Y)=>[radius(a,x,y),radius(a,X,Y),radius(b,X,Y),radius(b,x,y)];
  depth(ring(half,1.322,.517,.883),back,front,green);
  // Four stacked edges catch light as one flowing chamfer.
  for(const z of [front,-back]){
   const t=z===front?1:-1;
   const band=(x,X,y,Y,dep,col)=>depth(ring(x,X,y,Y),Math.min(z*t,(z+dep)*t),Math.max(z*t,(z+dep)*t),col);
   band(.779,.874,.516,.635,.025,shadow);
   band(.874,1.013,.635,.749,.067,green);
   band(1.013,1.180,.749,.853,.105,mint);
   band(1.18,1.322,.853,.883,.081,light);
  }
 }
 // Spandrels bear the flat, carved deck on the sidewalls. They stop
 // short of the front lip so the round hood still reads as its own stone.
 for(const side of [-1,1]){
  const profile=[[.49,1.838],[.72,1.732],[.99,1.564],[1.173,1.428],[1.32,1.285],
    [1.32,1.906],[.49,1.906]].map(([x,y])=>[x*side,y]);
  depth(profile,back+.055,front-.12,mint);
 }
 // Roof deck: a raised frame and six carved circular medallions in two
 // columns, measured from the sprite as horizontal plan details.
 bevelBox(-1.394,1.892,2.788,.113,back-.095,.337,.028,mint,light);
 box(-.846,2.004,1.692,.036,-1.974,-.463,green);
 for(const side of [-1,1]){
  const x=side<0?-1.07:.839;
  for(let j=0;j<7;j++){
   const z=-2.061+j*.344;
   bevelBox(x,2.005,.231,.082,z,z+.329,.018,j%3?mint:light,light);
  }
 }
 for(const z of [-2.083,-.485])for(let i=0;i<5;i++){
  const x=-.824+i*.33;
  bevelBox(x,2.008,.318,.07,z-.046,z+.079,.016,mint,light);
 }
 const disk=(x,z,r,y,col)=>{
  for(let k=0;k<32;k++){
   const at=i=>[x+r*Math.cos(i*Math.PI/16),y,z+r*Math.sin(i*Math.PI/16)];
   tri([x,y,z],at(k+1),at(k),col);
  }
 };
 for(const x of [-.415,.415])for(const z of [-1.795,-1.316,-.837]){
  bevelBox(x-.366,2.039,.732,.033,z-.221,z+.221,.012,green,mint);
  // Quarried rings are layered physical relief, not painted pixels.
  for(let i=0;i<32;i++){
   const at=(k,r,y)=>[x+r*Math.cos(k*Math.PI/16),y,z+r*Math.sin(k*Math.PI/16)];
   quad(at(i,.101,2.081),at(i+1,.101,2.081),at(i+1,.195,2.081),at(i,.195,2.081),light);
   quad(at(i,.195,2.081),at(i+1,.195,2.081),at(i+1,.211,2.067),at(i,.211,2.067),mint);
  }
  disk(x,z,.097,2.074,shadow);disk(x,z,.047,2.077,gleam);
 }
 box(-.032,2.056,.064,.026,-1.971,-.476,light);
 // Four treads rise toward the open mouth. The paved approach is a
 // removable segment and is laid flat, not projected up the face.
 for(let i=0;i<4;i++){
  const z=.54+i*.171,y=.128-i*.035;
  bevelBox(-.775,-.12,1.55,.12+y,z,z+.189,.011,i%2?mint:green,light);
 }
 bevelBox(-.765,-.055,1.53,.183,back-.12,.56,.011,mint,green);
 for(let i=0;i<5;i++){
  const z=1.24+i*.285;
  bevelBox(-.708,-.069,1.416,.17,z,z+.272,.014,mint,light);
  box(-.378,.101,.756,.016,z+.07,z+.203,green);
  box(-.268,.117,.536,.007,z+.103,z+.161,mint);
 }
 // Low parapets use the same end-cap and stone profile as the cornice.
 for(const x of [-1.39,.998]){
  box(x,-.146,.392,.18,front+.047,2.63,green);
  box(x<0?x+.39:x-.31,-.174,.31,.083,front+.045,2.64,shore);
 }
 for(const x of [-1.39,.998])for(let i=0;i<7;i++){
  const z=.64+i*.286;
  bevelBox(x,-.023,.392,.273,z,z+.272,.033,i%2?mint:light,light);
 }
 // Two short context pieces of water; the game will supply its own pond.
 bevelBox(-2.45,-.28,4.90,.052,-2.30,2.97,.012,shadow,green);
 for(const [x,w] of [[-2.45,1.059],[1.39,1.06]]){
  box(x,-.215,w,.108,-2.30,2.97,water,12);
  box(x,-.231,w,.015,-2.30,2.97,shore);
 }
 return {p,c,surfaces};
}

// Room 267's four native updates clear the span from the middle. This
// small exhibit uses lateral motion as a 3D interpretation of those tiles.
export function sluiceModel({iron,mid,bright,red,dark,water,stone}) {
 const {p,c,surfaces,depth,box,bevelBox}=thresholdMesh();
 for(const side of [-1,1]){
  const x=side<0?-2.32:.96;
  bevelBox(x,-.106,1.36,.262,-1.09,1.55,.023,stone,mid);
  for(const z of [-.51,.27])bevelBox(x,.155,1.36,1.405,z,z+.205,.025,mid,bright);
  bevelBox(x,1.536,1.36,.153,-.575,.53,.023,iron,bright);
  for(const z of [-.561,.479])for(let k=0;k<4;k++){
   const yy=.28+k*.294;
   bevelBox(x+.019,yy,1.324,.028,z-.013,z+.012,.006,iron,mid);
   const xt=x+(k%2?.731:.48);
   box(xt,yy+.03,.026,.242,z-.008,z+.008,iron);
  }
  // Guides inside each pocket are fixed; the relieved plate fits between.
  for(const zz of [-.205,.191]){
   bevelBox(x+.028,.275,1.30,.052,zz-.018,zz+.018,.012,iron,bright);
   bevelBox(x+.028,1.115,1.30,.049,zz-.018,zz+.018,.011,iron,bright);
  }
 }
 box(-.958,-.125,1.916,.079,-1.30,1.55,water,12);
 const parts=[];
 for(const sign of [-1,1]){
  const start=p.length;
  const poly=(a)=>a.map(([x,y])=>[sign*x,y]);
  const panel=[[.013,.408],[.453,.401],[.697,.588],[.958,.869],[.959,1.082],[.013,1.081]];
  depth(poly(panel),-.093,.093,iron,9);
  const add=(shape,z,w,col)=>{
   depth(poly(shape),z,w,col,9);depth(poly(shape),-w,-z,col,9);
  };
  add([[.019,.449],[.419,.438],[.659,.601],[.903,.882],[.907,1.048],[.018,1.047]],.086,.113,mid);
  add([[.027,1.015],[.911,1.015],[.911,1.066],[.027,1.066]],.108,.127,bright);
  add([[.078,.622],[.289,.833],[.408,.944],[.808,.971],[.782,.906],[.452,.882],[.135,.59]],.112,.131,bright);
  add([[.105,.577],[.288,.744],[.445,.607],[.333,.472],[.189,.473]],.123,.137,dark);
  add([[.156,.590],[.288,.697],[.378,.610],[.300,.522],[.219,.526]],.138,.151,red);
  add([[.222,.609],[.295,.637],[.321,.590],[.266,.551]],.152,.159,dark);
  add([[.015,.513],[.08,.578],[.128,.497],[.074,.431],[.016,.436]],.116,.140,bright);
  parts.push({start,end:p.length,x:0,z:0,sign});
 }
 return {p,c,surfaces,parts,track:[.96,2.32],gap:[-.305,.27]};
}
