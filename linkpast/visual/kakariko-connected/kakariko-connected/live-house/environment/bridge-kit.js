// Shared straight bridge prototype. Anchors and roles come from a region's
// evidence; no gate, physics, or water edits are made by this rendering module.
function drawBridgeKit(bridge,ground,put,screen=null){
 const {axis,run:[start,end],rails,deck,channel,capHeight,blockLength,deckDepth}=bridge;
 const position=(u,v)=>axis==='x'?[v,u]:[u,v];
 const sample=(u,v)=>{const [x,z]=position(u,v);return ground(x,z)??0;};
 const P=(u,v,up)=>{const [x,z]=position(u,v);return [x,sample(u,v)+up,z];};
 const N=(u,y,v)=>axis==='x'?[v,y,u]:[u,y,v];
 const shadow=[.55,.49,.37],stone=[.73,.67,.53],cap=[.88,.80,.63],seam=[.62,.55,.43];
 const bounds=[start];while(bounds.at(-1)+blockLength<end-1e-7)bounds.push(bounds.at(-1)+blockLength);
 bounds.push(end);
 // Reflect winding when the longitudinal axis switches to X.
 const face=(p,n,c)=>{
  const polygon=axis==='x'?[p[0],p[3],p[2],p[1]]:p;
  // Clip at the mesh-buffer border, not at an asset seam. A bridge can
  // straddle both owners' draw ranges without popping in or out.
  if(!screen){put(polygon,n,c,45);return;}
  let poly=polygon;
  for(const [dim,edge,dir] of [[0,screen.ox,1],[0,screen.ox+32,-1],[2,screen.oz,1],[2,screen.oz+32,-1]]){
   if(!poly.length)return;
   const result=[];
   for(let i=0;i<poly.length;i++){
    const A=poly[i],B=poly[(i+1)%poly.length];
    const a=(A[dim]-edge)*dir,b=(B[dim]-edge)*dir;
    if(a>=0)result.push(A);
    if((a>=0)!==(b>=0)){
     const t=a/(a-b);
     result.push(A.map((x,k)=>k===dim?edge:x+(B[k]-x)*t));
    }
   }
   poly=result;
  }
  if(poly.length<3)return;
  const center=poly.reduce((r,p)=>[r[0]+p[0]/poly.length,r[1]+p[2]/poly.length],[0,0]);
  if(center[0]>=screen.ox+32||center[1]>=screen.oz+32)return;
  for(let i=1;i<poly.length-1;i++){
   const a=poly[0],b=poly[i],c0=poly[i+1];
   if(a.every((v,k)=>v===b[k])||b.every((v,k)=>v===c0[k])||c0.every((v,k)=>v===a[k]))continue;
   put([a,b,c0,c0],n,c,45);
  }
 };
 for(const [a,b] of rails){
  const edge=Math.min(.065,(b-a)*.07),ha=capHeight-.087;
  const bands=[[0,a,b],[ha,a,b],[capHeight,a+edge,b-edge]];
  for(let j=1;j<bounds.length;j++){
   const v=bounds[j-1],w=bounds[j],st=stone.map(x=>x*(j%3===1?.98:1.015));
   for(let h=1;h<bands.length;h++){
    const [y,aa,bb]=bands[h-1],[Y,AA,BB]=bands[h];
    face([P(aa,w,y),P(AA,w,Y),P(AA,v,Y),P(aa,v,y)],N(-1,h===2?.36:0,0),h===2?cap:st);
    face([P(bb,v,y),P(BB,v,Y),P(BB,w,Y),P(bb,w,y)],N(1,h===2?.36:0,0),h===2?cap:st);
   }
   const h=capHeight,top=(u,v)=>P(u,v,h);
   face([top(a+edge,v),top(a+edge,w-.013),top(b-edge,w-.013),top(b-edge,v)],N(0,1,0),cap);
   face([top(a+edge,w-.013),top(a+edge,w),top(b-edge,w),top(b-edge,w-.013)],N(0,1,0),seam);
  }
  for(const [v,sign] of [[start,-1],[end,1]]){
   const [y,aa,bb]=bands[0],[Y,AA,BB]=bands[2];
   const q=[P(bb,v,y),P(aa,v,y),P(AA,v,Y),P(BB,v,Y)];
   face(sign>0?[...q].reverse():q,N(0,0,sign),stone);
  }
 }
 // The underside is one continuous thin deck, separated from the moat surface.
 for(let v=channel[0];v<channel[1]-1e-7;v+=blockLength){
  const w=Math.min(channel[1],v+blockLength),a=rails[0][0],b=rails.at(-1)[1];
  face([P(a,v,-deckDepth),P(b,v,-deckDepth),P(b,w,-deckDepth),P(a,w,-deckDepth)],N(0,-1,0),shadow);
 }
 // A thin slab is visible over the water. The channel and approach are not filled in.
 for(const [u,normal] of [[rails[0][0],-1],[rails.at(-1)[1],1]]){
  const [a,b]=channel;
  for(let v=a;v<b-1e-7;v+=blockLength){
   const w=Math.min(b,v+blockLength);
   const q=[P(u,v,-deckDepth),P(u,v,0),P(u,w,0),P(u,w,-deckDepth)];
   face(normal<0?[...q].reverse():q,N(normal,0,0),shadow);
  }
 }
}
