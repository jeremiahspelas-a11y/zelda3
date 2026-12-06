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

// Cache the stamped outline and relief once per native footprint, not per tree.
// Every filled source pixel has an exact 1/16 × 1/16 ground projection. Nothing
// outside the original observed mask is guessed or made solid.
const treeRootMaps=new WeakMap();
function treeRootMap(fit){
 if(treeRootMaps.has(fit))return treeRootMaps.get(fit);
 const [runs,,rgb,b]=fit, observed=new Set(),cells=new Set();
 const sig=(u,v)=>(u+2)+128*(v+2),has=(u,v)=>cells.has(sig(u,v));
 for(const [z,a,c] of runs)for(let x=a;x<c;x++)observed.add(sig(x,z));
 // Don't turn isolated bits of bark beneath the canopy into loose ground
 // chunks. Grow from the middle of the main flare; keep the raw trace in evidence.
 const list=Array.from(observed,k=>[k%128-2,Math.floor(k/128)-2]);
 const cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;
 const [sx,sz]=list.reduce((a,p)=>(p[0]-cx)**2+(p[1]-cz)**2<(a[0]-cx)**2+(a[1]-cz)**2?p:a,list[0]);
 const faces=[[sx,sz]];cells.add(sig(sx,sz));
 for(let i=0;i<faces.length;i++){
  const [u,v]=faces[i];
  for(const [x,z] of [[u-1,v],[u+1,v],[u,v-1],[u,v+1]]){
   const k=sig(x,z);
   if(observed.has(k)&&!cells.has(k)){cells.add(k);faces.push([x,z]);}
  }
 }
 const inside=[],rim=new Set(), S=(u,v)=>has(u,v)&&has(u-1,v)&&has(u,v-1)&&has(u-1,v-1);
 const keep=(u,v)=>S(u,v)?inside.push([u,v]):rim.add(sig(u,v));
 for(let z=b[1];z<=b[3];z++)for(let x=b[0];x<=b[2];x++)keep(x,z);
 const edge=Array.from(rim,k=>[k%128-2,Math.floor(k/128)-2]);
 const relief=new Map();let best=-Infinity,join=null;
 for(const [x,z] of inside){
  const d=Math.sqrt(edge.reduce((m,[u,v])=>Math.min(m,(x-u)**2+(z-v)**2),Infinity));
  relief.set(sig(x,z),d);
  const value=d-.21*Math.abs(x-(b[0]+b[2])/2)-.08*Math.abs(z-(b[1]+b[3])/2);
  if(value>best){best=value;join=[x,z,d];}
 }
 if(!join)return null;
 const max=join[2], h=(u,v)=>.009+.61*Math.min(1,(relief.get(sig(u,v))??0)/max)**1.35;
 const color=rgb.map(c=>c/255);
 const map={join,b,has,faces,h,color,unresolved:observed.size-faces.length};treeRootMaps.set(fit,map);return map;
}
function drawTreeRootMap(map,X,Z,ground,put){
 const {has,faces,h,color}=map;
 const g=(x,z)=>(ground(X+x/16,Z+z/16)??0);
 const pos=(x,z)=>[X+x/16,g(x,z)+h(x,z),Z+z/16];
 const bottom=(x,z)=>[X+x/16,g(x,z)-.018,Z+z/16];
 for(const [x,z] of faces){
  const a=pos(x,z),b=pos(x,z+1),c=pos(x+1,z+1),d=pos(x+1,z);
  const u=c.map((v,i)=>(v+d[i]-a[i]-b[i])*.5),v=c.map((v,i)=>(v+b[i]-a[i]-d[i])*.5);
  const n=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]],l=Math.hypot(...n)||1;
  put([a,b,c,d],n.map(v=>v/l),color,5);
  const side=color.map(c=>c*.76);
  if(!has(x-1,z))put([bottom(x,z),bottom(x,z+1),b,a],[-1,0,0],side,5);
  if(!has(x+1,z))put([bottom(x+1,z+1),bottom(x+1,z),d,c],[1,0,0],side,5);
  if(!has(x,z-1))put([bottom(x+1,z),bottom(x,z),a,d],[0,0,-1],side,5);
  if(!has(x,z+1))put([bottom(x,z+1),bottom(x+1,z+1),c,b],[0,0,1],side,5);
 }
}
// Join the existing bole at the deepest point of the footprint. Contract the
// buried start so its circle cannot protrude beyond the observed root outline.
function fittedTreeBole(map,X,Z,ground,stemX,stemZ,stemY,dx,dy,dz){
 const [u,v,d]=map.join,x=X+u/16,z=Z+v/16,y=ground(x,z)??stemY;
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const shift=smooth((dy-1.18)/.58), spread=smooth((dy-.04)/.71);
 const r=Math.min(.31,.68*d/16),length=Math.hypot(dx,dz)||1;
 const fit=Math.min(1,r/length),scale=fit+(1-fit)*spread;
 return [x+(stemX-x)*shift+dx*scale,y+(stemY-y)*shift+dy,z+(stemZ-z)*shift+dz*scale];
}
