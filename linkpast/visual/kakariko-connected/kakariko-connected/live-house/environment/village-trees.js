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
   :[[0,.33,1],[.04,.33,.78],[.12,.31,.45],[.23,.245,.21],[.39,.24,.14],[.61,.15,0]];
  const trunk=treeMesh(trunkRings,pink?10:compact?11:15,
   ([y,r,l],a,j)=>{
    const toe=((.5+.5*Math.cos(a*5+offset))**2.2)*
      (.74+.26*Math.sin(a))*(.78+.22*Math.sin(a*2+offset));
    const rib=Math.cos(a*8+.8*Math.sin(a*3)+y*5.5);
    const R=r+(.27*toe+.028*rib)*l, lean=.018*Math.sin(seed+y*5)*Math.sin(y*Math.PI);
    return {xyz:[Math.cos(a)*R+lean,y,Math.sin(a)*R+lean*.25],
     color:treeMix(barkLo,barkHi,.27+.22*toe+.19*Math.max(0,rib)+.23*Math.sin(y*Math.PI))};
   });
  // The green sprite has a broad darker rim, raised whorls, and a tight apex.
  // The pink sprite uses a lower, petaled fan. Raised tiers curve into one continuous crown.
  const shell=pink
   ?[[.45,.13,0],[.49,.58,.04],[.57,.86,.24],[.66,1,.58],[.76,.92,.84],[.83,.78,.62],[.89,.66,.32],[.93,.43,.88],[.97,.27,.63],[1,.042,.76]]
   :[[.39,.15,0],[.43,.58,.08],[.51,.90,.27],[.61,1,.45],[.72,.90,.53],[.79,.78,.21],[.85,.64,.57],[.91,.47,.72],[.948,.34,.29],[.984,.185,.83],[1,.032,.71]];
  const low=pink?[133,69,92]:[38,71,42], high=pink?[222,154,175]:[79,119,63];
  const crown=treeMesh(shell,pink?16:compact?11:14,([y,r,c],a,j)=>{
   const wave=Math.cos(a*(pink?6:4)+offset+y*2.7);
   const irregular=Math.sin(a*3+.57*offset+y*3.0);
   const shape=pink?1+.075*wave+.039*irregular:1+.036*wave+.044*irregular;
   const R=r*shape, amplitude=pink?.027:.024,
     dy=amplitude*r*(wave*.6+irregular*.4)*Math.sin(r*Math.PI*.54);
   return {xyz:[Math.cos(a)*R,y+dy,Math.sin(a)*R*(pink?.94:.97)],
     color:treeMix(low,high,Math.min(1,Math.max(0,c+.115*r*wave+.104*r*irregular)))};
  });
  crown[3]=crown[0].map(()=>8);
  if(pink){
   const limbs=Array.from({length:4},(_,i)=>{
    const direction=i*Math.PI*.53+seed*.26;
    const [dx,dz]=[Math.cos(direction),Math.sin(direction)];
    const outward=i%2?.91:1.05;
    return treeMesh([[.24,.064,.03],[.34,.061,.125],[.43,.045,.305],[.53,.031,.48],[.66,.017,.68]],7,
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
 function updateVillageTrees(parts){
  const trees=villageTreeParts(parts);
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
   const r=a.radius*wider;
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
  return {green:trees.filter(t=>!t.pink).length,pink:trees.filter(t=>t.pink).length,minGrowth,maxGrowth};
 }
 function villageTreeAsset(){
  const model=treeModel(false,.46,true),mesh=[];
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
 let treeAssets,treeLayouts;
 function sharedTreeLayout(){
  if(treeLayouts)return treeLayouts;
  const village=liveVillageTrees;
  treeAssets=villageTreeAsset();
  const trees=areaScenes.flatMap(s=>(OUTDOOR_FORMS.forests[s.id]??[]).flatMap(([i,j])=>{
   const x=s.ox+i,z=s.oz+j-.35;
   if(!hard(tile(s,x,z),false))return [];
   return [{id:s.id,x,z,height:2.80+.61*Math.abs(Math.sin(i*11+j*5)),y:areaHeight(s,x,z)}];
  }));
  for(const a of trees){
   // Reserve space around every trunk, including trees on the other side of a map join.
   let space=Infinity;
   for(const b of trees)if(a!==b)space=Math.min(space,(Math.hypot(a.x-b.x,a.z-b.z)-.10)*.5);
   for(const b of village)space=Math.min(space,Math.hypot(a.x-b.X,a.z-b.Z)-b.radius-.10);
   a.radius=Math.min(a.height*treeAssets.radiusPerHeight,Math.max(0,space));
  }
  treeLayouts=new Map();
  for(const t of trees){
   if(t.radius<.28)continue;
   if(!treeLayouts.has(t.id))treeLayouts.set(t.id,[]);
   treeLayouts.get(t.id).push(t);
  }
  return treeLayouts;
 }
 function drawSharedTrees(s,v){
  for(const t of sharedTreeLayout().get(s.id)??[]){
   const h=t.height,w=t.radius/treeAssets.radiusPerHeight;
   for(const [[x,y,z],col,mat,[nx,ny,nz]] of treeAssets.mesh){
    const n=[nx/w,ny/h,nz/w],l=Math.hypot(...n)||1;
    v.push(t.x+x*w,t.y+y*h,t.z+z*w,...col,mat,...n.map(k=>k/l));
   }
  }
 }
