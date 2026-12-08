// Mesh profiles reconstructed from the original shield fronts (not pixel extrusions).
// XY is the face, +Z is forward. Every contour is given counter-clockwise.
const outline={
 fighter:[[-.729,.772],[-.563,.995],[-.345,.792],[.345,.792],[.563,.995],[.729,.772],[.746,.061],[.705,-.234],[.559,-.471],[.274,-.657],[0,-.756],[-.274,-.657],[-.559,-.471],[-.705,-.234],[-.746,.061]].reverse(),
 soldier:[[-.134,.261],[.134,.261],[.211,.202],[.208,.018],[.168,-.131],[.098,-.226],[0,-.263],[-.098,-.226],[-.168,-.131],[-.208,.018],[-.211,.202]].reverse()
};
const weights={fighter:.42,soldier:.61};
// Rounded corners leave long silhouettes intact while joining the curved corners tangentially.
const rounded=(points,f,steps=3)=>points.flatMap((p,i)=>{
 const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
 return Array.from({length:steps+1},(_,k)=>{
  const t=k/steps,u=1-t;
  return [0,1].map(j=>p[j]+(a[j]-p[j])*.5*f*u*u+(b[j]-p[j])*.5*f*t*t);
 });
});

export function shieldPalette(kind,src){
 return kind==='fighter'?{
  core:src[2],inlay:src[3],rim:src[0],shade:src[1],wood:[106,69,49],
 }:{core:[181,99,41],inlay:[255,255,255],rim:[247,165,107],shade:[70,44,34],wood:[111,69,43]};
}
export function makeShieldSurfaces(T,kind,src){
 const fighter=kind==='fighter',p=shieldPalette(kind,src);
 const edge=rounded(outline[kind],weights[kind]);
 // Faint vertical curvature and lateral crown, followed by the raised edge.
 const dome=(x,y)=>fighter?.17-.12*(x/.76)**2-.026*(y-.09)**2:.061-.037*(x/.21)**2-.009*(y/.27)**2;
 const rear=fighter?-.052:0;
 const batches=[];
 function patch(name,rgb,metalness,roughness){const data={name,rgb,metalness,roughness,pos:[],indices:[]};batches.push(data);return data;}
 function point(m,[x,y,z]){m.pos.push(x,y,z);return m.pos.length/3-1;}
 function band(m,outer,inner){
  const a=outer.map(v=>point(m,v)),b=inner.map(v=>point(m,v));
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;m.indices.push(a[i],a[j],b[j],a[i],b[j],b[i]);}
 }
 function disk(m,r,center,back=false){
  const c=point(m,center),inds=r.map(v=>point(m,v));
  for(let i=0;i<inds.length;i++){const j=(i+1)%inds.length;m.indices.push(c,inds[back?j:i],inds[back?i:j]);}
 }
 const lift=(xy,scale,z,yOffset=0)=>xy.map(([x,y])=>{
  const X=x*scale,Y=(y-yOffset)*scale+yOffset;
  return [X,Y,typeof z==='function'?z(X,Y):z];
 });
 const rearEdge=lift(edge,.932,rear),side=lift(edge,1,rear+(fighter?.035:.019));
 const bevel=lift(edge,.986,(x,y)=>dome(x,y)+(fighter?.026:.010));
 const ins=fighter?.766:.754;
 const crest=lift(edge,ins+.032,(x,y)=>dome(x,y)+(fighter?.036:.014));
 const inner=lift(edge,ins,dome);
 const rearBatch=patch('Backing · stained wood',p.wood,.04,.82);
 disk(rearBatch,rearEdge,[0,.03,rear],true);
 band(patch('Rolled side edge',p.shade,.65,.56),rearEdge,side);
 const rim=patch(fighter?'Beveled steel rim':'Copper rim',p.rim,.52,.37);
 band(rim,side,bevel);band(rim,bevel,crest);band(rim,crest,inner);
 if(fighter){
  // The center is the sprite's slate-blue panel wrapped by deep cobalt.
  // No new heraldry or Triforce: the nested inset itself is the original mark.
  const cobalt=patch('Cobalt enamel',p.inlay,.22,.36);
  const loop=lift(edge,ins*.93,(x,y)=>dome(x,y)-.007);
  band(cobalt,inner,loop);disk(cobalt,loop,[0,.02,dome(0,.02)],false);
  const field=rounded([[-.171,.313],[.171,.313],[.184,.187],[.150,-.182],[0,-.315],[-.150,-.182],[-.184,.187]].reverse(),.58);
  function relief(name,arr,color,dz,edgeSize){
   const m=patch(name,color,.24,.34),a=lift(arr,1,(x,y)=>dome(x,y)+dz*.54);
   const b=lift(arr,edgeSize,(x,y)=>dome(x,y)+dz);
   band(m,a,b);disk(m,b,[0,.02,dome(0,.02)+dz]);
  }
  relief('Raised steel-blue inset',field,p.core,.024,.87);
 }else{
  const plate=patch('Ivory field',p.inlay,.32,.42);
  const r=lift(edge,ins*.52,dome);band(plate,inner,r);disk(plate,r,[0,0,dome(0,0)]);
  // Both soldier palettes share this native umber pattern: flared shoulders,
  // a recessed inner taper at the top and a broad central tongue.
  const boss=rounded([[-.144,.115],[-.084,.115],[-.055,.066],[.055,.066],[.084,.115],[.144,.115],
   [.135,.042],[.077,.028],[.063,-.119],[-.063,-.119],[-.077,.028],[-.135,.042]].reverse(),.42);
  const raised=patch('Umber emblem',p.core,.55,.41),a=lift(boss,1,(x,y)=>dome(x,y)+.004);
  const b=lift(boss,.91,(x,y)=>dome(x,y)+.015);
  band(raised,a,b);
  // This emblem has re-entrant corners. Triangulate it rather than filling across the slots.
  const ids=b.map(v=>point(raised,v));
  for(const tri of T.ShapeUtils.triangulateShape(b.map(([x,y])=>new T.Vector2(x,y)),[]))
   raised.indices.push(...tri.map(i=>ids[i]));
 }
 return batches.map(({name,rgb,metalness,roughness,pos,indices})=>{
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  return {name,rgb,metalness,roughness,geometry};
 });
}

export const SOLDIER_FIT=Object.freeze({loopX:.047,centerZ:-.126,height:.160,depth:.275,halfWidth:.018});
export function buildSoldierShield(T){
 const root=new T.Group();root.name='Soldier shield, two arm loops';root.userData.forearmShield=true;
 const material=(rgb,metalness,roughness)=>new T.MeshStandardMaterial({color:new T.Color().setRGB(...rgb.map(c=>c/255),T.SRGBColorSpace),metalness,roughness});
 for(const m of makeShieldSurfaces(T,'soldier')){
  const mesh=new T.Mesh(m.geometry,material(m.rgb,m.metalness,m.roughness));mesh.name=m.name;root.add(mesh);
 }
 const f=SOLDIER_FIT;
 for(const sign of [-1,1]){
  const x=f.loopX*sign,h=f.height,steps=20,verts=[],indices=[];
  // A flat leather band swept through a tall U-section, not a solid bar.
  // The shell and back plate create one real open tunnel along the local X axis.
  for(let i=0;i<=steps;i++){
   const t=i*Math.PI/steps,y=Math.cos(t)*h,z=-Math.sin(t)*f.depth+.008;
   const n=new T.Vector2(Math.cos(t)/h,-Math.sin(t)/f.depth).normalize();
   for(const [dx,th] of [[-f.halfWidth,-.008],[-f.halfWidth,.008],[f.halfWidth,.008],[f.halfWidth,-.008]])
    verts.push(x+dx,y+n.x*th,z+n.y*th);
  }
  for(let i=0;i<steps;i++)for(let j=0;j<4;j++){
   const k=(j+1)%4,a=i*4,b=a+4;indices.push(a+j,b+j,b+k,a+j,b+k,a+k);
  }
  indices.push(0,1,2,0,2,3,steps*4,steps*4+2,steps*4+1,steps*4,steps*4+3,steps*4+2);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
  const strap=material([82,47,36],.04,.76);strap.side=T.DoubleSide;
  const m=new T.Mesh(g,strap);m.name=sign<0?'Wrist side leather loop':'Elbow side leather loop';root.add(m);
  for(const y of [-h,h]){
   const tab=new T.Mesh(new T.BoxGeometry(.054,.050,.017),material([93,54,37],.05,.68));tab.position.set(x,y,-.006);root.add(tab);
   for(const dy of [-.015,.015]){
    const pin=new T.Mesh(new T.SphereGeometry(.006,8,5),material([158,117,77],.69,.48));pin.position.set(x,y+dy,-.015);root.add(pin);
   }
  }
 }
 return root;
}
export function buildFighterShield(T,palette){
 const root=new T.Group();root.name='Link’s Fighter’s Shield';
 for(const m of makeShieldSurfaces(T,'fighter',palette)){
  const color=new T.Color().setRGB(...m.rgb.map(c=>c/255),T.SRGBColorSpace);
  const mesh=new T.Mesh(m.geometry,new T.MeshStandardMaterial({color,metalness:m.metalness,roughness:m.roughness}));
  mesh.name=m.name;root.add(mesh);
 }
 return root;
}
