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
function oakBarkPalette(profile){
 return (profile.barkPalette??[[99,82,49],[140,115,66],[173,148,99]]).map(rgb=>rgb.map(v=>v/255));
}
function oakBarkRamp(p,light){
 light=oakLimit(light);
 return light<.69?oakMix(p[0],p[1],light/.69):oakMix(p[1],p[2],(light-.69)/.31);
}
function approvedOakBarkTone(profile,p,X,Y,Z,col,seed){
 const a=Math.atan2(Z,X),r=Math.hypot(X,Z);
 // The same irregular bark flows from the roots up the trunk, without a color seam.
 const twist=.37*Math.sin(3*a+Y*1.9)+.22*Math.sin(5*a-r*.66+seed);
 const ridge=.5+.5*Math.cos(8*a+twist);
 const grain=.5+.5*Math.cos(a*13+.86*Y+Math.cos(a*4)+seed*.17);
 const light=oakLimit(.08+.56*ridge**1.85+.24*grain);
 return oakMix(col,oakBarkRamp(p,light),.82);
}
function approvedOakLimbs(profile,x,y,z,put,seed,game){
 const palette=oakBarkPalette(profile),N=game?5:9;
 const rand=k=>{const f=Math.sin(seed*28.97+k*54.372)*41713.219;return f-Math.floor(f);};
 // Uneven headings, different branch heights and taper, and independently
 // crooked forks. Ends disappear within the crown rather than jutting out.
 function tube(a,rows,segments,key){
  const [dx,dz]=[Math.cos(a),Math.sin(a)];
  const xyz=rows.map(([r,Y,w,l])=>[dx*r-dz*l,Y,dz*r+dx*l,w]);
  const ring=xyz.map(([X,Y,Z,w],j)=>{
   const lo=xyz[Math.max(0,j-1)],hi=xyz[Math.min(rows.length-1,j+1)];
   const [u,v,t]=hi.slice(0,3).map((p,i)=>p-lo[i]);
   const h=Math.hypot(u,t)||1,g=Math.hypot(h,v);
   const side=[-t/h,0,u/h],top=[-u*v/(h*g),h/g,-t*v/(h*g)];
   return Array.from({length:segments},(_,k)=>{
    const b=k*2*Math.PI/segments,C=Math.cos(b),S=Math.sin(b);
    const n=side.map((s,i)=>s*C+top[i]*S);
    const p=[x+X+w*n[0],y+Y+w*n[1],z+Z+w*n[2]];
    const stripe=.5+.5*Math.cos(3*b+key+.6*Math.sin(2*b+j*.42));
    const tone=oakBarkRamp(palette,.09+.42*stripe**1.6+.25*Math.max(0,S));
    return [p,n,tone];
   });
  });
  for(let j=0;j<ring.length-1;j++)for(let k=0;k<segments;k++){
   const i=(k+1)%segments,q=[ring[j][k],ring[j+1][k],ring[j+1][i],ring[j][i]];
   put(q.map(v=>v[0]),q.map(v=>v[1]),q.map(v=>v[2]),5);
  }
 }
 const leaders=[[-.22,1.66,-.18,.31,.01,.115],[.77,1.49,.19,-.25,-.02,.135],
  [2.18,1.70,-.23,.30,.03,.102],[3.53,1.52,.15,-.34,-.03,.147],[4.80,1.68,.27,-.29,.035,.122]];
 for(const [i,[az,len,bend,fork,rise,w]] of leaders.entries()){
  const a=az+(rand(i*7+1)-.5)*.24, h=rise+(rand(i*7+2)-.5)*.063;
  const L=len+(rand(i*7+3)-.5)*.11, w0=w*(.91+rand(i*7+4)*.16), B=bend*(.8+rand(i*7+5)*.34);
  const main=[[.20,2.005+h,w0*.92,0],[.40*L,2.25+h,w0,B*.46],
   [.59*L,2.38+h,w0*.76,B*.69],[.80*L,2.50+h,w0*.46,B*.92],[L,2.60+h,w0*.14,B]];
  tube(a,main,N,i);
  if(!game||i!==3){
   const forkStart=i%2===0?1:2;
   const [r,H,W,D]=main[forkStart], F=fork*(.82+rand(i*7+6)*.25);
   const split=[[r-.025,H-.015,W*.70,D],[r+.17,H+.075,W*.56,D+F*.28],
    [r+.34,H+.17,W*.31,D+F*.66],[Math.min(L+.04,r+.60),Math.min(2.64,H+.25),.019,D+F]];
   tube(a,split,game?4:7,i+.6);
   if(!game&&i%2===0)tube(a,[[split[2][0]-.04,split[2][1]-.02,.032,split[2][3]],
    [split[2][0]+.13,split[2][1]+.075,.024,split[2][3]-F*.22],
    [split[2][0]+.29,Math.min(2.65,split[2][1]+.15),.011,split[2][3]-F*.39]],6,i+1.3);
  }
 }
}
function promotedOakGeometry(profile,x,y,z,ground,put,seed,game=false){
 const palette=oakBarkPalette(profile);
 radialOakStudy(profile,x,y,z,ground,(q,n,c,mat)=>{
  if(mat!==8){put(q,n,c.map((rgb,i)=>approvedOakBarkTone(profile,palette,q[i][0]-x,q[i][1]-y,q[i][2]-z,rgb,seed)),mat);return;}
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
 const cherry=t.family==='cherry';
 const swell=v=>{
  const blend=oakLimit(1-v/.94),lift=oakLimit(1-Math.abs(v-.38)/.53);
  return cherry?1:1+.205*blend+.125*lift;
 };
 function point([u,v,w],leaf){
  const r=Math.hypot(u,w)*width;
  let scale=leaf?canopyFit(t,u,w,v/4.50):Math.min(swell(v),Math.max(1,(t.rootRadius??Infinity)/Math.max(.001,r)));
  // A root cannot float over a cliff or stretch onto a distinct platform.
  if(!leaf&&scale>1&&v<.65){
   const base=ground(t.x+u*width,t.z+w*width);
   const target=ground(t.x+u*width*scale,t.z+w*width*scale);
   if(target==null||base==null||Math.abs(target-base)>.24||
      t.rootSolid&&!t.rootSolid(t.x+u*width*scale,t.z+w*width*scale))scale=1;
  }
  const X=t.x+u*width*scale,Z=t.z+w*width*scale;
  const base=leaf?t.y:t.y+((ground(X,Z)??t.y)-t.y)*Math.max(0,1-v/.65);
  return [X,base+v*height,Z];
 }
 return variant.map(m=>{
  const leaf=m.mat===8;
  return {p:m.p.map(p=>point(p,leaf)),f:m.f,n:m.n.map(([x,y,z])=>{
   const n=[x/width,y/height,z/width],l=Math.hypot(...n)||1;return n.map(v=>v/l);
  }), c:m.c.map(col=>{
   const pink=cherry&&leaf;
   const rgb=pink?oakMix([.45,.20,.29],[.89,.61,.69],oakLimit((col[1]-.24)*4.3)):leaf&&paint?.length?sampledLeafColor(paint,col):!leaf&&paintBark?.length?col.map((c,i)=>c*.85+paintBark[i]/255*.15):col;
   return rgb.map(c=>Math.min(1,c*(t.tint??1)));
  }),mat:m.mat};
 });
}
function appendApprovedOak(profile,t,ground,out,fit){
 for(const m of approvedOakFit(profile,t,ground,fit?.[1],fit?.[2]))for(const tri of m.f)for(const i of tri)
  out.push(...m.p[i],...m.c[i],m.mat,...m.n[i]);
}
