// One approved crown and one established eight-root shell. Studio keeps
// the exact close-up sampling; game variants reuse lightweight indexed art.
const APPROVED_OAK_VARIANTS=new Map();
function promotedOakGeometry(profile,x,y,z,ground,put,seed,game=false){
 radialOakStudy(profile,x,y,z,ground,(q,n,c,mat)=>{
  if(mat!==8){put(q,n,c,mat);return;}
  const w=q.map(p=>Math.max(0,Math.min(1,(p[1]-y-2.744)/1.28)));
  // The join loop is fixed; this rounds the visible crown above it.
  const scale=w.map(t=>1+.075*Math.sin(Math.PI*.75*t));
  const next=q.map(([X,Y,Z],i)=>[x+(X-x)*scale[i],Y+.18*w[i]*w[i],z+(Z-z)*scale[i]]);
  const normal=n.map(([a,b,c],i)=>{
   const t=w[i],s=scale[i],d=t>0&&t<1;
   const slope=d?.075*(Math.PI*.75)/1.28*Math.cos(Math.PI*.75*t):0;
   const v=[a/s,(b-slope*((q[i][0]-x)*a+(q[i][2]-z)*c)/s)/(1+(d?.36*t/1.28:0)),c/s];
   const len=Math.hypot(...v)||1;return v.map(k=>k/len);
  });
  put(next,normal,c,mat);
 },'even',seed,false,game);
}
function approvedOakVariant(profile,seed){
 if(APPROVED_OAK_VARIANTS.has(seed))return APPROVED_OAK_VARIANTS.get(seed);
 const groups=[5,8].map(mat=>({mat,p:[],n:[],c:[],f:[],index:new Map()}));
 promotedOakGeometry(profile,0,0,0,()=>0,(q,n,c,mat)=>{
  const m=groups[mat===5?0:1];
  const ids=q.map((p,i)=>{
   const key=p.join(',');
   if(!m.index.has(key)){m.index.set(key,m.p.length);m.p.push(p);m.n.push(n[i]);m.c.push(c[i]);}
   return m.index.get(key);
  });
  for(const f of [[ids[0],ids[1],ids[2]],[ids[0],ids[2],ids[3]]])if(new Set(f).size===3)m.f.push(f);
 },seed,true);
 APPROVED_OAK_VARIANTS.set(seed,groups);return groups;
}
function approvedOakFit(profile,t,ground,paint=null,paintBark=null){
 const variant=approvedOakVariant(profile,t.variant%8);
 const width=t.radius/(profile.canopyWidthPx/32),height=t.height/4.50;
 function point([u,v,w],leaf){
  const scale=leaf?canopyFit(t,u,w,v/4.50):1;
  const X=t.x+u*width*scale,Z=t.z+w*width*scale;
  const base=leaf?t.y:t.y+((ground(X,Z)??t.y)-t.y)*Math.max(0,1-v/.65);
  return [X,base+v*height,Z];
 }
 return variant.map(m=>{
  const leaf=m.mat===8;
  return {p:m.p.map(p=>point(p,leaf)),f:m.f,n:m.n.map(([x,y,z])=>{
   const n=[x/width,y/height,z/width],l=Math.hypot(...n)||1;return n.map(v=>v/l);
  }), c:m.c.map(col=>{
   const rgb=leaf&&paint?.length?sampledLeafColor(paint,col):!leaf&&paintBark?.length?col.map((c,i)=>c*.63+paintBark[i]/255*.37):col;
   return rgb.map(c=>Math.min(1,c*(t.tint??1)));
  }),mat:m.mat};
 });
}
function appendApprovedOak(profile,t,ground,out,fit){
 for(const m of approvedOakFit(profile,t,ground,fit?.[1],fit?.[2]))for(const tri of m.f)for(const i of tri)
  out.push(...m.p[i],...m.c[i],m.mat,...m.n[i]);
}
