// One approved crown and one established eight-root shell. Studio keeps
// the exact close-up sampling; game variants reuse lightweight indexed art.
const APPROVED_OAK_VARIANTS=new Map();
const oakLimit=t=>Math.max(0,Math.min(1,t));
const oakMix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*oakLimit(t));
function approvedOakLeafTone(profile,X,Y,Z,col){
 const r=Math.hypot(X,Z)/(profile.canopyWidthPx/32),a=Math.atan2(Z,X);
 // The source rings run around the canopy's raised centers. Feather the
 // boundaries and warp them around the lobes, not into a flat texture stamp.
 const w=r+.029*Math.sin(3*a+.54)+.016*Math.cos(5*a-1.8*r);
 const ring=Math.max(...[[.18,.078],[.41,.073],[.64,.071],[.84,.064]].map(
  ([at,soft])=>Math.exp(-(((w-at)/soft)**2))));
 const face=oakLimit((Y-2.50)*2),edge=oakLimit((r-.88)*5)*(1-.41*face);
 const light=oakLimit(.17+.65*ring+.10*Math.cos(a*4+.73+r)*r);
 const [shadow,peak]=profile.leaf.map(c=>c.map(v=>v/255));
 const deep=shadow.map(v=>v*.74),fresh=peak.map(v=>v*1.08);
 const tone=oakMix(oakMix(deep,fresh,light),deep,edge*.64);
 return oakMix(col,tone,.39+.47*face);
}
function approvedOakBarkTone(profile,X,Y,Z,col){
 const a=Math.atan2(Z,X),r=Math.hypot(X,Z),base=profile.bark.map(v=>v/255);
 // A warm ridge between darker elongated flutes; the dominant term follows
 // each spoke from a root into the stem, with a quieter secondary grain.
 const ridge=.5+.5*Math.cos(8*a+.4*Math.sin(3*a+Y*1.9));
 const grain=.5+.5*Math.cos(a*13+.8*Y+Math.cos(a*4));
 const light=oakLimit(.16+.63*ridge**1.5+.18*grain);
 const low=base.map((v,i)=>v*[.75,.71,.68][i]);
 const warm=base.map((v,i)=>v*[1.29,1.20,1.10][i]);
 return oakMix(col,oakMix(low,warm,light),.57-.15*oakLimit((Y-.5)*.6)+.03*oakLimit(r));
}
function approvedOakLimbs(profile,x,y,z,put,seed,game){
 const spokes=evenOakRootProfile(profile.tips,seed);
 const base=profile.bark.map(v=>v/255),N=game?5:9;
 // Buried starts and tips blend into the existing wood and foliage. The
 // visible central spans carry an ascending sweep and split near the crown.
 function tube(a,rows,segments){
  const [dx,dz]=[Math.cos(a),Math.sin(a)],[sx,sz]=[-dz,dx];
  const ring=rows.map(([r,Y,w,l],j)=>{
   const lo=rows[Math.max(0,j-1)],hi=rows[Math.min(rows.length-1,j+1)];
   const slope=(hi[1]-lo[1])/(hi[0]-lo[0]||1),norm=Math.hypot(1,slope);
   return Array.from({length:segments},(_,k)=>{
    const b=k/segments*2*Math.PI,C=Math.cos(b),S=Math.sin(b),rr=r-S*w*slope/norm,side=l+C*w;
    const p=[x+dx*rr+sx*side,y+Y+S*w/norm,z+dz*rr+sz*side];
    const n=[sx*C-dx*S*slope/norm,S/norm,sz*C-dz*S*slope/norm];
    const tone=base.map((v,i)=>v*(.75+.26*Math.max(0,S)+.15*C*C)*[1.16,1.09,1.02][i]);
    return [p,n,tone];
   });
  });
  for(let j=0;j<ring.length-1;j++)for(let k=0;k<segments;k++){
   const i=(k+1)%segments,q=[ring[j][k],ring[j+1][k],ring[j+1][i],ring[j][i]];
   put(q.map(v=>v[0]),q.map(v=>v[1]),q.map(v=>v[2]),5);
  }
 }
 const chosen=game?[0,1,3,4,6]:[0,1,2,3,4,5,6,7];
 for(const i of chosen){
  const a=spokes[i].a+.10*Math.sin(i*8.23+seed),hand=i%2?1:-1;
  const rise=.064*Math.sin(i*2.09+seed),c=.09*Math.cos(i*2.27+seed);
  const main=[[.28,1.93,.153,0],[.51,2.13,.168,.03*hand],
   [.82,2.32+rise,.134,.08*hand],[1.12,2.44+rise,.095,.13*hand],
   [1.47,2.55+rise,.059,.18*hand+c],[1.72,2.59,.023,.19*hand+c]];
  tube(a,game?main.filter((_,j)=>j!==1):main,N);
  if(!game&&(i%3!==1))tube(a,[[.75,2.29+rise,.085,.051*hand],
   [.97,2.41+rise,.061,-.11*hand],[1.21,2.50+rise,.041,-.27*hand],
   [1.49,2.57+rise,.018,-.38*hand]],7);
 }
}
function promotedOakGeometry(profile,x,y,z,ground,put,seed,game=false){
 radialOakStudy(profile,x,y,z,ground,(q,n,c,mat)=>{
  if(mat!==8){put(q,n,c.map((rgb,i)=>approvedOakBarkTone(profile,q[i][0]-x,q[i][1]-y,q[i][2]-z,rgb)),mat);return;}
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
  put(next,normal,c.map((rgb,i)=>approvedOakLeafTone(profile,q[i][0]-x,q[i][1]-y,q[i][2]-z,rgb)),mat);
 },'even',seed,false,game);
 approvedOakLimbs(profile,x,y,z,put,seed,game);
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
