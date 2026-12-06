// Source footprints are immutable; small differences in the mesh never alter collision.
function drawCourtyardProps(layout,ground,put,sharedFence=false){
 const position=([u,v])=>[u/16-32,v/16-128];
 const seed=(x,z)=>{const h=Math.sin(x*237.7+z*133.9)*43758.5453;return h-Math.floor(h);};
 function form(x,z,rx,rz,rings,faces,colors,m,irregular=.0,phase=0){
  const Y=ground(x,z)??0;
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<faces;k++){
   const pts=(j,l)=>{
    const [dy,r]=rings[j],a=2*Math.PI*l/faces,
      wobble=1+irregular*(.58*Math.sin(3*a+phase)+.42*Math.cos(5*a+phase))*(r>0?1:0);
    const X=x+Math.cos(a)*rx*r*wobble,Z=z+Math.sin(a)*rz*r*wobble;
    return [X,(j===0?(ground(X,Z)??Y):Y)+dy,Z];
   };
   const angle=2*Math.PI*(k+.5)/faces,ny=Math.max(-.3,rings[i][1]-rings[i+1][1]),l=Math.hypot(1,ny);
   const c=colors[Math.min(i,colors.length-1)].map(v=>Math.min(1,v*(.84+.15*seed(x+k,z+i))));
   put([pts(i,k),pts(i+1,k),pts(i+1,k+1),pts(i,k+1)],[Math.cos(angle)/l,ny/l,Math.sin(angle)/l],c,m);
  }
 }
 const green=[[.17,.31,.14],[.25,.46,.19],[.31,.50,.22]];
 for(const o of layout.props){
  const [x,z]=position(o.foot),n=seed(x,z);
  if(o.kind==='bush'){
   // Three fused-looking crowns on the same low Kakariko bush footprint.
   for(const [dx,dz,r,h] of [[-.19,0,.26,.32],[.18,.02,.24,.29],[0,-.20,.28,.36]]){
    form(x+dx,z+dz,r,r,[[-.025,.45],[.10,1],[h,.61],[h+.075,0]],8,green,8,.16,n*6);
   }
  }else if(o.kind==='boulder'){
   form(x,z,.90,.72,[[-.05,.78],[.16,1],[.69,.85],[.92,.55],[1.01,0]],10,[[.24,.41,.36],[.31,.48,.41],[.47,.63,.51],[.56,.68,.55]],11,.09,n*6);
  }else if(o.kind==='gold'){
   form(x,z,.27,.176,[[-.02,.86],[.12,.91],[.20,.99],[.49,.96],[.63,.60],[.66,0]],8,
    [[.27,.20,.14],[.52,.35,.15],[.78,.51,.18],[.86,.62,.26],[.94,.72,.34]],11,.03);
  }else if(o.kind==='post'&&!sharedFence){
   form(x,z,.20,.176,[[-.02,.84],[.10,1],[.52,.81],[.65,.94],[.73,.73],[.73,0]],8,
    [[.27,.19,.10],[.42,.33,.19],[.40,.31,.18],[.60,.47,.26],[.72,.58,.36]],5);
  }
 }
 for(const [a,b] of sharedFence?[]:layout.rails){
  const [x,z]=position(a),[X,Z]=position(b),y=ground(x,z)??0,Y=ground(X,Z)??0;
  const at=(f,h,d)=>[x+(X-x)*f,y+(Y-y)*f+h,z+(Z-z)*f+d];
  for(const [h,H] of [[.31,.41],[.50,.60]]){
   const c=[.47,.35,.20];
   put([at(0,h,.075),at(1,h,.075),at(1,H,.075),at(0,H,.075)],[0,0,1],c,5);
   put([at(1,h,-.075),at(0,h,-.075),at(0,H,-.075),at(1,H,-.075)],[0,0,-1],c,5);
   put([at(0,H,-.075),at(0,H,.075),at(1,H,.075),at(1,H,-.075)],[0,1,0],c.map(v=>v*1.23),5);
  }
 }
}
