/* Area 34 authored prop overlay. Native half-unit stamps supply placement;
   visual ground contact and physical collision are built from the same records.
   0x27 includes native tree cells. Only surveyed woodwork is remapped below. */
const SMITHY_RAIL_RUNS=[
 [[9.25,8.25],[9.75,8.75],[10.25,9.25],[10.75,9.75],[11.25,10.25],[11.75,10.75],[12.25,11.25],[12.75,11.25]],
 [[10.25,8.25],[10.75,8.25]],
 [[15.25,11.25],[18.25,11.25],.5],
 [[4.25,12.25],[4.75,12.25],.5],
 [[4.25,16.25],[9.75,16.25],.5],
 [[9.75,15.25],[11.75,15.25],.5],
 [[7.25,21.25],[12.25,21.25],.5],
 [[12.25,21.25],[12.25,25.40],1],
 [[16.75,21.25],[18.75,21.25],.5],
 [[16.75,21.25],[16.75,25.45],1],
 [[.25,22.25],[3.25,22.25],1]
];
const SMITHY_WOOD_ONLY=[
 [9,8,11,9],[9.5,9,10.5,9.5],[10,9.5,11,10],[10.5,10,11.5,10.5],[11,10.5,12,11],
 [11.5,11,13,11.5],[12,11.5,13,12],[15,11,18.5,12],[4,12,5,13],
 [4,16,10,17],[9.5,15,12,16],[7,21,12.5,22],[12,22,12.5,26],
 [16.5,21,19,22],[16.5,22,17,26],[0,22,3.5,23],[18,10,19,11]
];
const smithyPropCache=new WeakMap();
function smithyPropLayout(grid){
 const old=smithyPropCache.get(grid);if(old)return old;
 const {shift,postCenter,bushZone}=SMITHY_MODULE.upperProjection;
 const layout={solid:[],fences:[],posts:[],bushes:[],boulders:[],furniture:[]}, postKeys=new Set();
 const addDisc=(x,z,r,h)=>layout.solid.push({a:[x,z],b:[x,z],r,h});
 const range=(a,b,spacing)=>{
  const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/spacing));
  return Array.from({length:n+1},(_,i)=>a.map((c,j)=>c+(b[j]-c)*i/n));
 };
 for(const [group,run] of SMITHY_RAIL_RUNS.entries()){
  let pts=typeof run[2]==='number'?range(...run):run;
  // Only the upper fence belongs to the cliff's top projection.
  // Its southern ends are seated just inside the actual vertical edge.
  if(group===0)pts=pts.map(([x])=>{
   const [toe,slope]=smithyProfileAt(x,SMITHY_MODULE.cliff.toeLine);
   return [x,toe-.22*Math.hypot(1,slope)];
  });
  if(group===1)pts=pts.map(([x,z])=>[x,z+shift]);
  if(group===2)pts=pts.map((_,i)=>[15.64+(18.25-15.64)*i/(pts.length-1),postCenter]);
  for(let i=0;i<pts.length;i++){
   const [x,z]=pts[i],key=x.toFixed(3)+','+z.toFixed(3);
   if(!postKeys.has(key)){postKeys.add(key);layout.posts.push([x,z]);addDisc(x,z,.127,.845);}
   if(i){const rail={a:pts[i-1],b:pts[i],r:.056,h:.536};layout.fences.push(rail);layout.solid.push(rail);}
  }
 }
 for(let j=0;j<64;j+=2)for(let i=0;i<64;i+=2){
  const q=grid[j*64+i];
  if((q!==0x50&&q!==0x57)||[1,64,65].some(di=>grid[j*64+i+di]!==q))continue;
  const x=i*.5+.5,z=j*.5+.5,key=i+64*j;
  if(q===0x50){
   const r=.347+.034*Math.abs(Math.sin(key*.067));
   const [l,t,R,b]=bushZone, relaid=x>=l&&x<R&&z>=t&&z<b;
   const placedZ=z+(relaid?shift:0);
   layout.bushes.push({x,z:placedZ,r,key,source:[x,z]});addDisc(x,placedZ,r,.47);
  }else{
   const r=.405+.045*Math.abs(Math.sin(key*.58));
   layout.boulders.push({x,z,r,key});addDisc(x,z,r*.92,.56);
  }
 }
 // The square bench east of the shop and the two blue troughs are visible
 // on the source map. Their collision follows the actual box, not extra cells.
 for(const it of [{box:[16.05,9.23+shift,17.97,9.91+shift],kind:'bench'},
  {box:[14.09,20.12,15.94,21.09],kind:'trough'},{box:[14.09,24.12,15.94,25.09],kind:'trough'}]){
  layout.furniture.push(it);layout.solid.push({rect:it.box,h:.60});
 }
 layout.nearStump=[18.5,10.52+shift];addDisc(...layout.nearStump,.26,.49);
 const [L,T,R]=SMITHY_MODULE.shop.bbox;
 // Same outside wall planes as annexArchitecture, not the overhanging roof.
 layout.shop={rect:[L+.22,T+.28,R-.22,SMITHY_MODULE.shop.front],h:1.9};
 layout.solid.push(layout.shop);
 // Local 2-unit buckets protect the tight movement/camera loop from scanning
 // every tree, bush, rock and fence on every collision sample.
 layout.index=new Map();
 for(const q of layout.solid){
  const Q=q.rect??[Math.min(q.a[0],q.b[0])-q.r,Math.min(q.a[1],q.b[1])-q.r,Math.max(q.a[0],q.b[0])+q.r,Math.max(q.a[1],q.b[1])+q.r];
  for(let i=Math.floor((Q[0]-.35)/2);i<=Math.floor((Q[2]+.35)/2);i++)
   for(let j=Math.floor((Q[1]-.35)/2);j<=Math.floor((Q[3]+.35)/2);j++){
    const k=i+','+j;if(!layout.index.has(k))layout.index.set(k,[]);
    layout.index.get(k).push(q);
   }
 }
 smithyPropCache.set(grid,layout);return layout;
}
function smithyPropMasksTile(s,x,z,k){
 if(s.type!=='area'||s.id!==34)return false;
 const X=x-s.ox,Z=z-s.oz;
 if(k===0x50||k===0x57){
  // Only override a stamp that was actually emitted by smithyPropLayout.
  const i=Math.floor(X)*2,j=Math.floor(Z)*2;
  return i>=0&&j>=0&&i<64&&j<64&&[0,1,64,65].every(d=>s.grid[j*64+i+d]===k);
 }
 if(k===1||k===2){
  return [SMITHY_MODULE.upperProjection.houseMask,SMITHY_MODULE.upperProjection.benchMask].some(([l,t,r,b])=>X>=l&&X<r&&Z>=t&&Z<b);
 }
 if(k!==0x27)return false;
 return SMITHY_WOOD_ONLY.some(([l,t,r,b])=>X>=l&&X<r&&Z>=t&&Z<b);
}
function smithyPropHit(s,x,z,r=0,y=undefined){
 if(s.type!=='area'||s.id!==34)return false;
 const X=x-s.ox,Z=z-s.oz,layout=smithyPropLayout(s.grid);
 for(const q of layout.index.get(Math.floor(X/2)+','+Math.floor(Z/2))??[]){
  if(q.rect){
   const [l,t,r0,b]=q.rect,u=Math.max(l-X,0,X-r0),v=Math.max(t-Z,0,Z-b);
   if(Math.hypot(u,v)>r)continue;
   if(y===undefined)return true;
   const ground=areaHeight(s,s.ox+(l+r0)*.5,s.oz+(t+b)*.5);
   if(y>=ground-.045&&y<=ground+q.h)return true;
  }else{
   const [u,v]=q.a,[a,b]=q.b,ex=a-u,ez=b-v,t=Math.max(0,Math.min(1,((X-u)*ex+(Z-v)*ez)/(ex*ex+ez*ez||1)));
   const ox=u+t*ex,oz=v+t*ez;if(Math.hypot(X-ox,Z-oz)>r+q.r)continue;
   if(y===undefined)return true;
   const ground=areaHeight(s,s.ox+ox,s.oz+oz);
   if(y>=ground-.045&&y<=ground+q.h)return true;
  }
 }
 return false;
}
let smithyBushKit=null;
function smithyProps(s,v,put,box){
 if(s.type!=='area'||s.id!==34)return;
 const L=smithyPropLayout(s.grid),height=(x,z)=>areaHeight(s,s.ox+x,s.oz+z);
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
 const timber=rgb('#866847'),warm=rgb('#ad8a5f'),shadow=rgb('#6d5339'),steel=rgb('#948978');
 const N=(a,b,c)=>{const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],d=Math.hypot(...n)||1;return n.map(a=>a/d);};
 function rad(x,z,y,rings,segments,col,mat,key){
  const point=([Y,R],i)=>{
   const a=i*Math.PI*2/segments,skew=1+.082*Math.sin(i%segments*17.13+key);
   return [s.ox+x+Math.cos(a)*R*skew,y+Y,s.oz+z+Math.sin(a)*R*skew];
  };
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){
   const a=point(rings[j],i),b=point(rings[j+1],i),c=point(rings[j+1],i+1),d=point(rings[j],i+1);
   const tint=col.map(n=>n*(.83+.21*(i+1)/segments+.17*j/rings.length));
   put([a,b,c,d],N(a,b,d),tint,mat);
  }
  const last=rings.at(-1);
  for(let i=1;i<segments-1;i++){const a=point(last,0),b=point(last,i+1),c=point(last,i);for(const p of [a,b,c])v.push(...p,...col,mat,0,1,0);}
 }
 // Invert the shared village kit's pixel-anchor transform. The surveyed
 // world positions remain authoritative for both the wood and its collider.
 const pixel=([x,z])=>[16*x-4,16*z-13];
 const timberKit=environmentKit(s,{
  posts:L.posts.map(pixel),rails:L.fences.map(q=>[pixel(q.a),pixel(q.b)])
 },v,put,box);
 timberKit.fence();
 if(!smithyBushKit&&typeof villageBushKit==='function'&&data.parts.some(p=>p[7]==='us-rom-bush'&&p[2].length))smithyBushKit=villageBushKit(data.parts);
 const shrub=environmentKit(s,null,v,put,box);
 for(const {x,z,r,key} of L.bushes){
  const y=height(x,z),place=s.ox+x,depth=s.oz+z,start=v.length;
  if(smithyBushKit)smithyBushKit.place(key,place,y,depth,v);
  else shrub.lowShrub(place,depth);
  let span=0;
  for(let i=start;i<v.length;i+=10)span=Math.max(span,Math.hypot(v[i]-place,v[i+2]-depth));
  const f=r/(span||r);
  for(let i=start;i<v.length;i+=10){
   v[i]=place+(v[i]-place)*f;v[i+2]=depth+(v[i+2]-depth)*f;
   const nx=v[i+7]/f,ny=v[i+8],nz=v[i+9]/f,len=Math.hypot(nx,ny,nz)||1;
   v[i+7]=nx/len;v[i+8]=ny/len;v[i+9]=nz/len;
  }
 }
 const exact=typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE?romPropRecords(ROM_PROP,34).filter(r=>r[0]==='pile'&&romPropForArea(ROM_PROP,s,r)):[];
 for(const rec of exact){
  const [x,z]=romPropPosition(rec);
  romPropDraw(ROM_PROP.models.pile,x,height(x-s.ox,z-s.oz),z,v);
 }
 for(const {x,z,r,key} of L.boulders){
  const place=s.ox+x,depth=s.oz+z;
  if(exact.some(rec=>{const [u,w]=romPropPosition(rec);return Math.abs(place-u)<1&&Math.abs(depth-w)<1;}))continue;
  rad(x,z,height(x,z)-.025,[[0,r*.66],[.14,r],[.34,r*.86],[.49,r*.51],[.54,r*.26]],8,rgb('#929c8a'),11,key);
 }
 for(const {box:[L0,T,R,B],kind} of L.furniture){
  const x=s.ox+L0,z=s.oz+T,w=R-L0,d=B-T,y=height((L0+R)/2,(T+B)/2);
  for(const dx of [.1,w-.22])for(const dz of [.08,d-.21])box(x+dx,z+dz,.13,.13,.34,shadow,y);
  if(kind==='bench')box(x,z,w,d,.18,warm,y+.34);
  else{
   const t=.12,h=.46;
   box(x,z,w,d,.12,timber,y+.235);
   box(x,z,w,t,.24,warm,y+.34);box(x,z+d-t,w,t,.24,warm,y+.34);
   box(x,z+t,t,d-2*t,.24,timber,y+.34);box(x+w-t,z+t,t,d-2*t,.24,timber,y+.34);
   const p=[[x+t,y+h,z+t],[x+t,y+h,z+d-t],[x+w-t,y+h,z+d-t],[x+w-t,y+h,z+t]];
   put(p,[0,1,0],rgb('#394b63'),6);
   for(const a of [.12,w-.20])box(x+a,z-.013,.073,d+.026,.078,steel,y+.37);
  }
 }
 const [x,z]=L.nearStump,y=height(x,z);
 rad(x,z,y-.02,[[0,.255],[.09,.245],[.17,.195],[.42,.176]],9,warm,5,78);
}
