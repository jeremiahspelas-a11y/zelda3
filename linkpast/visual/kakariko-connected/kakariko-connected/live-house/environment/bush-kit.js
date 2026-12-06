/* Instance actual Kakariko bush meshes. Source geometry, wind/shader tag and colour stay unchanged. */
function villageBushKit(parts){
 const models=parts.filter(p=>p[7]==='us-rom-bush'&&p[2].length).slice(0,13).map(
  ([name,vertices,faces,rgb,,,base])=>{
   const normals=vertices.map(()=>[0,0,0]);
   for(const [a,b,c] of faces){
    const u=vertices[b].map((p,k)=>p-vertices[a][k]),v=vertices[c].map((p,k)=>p-vertices[a][k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    for(const j of [a,b,c])for(let k=0;k<3;k++)normals[j][k]+=n[k];
   }
   return {name,faces,offsets:vertices.map(p=>p.map((v,k)=>v-base[k])),
    color:rgb.map(c=>c/255),normals:normals.map(n=>{const l=Math.hypot(...n)||1;return n.map(v=>v/l);})};
  });
 if(!models.length)throw new Error('No aligned Kakariko village bushes found');
 return {
  place(index,x,y,z,out){
   if(typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE){
    romPropDraw(ROM_PROP.models.bush,x,y,z,out);return;
   }
   const {faces,offsets,color,normals}=models[index%models.length];
   for(const face of faces)for(const i of face){
    const [dx,dy,dz]=offsets[i];out.push(x+dx,y+dy,z+dz,...color,8,...normals[i]);
   }
  },
 };
}
