// The source image is an oblique projection, not a survey of hidden roots.
// Only relief at the ground uses the visible atlas pixels as horizontal footprint.
function atlasRootRelief(fit,px,pz,ground,put){
 const [runs,,rgb,bounds]=fit, X=-32+px/16,Z=-128+pz/16;
 const rows=new Map();
 for(const [j,l,r] of runs){
  if(!rows.has(j))rows.set(j,[]);
  rows.get(j).push([l,r]);
 }
 const overlap=(a,b,row)=>{
  const out=[];let at=a;
  for(const [l,r] of rows.get(row)??[]){
   if(r<=at||l>=b)continue;
   if(l>at)out.push([at,l]);
   at=Math.max(at,r);
  }
  if(at<b)out.push([at,b]);return out;
 };
 const baseline=ground(X+(bounds[0]+bounds[2])/32,Z+(bounds[1]+bounds[3])/32)??0;
 const pos=(x,z,top)=>{
  const u=X+x/16,v=Z+z/16,h=ground(u,v)??baseline;
  const front=(z-bounds[1])/Math.max(1,bounds[3]-bounds[1]);
  const trunk=1-Math.min(1,Math.abs(x-(bounds[0]+bounds[2])/2)/Math.max(1,(bounds[2]-bounds[0])*.5));
  let toe=0;
  for(const [l,r] of rows.get(z)??rows.get(z-1)??[]){
   if(x>=l&&x<=r){
    const mid=(l+r)/2;toe=Math.max(toe,1-Math.min(1,Math.abs(x-mid)/Math.max(1,(r-l)*.5)));
   }
  }
  const flank=.55*trunk+.45*Math.sqrt(toe);
  return [u,h+(top?.036+.25*flank*Math.pow(1-.87*front,1.2):-.035),v];
 };
 const color=rgb.map(x=>x/255),side=color.map(x=>x*.74);
 function rim(a,b,c,d,n){put([pos(a,b,false),pos(c,d,false),pos(c,d,true),pos(a,b,true)],n,side,5);}
 for(const [j,l,r] of runs){
  // Split at the center of the flare so the row is not a flat decal.
  const cut=[l,(r+l)/2,r];
  for(let k=1;k<cut.length;k++){
   const a=cut[k-1],b=cut[k];
   put([pos(a,j,true),pos(a,j+1,true),pos(b,j+1,true),pos(b,j,true)],[0,1,0],color,5);
  }
  rim(l,j,l,j+1,[-1,0,0]);rim(r,j+1,r,j,[1,0,0]);
  for(const [a,b] of overlap(l,r,j-1))rim(b,j,a,j,[0,0,-1]);
  for(const [a,b] of overlap(l,r,j+1))rim(a,j+1,b,j+1,[0,0,1]);
 }
}
function sampledLeafColor(palette,col){
 if(!palette?.length)return col;
 const t=Math.min(1,Math.max(0,(col[1]-.26)*4.7));
 const [a,b]=palette[0][0]+palette[0][1]>palette[1][0]+palette[1][1]?[palette[1],palette[0]]:palette;
 return a.map((v,i)=>(v+(b[i]-v)*t)/255);
}
