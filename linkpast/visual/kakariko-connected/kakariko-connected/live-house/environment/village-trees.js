/* ALttP tree kit: Model the sprite's root flare and nested crowns in relief,
   rather than projecting pixel rings onto unchanged sphere meshes.
   See TREE-ART.md for the source crop locations and footprint policy. */
 function villageTreeParts(parts){
  const trees=[];
  for(let i=0;i<parts.length-1;i++){
   const a=parts[i],b=parts[i+1];
   if(a[0]!=='trunk'||b[0]!=='tree canopy'||!a[2].length||!b[2].length)continue;
   const box=k=>[Math.min(...a[1].map(v=>v[k])),Math.max(...a[1].map(v=>v[k]))];
   const [X,Y,Z]=a[6]??[0,1,2].map((k)=>{const [lo,hi]=box(k);return k===1?lo:(lo+hi)*.5;});
   const radius=Math.max(...[...a[1],...b[1]].map(v=>Math.hypot(v[0]-X,v[2]-Z)));
   const height=Math.max(...b[1].map(v=>v[1]))-Y;
   if(radius>0&&height>0)trees.push({a,b,X,Y,Z,radius,height,pink:b[3][0]>b[3][1]});
  }
  return trees;
 }
 function treeMix(a,b,t){return a.map((n,i)=>n+(b[i]-n)*t);}
 function treeMesh(rings,segments,profile){
  const p=[],f=[],colors=[];
  for(let j=0;j<rings.length;j++)for(let i=0;i<segments;i++){
   const v=profile(rings[j],2*Math.PI*i/segments,j); p.push(v.xyz);colors.push(v.color);
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){
   const n=(i+1)%segments,a=j*segments+i,b=a+segments,c=(j+1)*segments+n,d=j*segments+n;
   f.push([a,b,c],[a,c,d]);
  }
  for(let i=1;i<segments-1;i++){
   f.push([0,i,i+1]);
   const a=p.length-segments;f.push([a,a+i+1,a+i]);
  }
  return [p,f,colors];
 }
 function treeModel(pink,seed,compact=false){
  const barkLo=pink?[91,62,52]:[83,59,42],barkHi=pink?[163,118,91]:[156,115,74];
  const offset=seed*.37;
  // Three foreground root toes and two shorter rear braces, carved as part
  // of the trunk's cross section rather than attached balls or boxes.
  const trunkRings=pink?[[0,.17,.20],[.055,.143,.14],[.16,.118,.07],[.29,.108,0],[.43,.087,0],[.59,.056,0]]
   :(compact?[[0,.64,1],[.10,.42,.15],[.225,.67,.11],[.33,.54,.06],[.43,.29,.05],[.58,.18,0]]
   :[[0,.64,1],[.045,.59,.60],[.095,.46,.30],[.14,.42,.15],[.181,.54,.14],[.233,.69,.10],[.284,.66,.11],[.33,.55,.10],[.40,.35,.08],[.46,.25,.03],[.59,.16,0]]);
  const trunk=treeMesh(trunkRings,pink?10:compact?10:22,
   ([y,r,l],a,j)=>{
    const toe=((.5+.5*Math.cos(a*5+offset))**2.2)*
      (.74+.26*Math.sin(a))*(.78+.22*Math.sin(a*2+offset));
    const rib=Math.cos(a*8+.8*Math.sin(a*3)+y*5.5);
    const skew=pink?0:.043*Math.sin(a*3+y*8+offset)+.047*Math.sin(a+offset+y*3.7);
    const R=r+((pink?.27:.33)*toe+.028*rib)*l+skew;
    const lean=(pink?.018:.077)*Math.sin(seed+y*5)*Math.sin(y*Math.PI);
    const height=y+(pink?0:.019*Math.sin(a*2+offset)*Math.sin(y*Math.PI));
    return {xyz:[Math.cos(a)*R+lean,height,Math.sin(a)*R+lean*.40],
     color:treeMix(barkLo,barkHi,.27+.22*toe+.19*Math.max(0,rib)+.23*Math.sin(y*Math.PI))};
   });
  // The green sprite has a broad darker rim, raised whorls, and a tight apex.
  // The pink sprite uses a lower, petaled fan. Raised tiers curve into one continuous crown.
  const shell=pink
   ?[[.45,.13,0],[.49,.58,.04],[.57,.86,.24],[.66,1,.58],[.76,.92,.84],[.83,.78,.62],[.89,.66,.32],[.93,.43,.88],[.97,.27,.63],[1,.042,.76]]
   :[[.39,.15,0],[.43,.58,.08],[.51,.90,.27],[.61,1,.45],[.72,.90,.53],[.79,.78,.21],[.85,.64,.57],[.91,.47,.72],[.948,.34,.29],[.984,.185,.83],[1,.032,.71]];
  const low=pink?[133,69,92]:[38,71,42], high=pink?[222,154,175]:[79,119,63];
  const crown=treeMesh(compact&&!pink?shell.filter((_,i)=>i!==7&&i!==9):shell,pink?16:compact?11:14,([y,r,c],a,j)=>{
   const wave=Math.cos(a*(pink?6:4)+offset+y*2.7);
   const irregular=Math.sin(a*3+.57*offset+y*3.0);
   const shape=pink?1+.075*wave+.039*irregular:1+.036*wave+.044*irregular;
   const R=r*shape, amplitude=pink?.027:.024,
     dy=amplitude*r*(wave*.6+irregular*.4)*Math.sin(r*Math.PI*.54);
   return {xyz:[Math.cos(a)*R,y+dy+(pink?0:.072*(1-y)**1.7),Math.sin(a)*R*(pink?.94:.97)],
     color:treeMix(low,high,Math.min(1,Math.max(0,c+.115*r*wave+.104*r*irregular)))};
  });
  crown[3]=crown[0].map(()=>8);
  {
   const limbs=Array.from({length:pink||!compact?4:3},(_,i)=>{
    const direction=i*Math.PI*.53+seed*.26;
    const [dx,dz]=[Math.cos(direction),Math.sin(direction)];
    const outward=i%2?.91:1.05;
    const joints=pink?[[.24,.064,.03],[.34,.061,.125],[.43,.045,.305],[.53,.031,.48],[.66,.017,.68]]:
    compact?[[.32,.12,.16],[.465,.085,.36],[.62,.026,.56]]:
    [[.32,.133,.15],[.40,.122,.28],[.46,.094,.43],[.54,.065,.56],[.66,.024,.69]];
    return treeMesh(joints,pink||!compact?7:5,
     ([y,r,o],a)=>{
      const R=o*outward, u=Math.cos(a)*r, v=Math.sin(a)*r;
      return {xyz:[dx*R-dz*u+dx*v*.45,y-v*.72,dz*R+dx*u+dz*v*.45],
       color:treeMix(barkLo,barkHi,.37+.29*Math.cos(a+direction))};
     });
   });
   for(const [p,f,c] of limbs){
    const start=crown[0].length;
    crown[0].push(...p);crown[1].push(...f.map(face=>face.map(i=>i+start)));crown[2].push(...c);
    crown[3].push(...p.map(()=>5));
   }
  }
  // Confine the rendered geometry to the audited XZ circle.
  const span=Math.max(...crown[0].map(p=>Math.hypot(p[0],p[2])));
  for(const part of [trunk,crown])for(const v of part[0]){v[0]/=span;v[2]/=span;}
  return [trunk,crown];
 }
 function updateVillageTrees(parts,fit={},height=null){
  const trees=villageTreeParts(parts);
  const ids=new Map(parts.map((p,i)=>[p,i]));
  let fitted=0;
  for(const a of trees){
   const raw=fit[ids.get(a.a)];
   a.native=null;
   if(!raw||a.pink)continue;
   const [X,Z,cells]=raw,Y=height?height(X,Z):a.Y;
   if(Y===null||Math.abs(Y-a.Y)>.42)continue;
   a.X=X;a.Z=Z;a.Y=Y;a.native=cells;fitted++;
  }
  // A canopy may join its neighbor in the original sprite, but wood and collision remain separate.
  const room= a=>Math.min(...trees.filter(b=>a!==b).map(b=>Math.hypot(a.X-b.X,a.Z-b.Z)));

  let maxGrowth=0, minGrowth=Infinity;
  for(const a of trees){
   const h=a.height*(a.pink?1.52:1),seed=Math.sin(a.X*127.1+a.Z*311.7)*2.8;
   let wider=a.pink?1.29:1;
   if(a.pink)for(const b of trees){
    if(a===b)continue;
    // Split only available clearance; let green trees keep their authored footprint.
    const room=Math.max(0,Math.hypot(a.X-b.X,a.Z-b.Z)-a.radius-b.radius-.105);
    wider=Math.min(wider,1+room*(b.pink?.5:1)/a.radius);
   }
   const canMove=Object.keys(fit).length>0;
   const r=Math.min(a.radius*wider,canMove&&!a.pink?Math.max(.62,(room(a)-.08)*.59):Infinity);
   if(canMove&&!a.pink&&!a.native){
    const v=a.a[1];
    a.a[9]=[[0,1,2].map(i=>Math.min(...v.map(p=>p[i]))),[0,1,2].map(i=>Math.max(...v.map(p=>p[i])))];
   }
   if(a.native)a.a[8]=a.native;
   if(a.pink){maxGrowth=Math.max(maxGrowth,wider);minGrowth=Math.min(minGrowth,wider);}
   const model=treeModel(a.pink,seed);
   for(const [part,[points,faces,colors,materials]] of [[a.a,model[0]],[a.b,model[1]]]){
    part[1]=points.map(([x,y,z])=>[a.X+x*r,a.Y+y*h,a.Z+z*r]);
    part[2]=faces;
    part[4]=colors;
    part[5]=materials;
    part[6]=[a.X,a.Y,a.Z];
   }
  }
  return {fitted,green:trees.filter(t=>!t.pink).length,pink:trees.filter(t=>t.pink).length,minGrowth,maxGrowth};
 }
 function villageTreeAsset(family='oak',variant=0){
  const model=treeModel(family==='cherry',variant===0?.46:(variant-.5)*.71,true),mesh=[];
  const width=.50;
  for(const [[points,faces,colors],mat] of [[model[0],5],[model[1],8]]){
   const p=points.map(([x,y,z])=>[x*width,y,z*width]),normals=p.map(()=>[0,0,0]);
   for(const f of faces){
    const [a,b,c]=f.map(i=>p[i]),u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);
    const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    for(const j of f)n.forEach((v,i)=>normals[j][i]+=v);
   }
   const unit=normals.map(n=>{const l=Math.hypot(...n)||1;return n.map(x=>x/l);});
   for(const f of faces)for(const i of f)mesh.push([p[i],colors[i].map(x=>x/255),mat,unit[i]]);
  }
  return {mesh,radiusPerHeight:width};
 }
 // Stable, world-space shape noise. Do not jitter the reference XZ anchors.
 // Sprite discovery anchors stay fixed for ownership and collision. The
 // visual stem has a distinct, lower ground contact in the oak stamp.
 function treeStemAllowance(t,neighbors){
  let spare=Infinity;
  for(const q of neighbors){
   if(q===t)continue;
   const d=Math.hypot(q.x-t.x,q.z-t.z);
   if(d<5)spare=Math.min(spare,(d-q.radius-t.radius-.055)*.5);
  }
  return Math.max(0,spare);
 }
 function nativeTreeStem(t,blocked,ground,limit=Infinity){
  const x=t.x,z=t.z,old=ground(x,z);
  const near=(Z)=>[0,-.14,.14].every(dx=>blocked(x+dx,Z));
  // Small stamp: row 25.5 is the central trunk/root shoulder, above
  // the projecting toe at rows 29-31 and within the native solid mask.
  if(t.family!=='oak'){
   const q=z-2.5/16;
   return limit>=2.5/16&&near(q)&&ground(x,q)!=null?{x,z:q}:{x,z};
  }
  // Full oak: row 61 is the approved Castle stem registration. Some
  // field variants contain a clipped root on an open path, so stop at
  // the last supported row rather than shifting a generic 17px.
  for(let step=17;step>0;step--){
   if(step/16>limit)continue;
   const q=z+step/16,h=ground(x,q);
   if(h!=null&&(old==null||Math.abs(h-old)<=.24)&&near(q)&&near(q-.10))return {x,z:q};
  }
  return {x,z};
 }
 function forestDimensions(config){
  const noise=(x,z,k)=>{const n=Math.sin(x*12.9898+z*78.233+k*51.71)*43758.5453123;return n-Math.floor(n);};
  const items=config.trees.map(([id,x,z,family,votes])=>{
   const broad=noise(Math.floor(x/5),Math.floor(z/5),1),local=noise(x,z,2);
   const height=family==='oak'?2.76+.37*broad+.29*local:family==='cherry'?1.99+.40*local:1.48+.27*local;
   const radius=family==='oak'?1.42+.29*noise(x,z,3):family==='cherry'?.63+.16*noise(x,z,3):.60+.12*noise(x,z,3);
   const wind=noise(x,z,4)-.50;
   return {id,x,z,family,votes,height,radius,variant:Math.floor(noise(x,z,5)*16),
    angle:wind*.58,twist:wind*.24,tint:.93+.13*noise(x,z,6),crowns:[]};
  });
  for(const a of items){
   // Keep root anchors fixed. Give low crowns space beside neighbors, even
   // when the two sprites overlap on a different side of a chunk boundary.
   let limit=Infinity;
   for(const b of items)if(a!==b){
    const d=Math.hypot(a.x-b.x,a.z-b.z);
    if(d<4)limit=Math.min(limit,(d-.07)*.50);
   }
   a.radius=Math.max(.24,Math.min(a.radius,limit));
   a.rootRadius=limit;
  }
  for(const [i,j] of config.canopyLinks??[]){
   const a=items[i],b=items[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
   for(const [p,X,Z] of [[a,dx/d,dz/d],[b,-dx/d,-dz/d]])
    p.crowns.push([X,Z,Math.max(0,Math.min(.57,d*.590/p.radius-1))]);
  }
  return items;
 }
 function canopyFit(t,X,Z,y){
  if(!t.crowns.length)return 1;
  const r=Math.hypot(X,Z);
  if(r<1e-4)return 1;
  // Ease outward only around a confirmed adjoining crown and only around
  // its broad foliage shoulder. Roots and woody branches do not expand.
  const band=Math.max(0,1-Math.max(0,Math.abs(y-.64)-.08)/.215);
  let extra=0;
  for(const [u,v,gain] of t.crowns){
   const d=Math.max(0,(X*u+Z*v)/r);
   extra=Math.max(extra,gain*d**3*band);
  }
  return 1+extra;
 }
 function transformForestPoint(t,[x,y,z],width=t.radius,leaf=false){
  const a=t.angle+t.twist*y,c=Math.cos(a),s=Math.sin(a);
  const X=c*x-s*z,Z=s*x+c*z,scale=leaf?canopyFit(t,X,Z,y):1;
  return [t.x+width*X*scale,t.y+y*t.height,t.z+width*Z*scale];
 }
 function fitAtlasForest(parts,config,height,dimensions=forestDimensions(config)){
  for(let i=0;i<parts.length-1;i++){
   const a=parts[i],b=parts[i+1];
   if(a[0]!=='trunk'||b[0]!=='tree canopy')continue;
   // Keep IDs used by unrelated scene elements, but retire the eyeballed trees.
   a[1]=[];a[2]=[];b[1]=[];b[2]=[];
  }
  const coreIds=new Set([24,25,32,33]);
  const ground=(x,z)=>height(Math.max(-31.79,Math.min(31.79,x)),Math.max(-31.79,Math.min(31.79,z)));
  const missing=[];
  const blockedRoots=new Set(config.coreCells.map(v=>v.join(',')));
  const rootSolid=(x,z)=>blockedRoots.has([Math.floor(x*2)/2,Math.floor(z*2)/2].join(','));
  const bank=new Map();
  for(const r of dimensions){
   if(!coreIds.has(r.id))continue;
   const stem=nativeTreeStem(r,rootSolid,ground,treeStemAllowance(r,dimensions));
   let y=ground(stem.x,stem.z);
   if(y===null){
    for(const [dx,dz] of [[-.5,0],[.5,0],[0,-.5],[0,.5],[-1,0],[1,0],[0,1],[0,-1]])if(y===null)y=ground(stem.x+dx,stem.z+dz);
    if(y===null){missing.push([r.x,r.z]);y=0;}
   }
   const t={...r,...stem,y,rootSolid},key=t.family+':'+t.variant;
   if((t.family==='oak'||t.family==='cherry')&&typeof APPROVED_OAK_PROFILE!=='undefined'){
    for(const [i,m] of approvedOakFit(APPROVED_OAK_PROFILE,t,ground).entries())
     parts.push([i===0?'trunk':'tree canopy',m.p,m.f,i===0?[112,84,53]:t.family==='cherry'?[188,111,143]:[57,95,58],
      m.c.map(rgb=>rgb.map(c=>c*255)),m.p.map(()=>m.mat),[r.x,t.y,r.z],'native-forest-render']);
    continue;
   }
   if(!bank.has(key))bank.set(key,treeModel(t.family==='cherry',(t.variant-.5)*.71));
   const model=bank.get(key);
   for(let i=0;i<2;i++){
    const [p,f,c,m]=model[i];
    const v=p.map((q,i)=>transformForestPoint(t,q,t.radius,m?.[i]===8));
    const colors=c.map(rgb=>rgb.map(a=>Math.min(255,a*t.tint)));
    parts.push([i===0?'trunk':'tree canopy',v,f, i===0?[112,84,53]:t.family==='cherry'?[180,112,144]:[57,95,58],colors,m,[r.x,t.y,r.z],'native-forest-render']);
   }
  }
  // Preserve exact source cells. Rows share one box only when the 3D floor
  // height is nearly equal, so slopes don't pick up a floating blocker.
  const cells=[...config.coreCells].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  const spans=[];let prev=null;
  for(const [x,z] of cells){
   const y=ground(x+.25,z+.25);
   if(y===null)continue;
   if(prev&&prev[1][0]===x&&prev[0][2]===z&&Math.abs(prev[0][1]+.14-y)<.06){prev[1][0]+=.5;continue;}
   prev=[[x,y-.14,z],[x+.5,y+1.36,z+.5]];spans.push(prev);
  }
  parts.push(['native forest floor',[],[],[0,0,0],null,null,null,'native-forest-collision',spans]);
  return {total:dimensions.length,core:dimensions.filter(t=>coreIds.has(t.id)).length,types:config.types,missing,spans:spans.length};
 }
 let treeAssets,treeLayouts;
 function sharedTreeLayout(){
  if(treeLayouts)return treeLayouts;
  treeAssets=new Map();
  treeLayouts=new Map();
  for(const s of areaScenes){
   treeLayouts.set(s.id,atlasForestDimensions.filter(t=>t.id===s.id).map(t=>{
    const rootSolid=(x,z)=>[1,2,3,0x27].includes(tile(areaAt(x,z)??s,x,z));
    const ground=(x,z)=>areaHeight(areaAt(x,z)??s,x,z);
    const stem=nativeTreeStem(t,rootSolid,ground,treeStemAllowance(t,atlasForestDimensions));
    const a={...t,y:areaHeight(s,t.x,t.z),stem:{...stem,y:ground(stem.x,stem.z)},rootSolid},key=t.family+':'+t.variant;
    if((!['oak','cherry'].includes(t.family)||typeof APPROVED_OAK_PROFILE==='undefined')&&!treeAssets.has(key))
     treeAssets.set(key,villageTreeAsset(t.family,t.variant));
    return a;
   }));
  }
  return treeLayouts;
 }
 function drawSharedTrees(s,v){
  for(const source of sharedTreeLayout().get(s.id)??[]){
   const t={...source,...source.stem};
   if((t.family==='oak'||t.family==='cherry')&&typeof APPROVED_OAK_PROFILE!=='undefined'){
    appendApprovedOak(APPROVED_OAK_PROFILE,t,(x,z)=>areaHeight(s,x,z),v);continue;
   }
   const asset=treeAssets.get(t.family+':'+t.variant),h=t.height,w=t.radius/asset.radiusPerHeight;
   for(const [p,col,mat,[nx,ny,nz]] of asset.mesh){
    const a=t.angle+t.twist*p[1],c=Math.cos(a),s=Math.sin(a);
    const n=[(c*nx-s*nz)/w,ny/h,(s*nx+c*nz)/w],l=Math.hypot(...n)||1;
    v.push(...transformForestPoint(t,p,w,mat===8),...col.map(x=>Math.min(1,x*t.tint)),mat,...n.map(k=>k/l));
   }
  }
 }
