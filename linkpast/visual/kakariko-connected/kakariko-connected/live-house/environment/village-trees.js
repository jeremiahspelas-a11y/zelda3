/* The same trunk, canopy and materials already rendered in the village.
   Build the shared mesh once; the ROM supplies placement, not replacement art. */
 function villageTreeParts(parts){
  const trees=[];
  for(let i=0;i<parts.length-1;i++){
   const a=parts[i],b=parts[i+1];
   if(a[0]!=='trunk'||b[0]!=='tree canopy'||!a[2].length||!b[2].length)continue;
   const box=k=>[Math.min(...a[1].map(v=>v[k])),Math.max(...a[1].map(v=>v[k]))];
   const [X,Y,Z]=[0,1,2].map((k)=>{const [lo,hi]=box(k);return k===1?lo:(lo+hi)*.5;});
   const radius=Math.max(...[...a[1],...b[1]].map(v=>Math.hypot(v[0]-X,v[2]-Z)));
   const height=Math.max(...b[1].map(v=>v[1]))-Y;
   if(radius>0&&height>0)trees.push({a,b,X,Y,Z,radius,height});
  }
  return trees;
 }
 function villageTreeAsset(trees){
  const [t]=trees.filter(t=>t.b[3][1]>t.b[3][0]);
  if(!t)throw Error('Missing the original green village tree');
  const mesh=[];
  for(const [part,mat] of [[t.a,5],[t.b,8]]){
   const [,verts,faces,col]=part,points=verts.map(([x,y,z])=>[x-t.X,y-t.Y,z-t.Z].map(a=>a/t.height));
   const normals=points.map(()=>[0,0,0]);
   for(const f of faces){
    const [a,b,c]=f.map(i=>points[i]),u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);
    const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    for(const j of f)n.forEach((n,i)=>normals[j][i]+=n);
   }
   const unit=normals.map(n=>{const l=Math.hypot(...n)||1;return n.map(x=>x/l);});
   for(const f of faces)for(const i of f)mesh.push([points[i],col.map(x=>x/255),mat,unit[i]]);
  }
  return {mesh,radiusPerHeight:t.radius/t.height};
 }
 let treeAssets,treeLayouts;
 function sharedTreeLayout(){
  if(treeLayouts)return treeLayouts;
  const village=villageTreeParts(data.parts);
  treeAssets=villageTreeAsset(village);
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
   // An original hand-placed tree takes priority at a seam if the native anchor
   // would be directly underneath its crown. Keep its ROM collision unchanged.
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
