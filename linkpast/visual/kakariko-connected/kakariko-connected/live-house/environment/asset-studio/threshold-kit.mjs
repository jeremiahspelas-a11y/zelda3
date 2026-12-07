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
export function watergateFirstPass({mint,light,gleam,green,shadow,water,shore}) {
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

// Measured against the checked-in private Watergate sprite crop. X is
// directly measured; physical clear height is chosen first, then each
// sprite row fixes world depth at that height, not an artificial ramp.
export const WATERGATE_SURVEY={
 angle:58,ppu:16,origin:[1919.5,3838.5],
 landmarks:[['roof back',1919.5,3760.5],['roof field front',1919.5,3807.5],
  ['hood lip',1919.5,3818.5],['mouth apex',1919.5,3824.5],['threshold',1919.5,3838.5],
  ['left deck edge',1888.5,3770.5],['right deck edge',1950.5,3770.5],
  ...[3780,3788,3796].flatMap((y,i)=>[['medallion '+(2*i+1),1912.5, y],['medallion '+(2*i+2),1926.5,y]]),
  ['left approach',1888.5,3858.5],['right approach',1950.5,3858.5],
  ['patterned paving',1919.5,3850.5],['last patterned paver',1919.5,3883.5],['foot of south stairs',1919.5,3903.5]],
};
export const WATERGATE_STAIRS={upper:[3834,3837,3841],lower:[3888,3892,3896,3900]};
export function watergateModel({mint,light,gleam,green,shadow,water,shore},{full=true,worn=full,ledge=worn,joined=ledge,rails=joined&&full,trace=null,crownRim=Boolean(trace)&&joined,descending=Boolean(trace)&&rails}={}){
 const {p,c,surfaces,depth,box,bevelBox,quad,tri}=thresholdMesh();
 const F=WATERGATE_SURVEY,A=F.angle*Math.PI/180;
 const x=px=>(px-F.origin[0])/F.ppu;
 const z=(row,h)=>(row-F.origin[1]+F.ppu*h*Math.cos(A))/(F.ppu*Math.sin(A));
 const rise=rails?.20:0,deck=2.48+rise,hood=2.37+rise,clear=1.66+rise,spring=trace?clear-(trace.mouth[3][0]-trace.mouth[0][0])/(F.ppu*Math.cos(A)):.99+rise,floor=.13+rise;
 const half=.6875,outer=1.069;
 const front=z(3824.5,clear),lipFront=z(3818.5,hood),frontDeck=z(3811.5,deck),back=z(3760.5,deck);
 const border=x(1950.5),rim=.875,bodyEdge=rails?border-.31:border;
 const throat=(a,r,h)=>{
  const x=Math.cos(a),sine=Math.sin(a);
  if(!trace)return [r*x,spring+h*sine];
  const run=trace.mouth.slice(0,4).map(([row,l,r])=>[row,(r-l)/2]);
  const want=Math.abs(x)*run.at(-1)[1];
  // The source starts with sixteen dark pixels across its crown,
  // not a single-pixel elliptical peak. Match that flattened span.
  let crown=1;
  for(let i=1;i<run.length;i++)if(want>run[i-1][1]&&want<=run[i][1]){
   crown=1-(run[i-1][0]-run[0][0]+(want-run[i-1][1])/(run[i][1]-run[i-1][1]))/3;break;
  }
  // The opening is traced; the successive outer stone bands blend
  // that same profile outward into a rounded hood shell.
  const w=Math.max(.37,1-(r-half)*1.3);
  return [r*x,spring+h*(w*crown+(1-w)*sine)];
 };
 // A genuine rounded stone shell, with quarter-circle rollovers
 // around both horizontal and vertical arrises, inside the same box.
 // Keep the older study byte-for-byte reproducible when worn is false.
 function stone(X,Y,W,H,z0,z1,bevel,col,edge=col){
  if(!worn){bevelBox(X,Y,W,H,z0,z1,bevel,col,edge);return;}
  const r=Math.min(bevel*1.52,H*.33,W*.22,(z1-z0)*.22);
  const levels=[];
  for(let j=0;j<=2;j++){
   const a=j*Math.PI/4;
   levels.push([Y+r*(1-Math.cos(a)),r*(1-Math.sin(a))]);
  }
  for(let j=2;j>=0;j--){
   const a=j*Math.PI/4;
   levels.push([Y+H-r*(1-Math.cos(a)),r*(1-Math.sin(a))]);
  }
  const ring=([y,q])=>{
   const left=X+q,right=X+W-q,near=z0+q,far=z1-q;
   const rad=Math.min(r*1.28,(right-left)*.45,(far-near)*.45);
   const centers=[[right-rad,far-rad],[left+rad,far-rad],[left+rad,near+rad],[right-rad,near+rad]];
   return centers.flatMap(([x,z],k)=>Array.from({length:3},(_,j)=>{
    const a=k*Math.PI/2+j*Math.PI/4;
    return [x+Math.cos(a)*rad,y,z+Math.sin(a)*rad];
   }));
  };
  const bands=levels.map(ring);
  for(let k=0;k<bands.length-1;k++){
   const Q=bands[k],P=bands[k+1];
   const tone=k===0||k===bands.length-2?edge:col;
   for(let j=0;j<P.length;j++){
    const q=(j+1)%P.length;quad(Q[j],P[j],P[q],Q[q],tone,13);
   }
  }
  for(const [l,cap] of [[0,bands[0]],[1,bands.at(-1)]]){
   const mid=[X+W/2,l?Y+H:Y,(z0+z1)/2];
   for(let j=0;j<cap.length;j++){
    const q=(j+1)%cap.length;tri(mid,cap[l?q:j],cap[l?j:q],col,13);
   }
  }
 }
 const survey=new Map(F.landmarks.map(row=>[row[0],row.slice(1)])),anchors=[];
 const mark=(name,y)=>{const [px,py]=survey.get(name);const xyz=[x(px),y,z(py,y)];anchors.push({name,xyz,pixel:[px,py]});return xyz};
 // Full-width roof supports outside the actual passage. The roof recedes
 // farther than the little projecting hood, as in the pixel plan.
 for(const sign of [-1,1]){
  const side=sign<0?-bodyEdge:half;
  if(rails)box(side,-.139,bodyEdge-half,.231+rise,back,frontDeck,mint);
  for(let row=0;row<4;row++)for(let j=0;j<7;j++){
   const dz=(frontDeck-back)/7;
   stone(side,.09+rise+row*.49,bodyEdge-half,.486,back+j*dz+.008,back+(j+1)*dz-.008,.02,(row+j)%5===0?green:mint,light);
  }
  // Trace the stone shoulders separately from the wider roof footprint.
  box(sign<0?-outer:half,.128,outer-half,trace?spring-.115:1.095+rise,frontDeck,front+.008,mint,6);
 }
 for(let k=0;k<48;k++){
  const a=k*Math.PI/48,b=(k+1)*Math.PI/48;
  const ring=(r,R,h,H)=>[throat(a,r,h),throat(a,R,H),throat(b,R,H),throat(b,r,h)];
  depth(ring(half,outer,clear-spring,hood-spring),back,frontDeck,green);
  depth(ring(half,.756,clear-spring,clear-spring+.16),frontDeck,front,shadow);
  depth(ring(.756,.862,clear-spring+.16,clear-spring+.42),frontDeck,front,mint);
  depth(ring(.862,outer,clear-spring+.42,hood-spring),frontDeck,lipFront,light);
 }
 // A row-calibrated face cap closes the shoulders without filling the arch.
 for(const s of [-1,1]){
  const pts=[[outer,spring],[bodyEdge,spring],[bodyEdge,deck-.16],[.55,deck-.16],[.55,2.1+rise],[.78,1.82+rise],[outer,1.29+rise]].map(([X,Y])=>[X*s,Y]);
  depth(pts,frontDeck-.16,frontDeck,green);
 }
 const rearClosure=descending?{start:p.length,face:back-.008,inside:back+.245}:null;
 if(rearClosure){
  const B=rearClosure;
  const base=-.53,first=.09+rise,top=first+4*.49-.004;
  // Structural back wall, joined behind the existing side masonry. Face
  // stones are setback in staggered running bond, not a second doorway.
  box(-bodyEdge+.012,base,2*(bodyEdge-.012),top-base,back+.029,B.inside,green,13);
  for(let row=0;row<4;row++){
   const L=-bodyEdge,R=bodyEdge,y=first+row*.49,step=(R-L)/5;
   const joints=[L,...Array.from({length:5},(_,j)=>L+step*(j+(row%2?.5:1))).filter(x=>x<R-.001),R];
   for(let j=0;j<joints.length-1;j++){
    const l=joints[j]+.006,r=joints[j+1]-.006;
    bevelBox(l,y,r-l,.486,B.face,back+.131,.020,(row+j)%5===0?green:mint,light,13);
   }
  }
  // Matching stone plinth and upper band turn the back corners.
  for(const [y,h,col] of [[first-.149,.139,mint],[top-.101,.097,green]]){
   bevelBox(-bodyEdge-.023,y,2*bodyEdge+.046,h,back-.026,back+.111,.021,col,light,13);
   for(const side of [-1,1]){
    const x=side===1?bodyEdge-.111:-bodyEdge-.023;
    bevelBox(x,y,.134,h,back-.023,frontDeck+.012,.021,col,light,13);
   }
  }
  B.end=p.length;
 }
 const centerTop=ledge?deck+(rails?.306:.176):deck, ledgeTop=deck-.042;
 const [, ,roofEnd]=mark('roof field front',centerTop+.057);
 const capZ=frontDeck+.04,r=.415,cap=[];
 cap.push([-border,capZ],[-border,back+r]);
 for(let i=1;i<=10;i++){
  const t=Math.PI+i*Math.PI/20;
  cap.push([-border+r+r*Math.cos(t),back+r+r*Math.sin(t)]);
 }
 cap.push([border-r,back]);
 for(let i=1;i<=10;i++){
  const t=1.5*Math.PI+i*Math.PI/20;
  cap.push([border-r+r*Math.cos(t),back+r+r*Math.sin(t)]);
 }
 cap.push([border,capZ]);
 const level=(poly,y0,y1,col)=>{
  const v=(i,y)=>[poly[i][0],y,poly[i][1]];
  for(let k=1;k+1<poly.length;k++){
   tri(v(0,y1),v(k+1,y1),v(k,y1),col);tri(v(0,y0),v(k,y0),v(k+1,y0),col);
  }
  for(let k=0;k<poly.length;k++){const j=(k+1)%poly.length;quad(v(k,y0),v(j,y0),v(j,y1),v(k,y1),col);}
 };
 let roofTiers=null,roofShell=null,crown=null,panel=null;
 const wallTop=.09+rise+3*.49+.486, roofSeat=wallTop-.041;
 if(!ledge)level(cap,deck-.166,deck,mint);
 else{
  // Each rounded loop is sampled along the same four arcs. The outer coping
  // remains a low, shallow shelf while a soft inside shoulder lifts up to
  // the central medallion field. No part of the crown hangs above the walls.
  function curved(width,y,rearRow,noseRow,rr,rf,world=false){
   const rear=world?rearRow:z(rearRow,y),front=world?noseRow:z(noseRow,y);
   const qs=[[width-rf,front-rf,rf,0],[-width+rf,front-rf,rf,1],[-width+rr,rear+rr,rr,2],[width-rr,rear+rr,rr,3]];
   return qs.flatMap(([X,Z,r,f])=>Array.from({length:9},(_,j)=>{
    const a=f*Math.PI/2+j*Math.PI/16;return [X+r*Math.cos(a),y,Z+r*Math.sin(a)];
   }));
  }
  const stoneLedge=mint.map((c,i)=>c*.86+green[i]*.14);
  let colors=[green,mint,light,stoneLedge,green,mint,light];
  if(joined)colors=[stoneLedge,green,...colors];
  roofTiers=[
   // The bottom loop seats 4 cm into the actual side courses. The
   // next loop carries the same stone outward into the weathered cap.
   ...(joined?[
    curved(border-.099,roofSeat,back+.029,frontDeck+.014,.338,.186,true),
    curved(border-.055,wallTop+.055,back+.017,frontDeck+.020,.38,.20,true),
   ]:[]),
   curved(border-.031,deck-.165,3761.7,3812.1,.42,.26),
   curved(border,ledgeTop-.037,3760.45,3811.9,.43,.28),
   curved(border-.019,ledgeTop,3760.9,3811.45,.43,.27),
   curved(1.513,ledgeTop,3764.9,3810.05,.32,.194),
   curved(1.473,ledgeTop+.025,3765.6,3809.65,.31,.19),
   curved(1.378,centerTop-.028,3767.05,3809.14,.285,.172),
   curved(1.344,centerTop,3767.62,3808.85,.274,.164),
  ];
  if(crownRim&&joined){
   // Raise only the perimeter. The inner deck and carved panel keep
   // their positions; the coping is part of the same closed roof shell.
   const frameFront=z(3808.85,centerTop), crest=centerTop+.145;
   const topRings=[
    [.02,.049],[.12,.104],[.16,crest-ledgeTop-.091],
    [.23,crest-ledgeTop-.040],[.32,crest-ledgeTop-.011],
    [.43,crest-ledgeTop],[.52,crest-ledgeTop-.007],
    [.64,crest-ledgeTop-.036],[.72,crest-ledgeTop-.077],
    [.78,.134],[.88,.041],[1,0]
   ];
   const raised=topRings.map(([v,h])=>curved(
    (border-.015)*(1-v)+1.513*v,ledgeTop+h,
    z(3760.9,ledgeTop)+.297*v,frameFront+.300-.265*v,
    .43-.11*v,.278-.084*v,true));
   // The new rounded nose clears the existing inner shoulder in depth.
   // Keep the last two loops, which define the actual center, identical.
   roofTiers.splice(5,2,...raised,curved(1.473,ledgeTop+.025,z(3765.6,ledgeTop+.025),frameFront+.024,.31,.19,true));
   colors.splice(4,2,...[mint,green,mint,mint,light,light,light,mint,mint,green,green,stoneLedge,stoneLedge]);
   crown={crest,aboveCarvings:crest-(centerTop+.064),outerLoop:4,crestLoop:10};
  }
  const shellStart=p.length;
  for(let i=0;i<roofTiers.length-1;i++){
   const A=roofTiers[i],B=roofTiers[i+1];
   for(let k=0;k<A.length;k++){
    const j=(k+1)%A.length;
    quad(A[k],B[k],B[j],A[j],colors[i],13);
   }
  }
  const T=roofTiers.at(-1), bottom=roofTiers[0];
  for(let k=1;k+1<T.length;k++){
   tri(T[0],T[k+1],T[k],mint,13);
   tri(bottom[0],bottom[k],bottom[k+1],green,13);
  }
  roofShell={start:shellStart,end:p.length};
 }
 const panelLeft=x(1906.5),panelRight=x(1932.5);
 const panelStart=p.length;
 stone(panelLeft,centerTop,panelRight-panelLeft,.044,z(3774.5,centerTop+.044),roofEnd,.013,green,mint);
 const tabletEnd=p.length;
 if(!ledge){
  for(const sign of [-1,1]){
   for(let j=0;j<7;j++){
    const a=3764.5+j*6,b=a+5.8,R=sign<0?-border:.94;
    const chamfer=j===0?.072:0;
    stone(R+(sign<0?chamfer:0),deck,border-.94-chamfer,.071,z(a,deck+.071),z(b,deck+.071),.018,j%3?mint:light,light);
   }
  }
 }else if(!crown){
  // Narrow stone joints across the flat part of the ledge, not raised blocks.
  for(const sign of [-1,1])for(const row of [3769,3776,3783,3790,3797,3804]){
   const xx=sign<0?-border+.047:1.562;
   box(xx,ledgeTop+(joined?-.002:.0005),border-1.617,joined?.0065:.004,z(row,ledgeTop),z(row,ledgeTop)+.019,green,13);
  }
 }
 const reliefStart=p.length;
 box(-.033,centerTop+(joined?.038:.044),.066,joined?.034:.028,z(3775.5,centerTop+.071),z(3806.2,centerTop+.071),light);
 for(let index=1;index<=6;index++){
  const [X,Y,Z]=mark('medallion '+index,centerTop+.064);
  const radiusScale=trace?(trace.rosettes[index-1][1]-trace.rosettes[index-1][0])/(16*.396):1;
  for(let k=0;k<32;k++){
   const v=(i,r,y)=>[X+r*Math.cos(i*Math.PI/16)*radiusScale,y,Z+r*Math.sin(i*Math.PI/16)*Math.sqrt(radiusScale)];
   quad(v(k,.096,Y),v(k+1,.096,Y),v(k+1,.179,Y),v(k,.179,Y),light);
   quad(v(k,.179,Y),v(k+1,.179,Y),v(k+1,.198,Y-.015),v(k,.198,Y-.015),mint);
   tri([X,Y,Z],v(k+1,.047,Y),v(k,.047,Y),gleam);
   if(joined){
    // The relief edges have real sidewalls sunk into the tablet, not
    // a hovering ring above a separately modeled tablet.
    const seat=centerTop+.041;
    quad(v(k,.198,Y-.015),v(k+1,.198,Y-.015),v(k+1,.198,seat),v(k,.198,seat),green);
    quad(v(k,.096,Y),v(k,.096,seat),v(k+1,.096,seat),v(k+1,.096,Y),green);
    quad(v(k,.047,Y),v(k+1,.047,Y),v(k+1,.047,seat),v(k,.047,seat),mint);
   }
  }
 }
 panel={tablet:{start:panelStart,end:tabletEnd},relief:{start:reliefStart,end:p.length}};
 // Short upper steps around the mouth, then the narrow patterned
 // paving between the wider side strips of the approach.
 const threshold=z(rails?3834.25:3838.5,floor);
 const walkTop=rails?.155:.058;
 const upperRows=rails?(trace?.upper??WATERGATE_STAIRS.upper):Array.from({length:4},(_,j)=>3838.5+1.95*j);
 const upper=upperRows.map((row,i)=>{
  const top=floor-(rails?.058:.023)*i;
  return {top,row,z0:z(row,top),z1:Math.max(z(rails?(i+1<upperRows.length?upperRows[i+1]+.13:3846.55):row+2.12,top),rails&&i===0?front+.07:-99)};
 });
 const lowerRows=rails?(trace?.lower??WATERGATE_STAIRS.lower):Array.from({length:4},(_,j)=>3887.8+j*3.89);
 let lower=lowerRows.map((row,i)=>{
  const top=(rails?.102:.052)-(rails?(.102+.086)/3:.046)*i;
  return {top,row,z0:z(row,top),z1:z(i===3?3903.5:rails?lowerRows[i+1]+.16:row+4.05,top)};
 });
 const stairProfile=rails&&trace?.lowerBands;
 const step=.130,nosing=.018,treadCap=.044,bed=.012;
 const lowerGround=stairProfile?walkTop-step*stairProfile.length:-.086;
 let masonry=null;
 if(stairProfile){
  lower=trace.lowerBands.map((b,i)=>{
   const top=walkTop-step*i, bottom=top-step;
   // Place the rounded nosing on the green band traced from the source.
   // Each next tread starts exactly against the previous riser.
   return {...b,top,bottom,z1:z(b.face+.85,top),x0:x(b.left),x1:x(b.right)};
  });
  lower.forEach((t,i)=>{
   t.z0=i?lower[i-1].z1:2*t.z1-lower[1].z1;
   t.bottom=i+1<lower.length?lower[i+1].top:lowerGround;
  });
 }
 let interior=null;
 if(rearClosure){
  const width=2*half,lip=threshold-.49,base=-.850;
  const zBack=rearClosure.inside, landing=floor-6*.160;
  const stepRun=.338, frontLanding=upper[0].z1-.082;
  interior={start:p.length,lip,landing,zBack,front:frontLanding,base,
            focus:(frontLanding+zBack)/2,steps:[]};
  const slab=(top,z0,z1,j)=>{
   const start=p.length;
   box(-half,base,width,top-base-.026,z0,z1,green,13);
   bevelBox(-half,top-.026,width,.026,z0,z1,.005,j%2?light.map((v,k)=>v*.88+mint[k]*.12):light,mint,13);
   return {top,z0,z1,start,end:p.length};
  };
  // Enter the upper landing before the first drop; all six risers face the
  // door. Behind them is a level lower landing, not an outside exit.
  interior.upper=slab(floor,lip,frontLanding,1);
  for(let j=0;j<6;j++){
   const z1=lip-j*stepRun,z0=j===5?zBack:lip-(j+1)*stepRun;
   interior.steps.push(slab(floor-(j+1)*.160,z0,z1,j));
  }
  const ledge=mint.map((a,j)=>a*.44+green[j]*.56);
  for(const side of [-1,1]){
   const left=side<0?-half-.17:half;
   box(left,base,.17,floor+.26-base,zBack,frontLanding,green,13);
   for(let j=0;j<7;j++){
    const t=j/7,v=(j+1)/7;
    const zz0=zBack+(frontLanding-zBack)*t+.003,zz1=zBack+(frontLanding-zBack)*v-.003;
    box(left+(side<0?.007:-.007),base+.09,.17,floor+.20-base,zz0,zz1,j%3?ledge:mint,13);
    bevelBox(left-.013,floor+.20,.196,.066,zz0,zz1,.010,mint,light,13);
   }
  }
  // Lower landing meets a built back, with a recessed darker wall base
  // in the cutaway. The full height masonry is present in exterior mode.
  box(-half-.17,base,width+.34,floor+.267-base,zBack-.12,zBack,green,13);
  bevelBox(-half-.17,floor+.196,width+.34,.071,zBack-.142,zBack+.01,.012,mint,light,13);
  interior.end=p.length;
 }else{
  box(-half,-.08,2*half,.08+floor,back-.026,threshold-.38,shadow);
  stone(-half,-.08,2*half,.08+floor,threshold-.38,threshold,.011,mint,green);
 }
 for(const [j,{top,z0,z1}] of upper.entries()){
  stone(-half,-.079,2*half,.079+top,z0,z1,.009,j%2?mint:green,light);
 }
 const walkEnd=full?3887.8:3877.5,footRow=full?3903.5:3877.5;
 const end=z(walkEnd,walkTop),foot=full?(stairProfile?lower.at(-1).z1+.066:z(footRow,lowerGround)):end,pavers=full?5:4;
 box(-border+rim,-.15,2*(border-rim),walkTop+.15,z(3845.4,walkTop),stairProfile?lower[0].z0:end,green);
 for(let i=0;i<pavers;i++){
  const Z=z(i===4?3880.35:3846.8+i*7.8,walkTop);
  const floorWidth=x(1926.5)-x(1912.5);
  stone(-floorWidth/2,walkTop-.01,floorWidth,.029,Z,Z+.535,.009,mint,light);
  box(-.343,walkTop+.02,.686,.012,Z+.145,Z+.423,green);
  box(-.245,walkTop+.032,.49,.005,Z+.225,Z+.34,mint);
 }
 if(!rails)for(const sign of [-1,1]){
  const xx=sign<0?-border:border-rim;
  box(xx,-.147,rim,.172,frontDeck,end,green);
  const X=sign<0?-border+rim:half, W=border-rim-half;
  stone(X,-.14,W,.24,z(3820.5,.10),z(3845.5,.10),.015,green,mint);
  for(let k=0;k<(full?9:8);k++){
   const a=3818.5+k*7.7;if(a>=(full?3880.5:3877))break;
   const Z0=z(a,.269),Z1=z(Math.min(a+7.5,full?3880.5:3878),.269);
   stone(xx,.016,rim,.253,Z0,Z1,.024,k%3?mint:light,light);
  }
 }
 // The old inspection crop stopped before the last tile and landing.
 // Build the missing stretch as courses and treads, never by scaling
 // the existing mint arch or the paving motifs.
 if(full){
  const stoneGround=lowerGround;
  if(stairProfile){
   // Each tread sits on a continuous bed on a setback stone course.
   // Each course extends under the landing and bears directly on the next
   // course; the lowest course is keyed into a wider buried footing.
   const {x0:L,x1:R}=lower[0],rear=end-.23;
   const inset=.021;
   const wrap=(x0,y0,x1,y1,z0,z1,color,radius=0,edge=color)=>{
    const start=p.length;
    if(radius)stone(x0,y0,x1-x0,y1-y0,z0,z1,radius,color,edge);
    else box(x0,y0,x1-x0,y1-y0,z0,z1,color,13);
    return {x0,x1,y0,y1,z0,z1,start,end:p.length};
   };
   const fs=lowerGround-.180,ff=lower.at(-1).z1+.057;
   const footing=wrap(-border+.022,fs,border-.022,lowerGround,rear-.115,ff,mixWater(green,shadow,.16),.015);
   const courses=[];
   for(const [i,t] of lower.entries()){
    const coreTop=t.top-treadCap-bed,baseTop=t.top-treadCap;
    // The top course is embedded in the main platform; each subsequent
    // one steps forward. There are no air pockets under the treads.
    const core=wrap(L-inset,t.bottom,R+inset,coreTop,rear,t.z1-nosing,mixWater(mint,green,.60));
    const bedding=wrap(L+.003,coreTop,R-.003,baseTop,rear,t.z1-nosing,mixWater(green,shadow,.55));
    const tread=wrap(L,baseTop,R,t.top,i?rear:lower[0].z0,t.z1,i%2?mixWater(light,mint,.12):light,.010,mint);
    const jointZ=core.z1+.0004;
    box(L-inset+.003,t.bottom+.002,R-L+2*inset-.006,.007,jointZ,jointZ+.001,mixWater(green,shadow,.39),13);
    courses.push({core,bedding,tread});
   }
   // A low stone runout gives the bottom riser a visible ground contact.
   const apron=wrap(L-.080,lowerGround-.056,R+.080,lowerGround,
                    lower.at(-1).z1-.031,foot+.265,mixWater(mint,green,.60),.012);
   masonry={courses,footing,apron,nosing,ground:lowerGround,pillars:[]};
  }else for(const [i,{top:y,z0:Z0,z1:Z1}] of lower.entries()){
   stone(-.834,-.153,1.668,y+.153,Z0,Z1,.012,i%2?mint:light,green);
   box(-.817,y-.044,1.634,.015,Z1+.001,Z1+.004,mixWater(mint,shadow,.47));
  }
  function mixWater(a,b,w){return a.map((p,i)=>p*(1-w)+b[i]*w);}
  if(!rails)for(const sign of [-1,1]){
   const x0=sign<0?-border:border-rim;
   const z0=z(3880.4,.269),z1=z(3901.8,.23);
   stone(x0,-.15,rim,.375,z0,z1,.043,green,mint);
   stone(x0+.018,.196,rim-.036,.076,z0-.018,z(3887.2,.271),.028,light,mint);
   const xc=x0+rim*.5;
   for(let j=0;j<3;j++){
    const start=z(3887.5+j*4.15,.227);
    stone(xc-.286,.212,.572,.022,start,start+.275,.010,mint,light);
    box(xc-.168,.234,.336,.006,start+.104,start+.183,mixWater(green,shadow,.45));
   }
   box(x0+.014,stoneGround-.054,rim-.028,.036,z1-.007,z1+.018,shadow);
  }
  mark('last patterned paver',walkTop+.037);mark('foot of south stairs',stoneGround);
 }
 let rail=null,platform=null;
 if(rails){
  // One continuous coping runs at landing height from the two front
  // pillars along the causeway, then turns around the rear terrace.
  // For the untraced comparison model retain the original stair slope.
  const edge=border-.145,rear=back-.329,turn=.36;
  // All of the causeway, box, and rails bear on one raised dressed
  // stone platform. Its foot continues below the channel surface.
  const base=masonry?masonry.footing.y0+.015:-.196,deckTop=walkTop-.002,rearEdge=rear-.157,frontEdge=end+.065;
  const platformStart=p.length;
  if(interior){
   // The foundation is continuous around the opening, never across it.
   for(const side of [-1,1]){
    const X=side<0?-border:half+.118;
    stone(X,base,border-half-.118,deckTop-base,rearEdge,frontEdge,.043,green,mint);
   }
   for(const [Z0,Z1] of [[rearEdge,interior.zBack],[interior.lip,frontEdge]])
    bevelBox(-half-.122,base,2*(half+.122),deckTop-base,Z0,Z1,.014,green,mint,13);
  }else stone(-border,base,2*border,deckTop-base,rearEdge,frontEdge,.062,green,mint);
  for(const side of [-1,1]){
   const X=side<0?-border+.003:border-.017;
   box(X,base+.107,.014,.018,rearEdge+.079,frontEdge-.082,green,13);
  }
  platform={start:platformStart,end:p.length,width:2*border,top:deckTop,base,rear:rearEdge,front:frontEdge};
  for(const sx of [-1,1]){
   const x0=sx<0?-border:bodyEdge;
   box(x0,-.15,border-bodyEdge,.15+floor,back-.42,front+.097,green);
   box(sx<0?-border:border-rim,-.15,rim,.15+walkTop,upper.at(-1).z1,end,green);
  }
  box(-border,-.15,2*border,.15+floor,rear-.16,back+.025,green);
  const east=[[edge,masonry?walkTop:lowerGround,foot-.012]];
  if(!masonry)for(let i=lower.length-1;i>=0;i--)east.push([edge,lower[i].top,lower[i].z0]);
  east.push([edge,walkTop,end-.028],[edge,walkTop,upper.at(-1).z1+.074]);
  for(let i=upper.length-1;i>=0;i--)east.push([edge,upper[i].top,upper[i].z0]);
  east.push([edge,floor,rear+turn]);
  for(let i=1;i<=12;i++){
   const t=i*Math.PI/24;east.push([edge-turn+turn*Math.cos(t),floor,rear+turn-turn*Math.sin(t)]);
  }
  const widthNative=trace?(trace.rims[0][1]-trace.rims[0][0])/F.ppu:.268;
  const widen=(Z)=>trace?Math.max(0,Math.min(1,(Z-front+.18)/.47)):0;
  const tracedEast=east.map(([X,Y,Z])=>[X-(widthNative-.268)*.5*widen(Z),Y,Z]);
  const route=[...tracedEast,...tracedEast.slice().reverse().map(([x,y,z])=>[-x,y,z])];
  const start=p.length;
  const sections=route.map(([x,y,z],i)=>{
   const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)];
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
   const span=1+(widthNative/.268-1)*widen(z);
   return [[-.118,-.084],[.118,-.084],[.134,.025],[.131,.116],[.112,.164],[.073,.188],[-.073,.188],[-.112,.164],[-.131,.116],[-.134,.025]]
    .map(([w,h])=>[x+dz/len*w*span,y+h,z-dx/len*w*span]);
  });
  const tones=[green,green,mint,mint,light,light,light,mint,mint,green];
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<10;j++){
   const k=(j+1)%10,A=sections[i],B=sections[i+1];quad(A[j],B[j],B[k],A[k],tones[j],13);
  }
  for(const [s,end] of [[sections[0],false],[sections.at(-1),true]])
   for(let j=1;j<9;j++)tri(s[0],s[end?j+1:j],s[end?j:j+1],mint,13);
  rail={start,end:p.length,route,widthNative};
  if(masonry){
   // Two compact vertical terminal piers replace the former wedge walls.
   // The single level rail itself forms their shared cap and spans the
   // short opening between each pier and the end of the raised walkway.
   const front=tracedEast[0][2]-.004,back=front-.42;
   const inner=lower[0].x1+.090,outer=border-.041;
   for(const side of [-1,1]){
    const start=p.length;
    const layer=(narrow,lo,hi,round,col,edge)=>{
     const x0=side===1?inner+narrow:-outer+narrow;
     stone(x0,lo,outer-inner-2*narrow,hi-lo,back+narrow,front-narrow,round,col,edge);
    };
    const grade=masonry.ground,plinth=grade+.103,seat=walkTop+.039;
    layer(0,masonry.footing.y0+.025,plinth,.037,green,mint);
    layer(.031,plinth-.019,walkTop-.106,.027,mint,green);
    // The narrower neck seats into the common rail, not just alongside it.
    layer(.006,walkTop-.117,seat,.024,light,mint);
    masonry.pillars.push({start,end:p.length,side,inner,outer,front,back,seat});
   }
  }
  if(trace){
   // Raised, jointed coping was visible at these exact rows. Small
   // rounded stones seat into the continuous rail rather than floating.
   const capTop=walkTop+.195;
   for(let k=0;k<trace.railBands.length;k++)for(const side of [-1,1]){
    const [px0,px1]=trace.rims[side<0?0:1],endRow=trace.railBands[k]+5.7;
    const Z=z(trace.railBands[k]+.55,capTop);
    stone(x(px0)+.033,capTop-.033,(px1-px0)/F.ppu-.066,.036,Z,z(endRow,capTop),.022,k%2?light:mint,light);
   }
  }
 }
 // Keep the registered asset in its own coordinates. Lower the surrounding
 // grade relative to the masonry, leaving the engraved approach and stairs
 // unchanged. The original water colors identify opposite, offset banks;
 // the sprite cannot tell us the vertical drop, which is a studio choice.
 let siteGrade=null;
 if(masonry&&descending&&trace?.banks){
  const start=p.length;
  const grade=lowerGround-.10,channel=grade-.22,bed=channel-.14;
  const limit=2.68;
  const z0=platform.rear-.018,z1=masonry.apron.z1+.19;
  const dirt=[83,94,57],bankFace=[56,101,59];
  const shoreCol=shore.map((v,i)=>v*.84+dirt[i]*.16);
  // Bury the existing foundation along both flanks without filling the
  // chamber or obstructing the mouth. A level water plane never climbs it.
  for(const side of [-1,1]){
   box(side<0?-border+.004:border-.18,bed,.176,platform.base-bed+.036,
       platform.rear+.002,platform.front-.002,green,13);
  }
  box(-border+.004,bed,2*border-.008,platform.base-bed+.036,
      platform.rear+.002,platform.rear+.195,green,13);
  for(const [j,s] of [-1,1].entries()){
   const measured=trace.banks[j].map(([row,px])=>[z(row,grade),px===null?limit:Math.max(border,Math.min(limit,Math.abs(x(px))))]);
   const sections=[[z0,limit],...measured.filter(([Z])=>Z>z0&&Z<z1),[z1,limit]];
   const edge=(xx,yy,zz)=>[s*xx,yy,zz];
   for(let i=1;i<sections.length;i++){
    const [A,a]=sections[i-1],[B,b]=sections[i];
    const surface=(u,v,r,t,y,color,kind)=>{
     if(u===r&&v===t)return;
     const P=edge(u,y,A),Q=edge(v,y,B),R=edge(t,y,B),S=edge(r,y,A);
     const up=(a,b,c)=>s>0?tri(a,b,c,color,kind):tri(a,c,b,color,kind);
     if(v!==t)up(P,Q,R);
     if(u!==r)up(P,R,S);
    };
    surface(border,border,a,b,grade,shoreCol,9);
    if(a!==limit||b!==limit){
     surface(a,b,limit,limit,channel,water,12);
     quad(edge(a,grade,A),edge(b,grade,B),edge(b,channel-.012,B),edge(a,channel-.012,A),bankFace,9);
    }
   }
  }
  // A dry apron runs into the existing bottom tread; only the landscape
  // grades down beside it, never the steps or the door threshold.
  const near=masonry.apron.z1-.018;
  quad([-border,grade,near],[-border,grade,z1],[border,grade,z1],[border,grade,near],shoreCol,9);
  quad([masonry.apron.x0,lowerGround,near],[masonry.apron.x0,grade,z1],
       [masonry.apron.x1,grade,z1],[masonry.apron.x1,lowerGround,near],shore,9);
  siteGrade={start,end:p.length,grade,channel,bed,raisedBy:lowerGround-grade};
 }else{
  if(!rails)bevelBox(-2.68,-.22,5.36,.05,back-.20,foot+.08,.012,shadow,green);
  const waterTop=masonry?lowerGround-.042:-.120;
  for(const [xx,w] of [[-2.68,2.68-border],[border,2.68-border]])box(xx,waterTop-.051,w,.051,back-(rails?.57:.20),foot+.08,water,12);
 }
 mark('roof back',ledge?ledgeTop:deck);mark('hood lip',hood);mark('mouth apex',clear);mark('threshold',floor);
 mark('left deck edge',ledge?ledgeTop:deck);mark('right deck edge',ledge?ledgeTop:deck);
 mark('left approach',rails?walkTop+.188:.269);mark('right approach',rails?walkTop+.188:.269);mark('patterned paving',walkTop+.033);
 // Finishing pass only: preserve every vertex in the registered base.
 // Dark teal mortar backs the open block joints; charcoal is restricted
 // to blind grooves and arrises rather than covering the mint faces.
 if(worn)for(let i=0;i<surfaces.length;i++)if(surfaces[i]===6)surfaces[i]=13;
 const detailStart=p.length;
 const mix=(a,b,k)=>a.map((v,i)=>v*(1-k)+b[i]*k);
 const mortar=mix(green,shadow,.54),soft=mix(green,shadow,.26);
 const fieldZ0=z(3774.5,centerTop+.044),fieldZ1=roofEnd;
 // Roof rim: two narrow connected strips follow the rounded plan contour.
 const inset=(pt,g)=>[pt[0]*(1-g),pt[1]+((back+capZ)*.5-pt[1])*g];
 if(!ledge)for(let k=0;k<cap.length;k++){
  const A=cap[k],B=cap[(k+1)%cap.length];
  const ring=(u,v,col)=>level([inset(A,u),inset(B,u),inset(B,v),inset(A,v)],deck+.0005,deck+.003,col);
  ring(.006,.019,mortar);ring(.019,.028,soft);
 }
 // Recessed beds tie the individual coping stones together in dark slots.
 for(const sign of [-1,1]){
  const X=sign<0?-border+.024:.95, width=border-.974;
  if(!ledge)box(X,deck+.002,width,.005,z(3764.55,deck+.071),z(3806.36,deck+.071),mortar);
  // Back dark bed cannot enter the verified passage volume.
  const side=sign<0?-bodyEdge+.016:half+.016;
  box(side,.091+rise,bodyEdge-half-.032,1.942,back+.006,frontDeck-.004,mortar);
  const xx=sign<0?-border:border-rim;
  const Z0=z(3818.5,.269),Z1=z(full?3880:3876.6,.269);
  if(!rails)box(xx+.012,.019,rim-.024,.215,Z0,Z1,mortar);
  // A dark inner arris follows the approach without crossing the paving.
  if(!rails)box(sign<0?xx+rim-.032:xx+.009,.238,.024,.006,Z0,Z1,mortar);
  const X2=sign<0?-border+.028:border-.077;
  box(X2,deck-.129,.049,.012,back+.529,capZ-.009,soft);
 }
 // Six reliefs share a shallow, registered cartouche. Outline the bed,
 // score the row joints, and line just the inner edge of each medallion.
 const L=panelLeft+.006,R=panelRight-.006,Y=centerTop+(joined?.041:.045);
 for(const X of [L,R-.043])box(X,Y,.043,joined?.008:.004,fieldZ0+.014,fieldZ1-.018,shadow);
 for(const py of [3775,3784,3792,3806.2]){
  const Z=z(py,centerTop+.055);
  box(L,Y,R-L,joined?.008:.004,Z,Z+.032,py===3775||py>3800?shadow:mortar);
 }
 for(const {xyz:[X,mY,Z],name} of anchors){
  if(!name.startsWith('medallion'))continue;
  const native=trace?.rosettes[Number(name.split(' ')[1])-1],scale=native?(native[1]-native[0])/(16*.396):1;
  for(let k=0;k<32;k++){
   const pt=(i,r)=>[X+r*Math.cos(i*Math.PI/16)*scale,mY-(joined?.019:.013),Z+r*Math.sin(i*Math.PI/16)*Math.sqrt(scale)];
   quad(pt(k,.059),pt(k+1,.059),pt(k+1,.095),pt(k,.095),mortar);
  }
 }
 // The front and rear stone arch each get the same dark line along
 // the fall of the curve, continuous with the reveal at its shoulders.
 for(let k=0;k<48;k++){
  const a=k*Math.PI/48,b=(k+1)*Math.PI/48;
  const band=(r,h,R,H,z0,z1,col)=>depth([throat(a,r,h),throat(a,R,H),throat(b,R,H),throat(b,r,h)],z0,z1,col);
  band(1.033,1.056,hood-spring-.039,hood-spring-.016,lipFront+.0005,lipFront+.004,mortar);
  band(.755,.775,clear-spring+.158,clear-spring+.193,front+.002,front+.006,soft);
  if(!rearClosure)band(1.032,1.056,hood-spring-.037,hood-spring-.015,back-.005,back-.001,mortar);
 }
 for(const sign of [-1,1]){
  const X=sign<0?-outer+.013:outer-.041;
  box(X,.135+rise,.027,.85,front+.0085,front+.013,mortar);
  if(!rearClosure)box(X,.135+rise,.027,.85,back-.006,back-.001,mortar);
 }
 // Hairline risers and engraved paving rectangles continue the same
 // language onto the steps, not a big black strip across the entrance.
 for(const {top:yy,z1:Z} of upper){
  box(-half+.018,yy-.048,2*half-.036,.014,Z+.001,Z+.005,mortar);
 }
 for(let i=0;i<pavers;i++){
  const Z=z(i===4?3880.35:3846.8+i*7.8,walkTop),Y=walkTop+.02;
  for(const X of [-.388,.361])box(X,Y,.027,.003,Z+.085,Z+.455,mortar);
  for(const zz of [Z+.085,Z+.427])box(-.388,Y,.776,.003,zz,zz+.027,mortar);
 }
 return {p,c,surfaces,detailStart,worn,stairs:rails?{upper,lower,masonry}:null,rail,platform,interior,rearClosure,siteGrade,sourceTrace:trace,roof:ledge?{outerHeight:ledgeTop,centerHeight:centerTop,sections:roofTiers.map(loop=>loop.length),ledgeAcross:roofTiers[joined?4:2][0][0]-roofTiers[crown?16:joined?5:3][0][0],crown,panel,shell:roofShell,seat:joined?roofSeat:null,wallTop}:null,fit:{angle:F.angle,ppu:F.ppu,origin:F.origin,anchors,deck:2*border,headroom:clear-floor,frontToBack:foot-back,approachEndRow:footRow}};
}
