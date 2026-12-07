// Reuse one closed, audited mesh per sprite family. Position is the center of
// the stamped ground cells in XZ; projected highlights never move that pivot.
function romPropRecords(bundle,id){
 return bundle?.screens[id]??[];
}
function romPropPosition([kind,u,v,w,code]){
 return [u/16+w/32-32,v/16+w/32-128];
}
function romPropCellSet(bundle,legacy){
 const out=new Set();
 for(const id of Object.keys(bundle.screens)){
  if(legacy.includes(+id))continue;
  for(const [,u,v,w] of bundle.screens[id]){
   for(let j=v/8;j<(v+w)/8;j++)for(let i=u/8;i<(u+w)/8;i++)out.add(j*512+i);
  }
 }
 return out;
}
const romPropNormals=new WeakMap();
function romPropNormalsFor(model){
 if(romPropNormals.has(model))return romPropNormals.get(model);
 const normals=model.p.map(()=>[0,0,0]);
 for(const ids of model.f){
  const [p,q,r]=ids.map(i=>model.p[i]);
  const [a,b,c]=q.map((n,i)=>n-p[i]),[d,e,f]=r.map((n,i)=>n-p[i]);
  const n=[b*f-c*e,c*d-a*f,a*e-b*d];
  for(const i of ids)for(let k=0;k<3;k++)normals[i][k]+=n[k];
 }
 for(const n of normals){
  const l=Math.hypot(...n)||1;for(let k=0;k<3;k++)n[k]/=l;
 }
 romPropNormals.set(model,normals);return normals;
}
function romPropDraw(model,x,y,z,out,scale=1){
 if(!model||!Number.isFinite(y))return;
 const N=romPropNormalsFor(model);
 for(const t of model.f)for(const i of t){
  const [u,v,w]=model.p[i];
  out.push(x+u*scale,y+v*scale,z+w*scale,...model.c[i].map(k=>k/255),model.mat,...N[i]);
 }
}
function romPropForArea(bundle,s,record){
 const [kind,u,v,w,code]=record;
 const [x,z]=romPropPosition(record),i=Math.round((x-s.ox-w/32)*2),j=Math.round((z-s.oz-w/32)*2);
 if(i<0||j<0||i+w/8>64||j+w/8>64)return false;
 for(let a=j;a<j+w/8;a++)for(let b=i;b<i+w/8;b++)if(s.grid[a*64+b]!==code)return false;
 return true;
}
