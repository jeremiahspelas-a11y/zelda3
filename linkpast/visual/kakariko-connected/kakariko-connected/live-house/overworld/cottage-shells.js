// Outdoor interiors fit the existing art. ROM room IDs and doorway-facing
// stay attached so the blank shell can be dressed without moving the entrance.
function makeCottageShells(buildings,native,ground){
 const limits=buildings.filter(p=>native.some(a=>a.id===p.id)).map(p=>{
  const a=spriteBuildingAnchor(p),binding=native.find(b=>b.id===p.id);
  if(binding.screen!==p.screen||binding.orientation!=='south')throw Error('Cottage door registration mismatch: '+p.id);
  const y=ground(a.x,a.front-.30);
  return {...a,model:p,binding,y:y+.045,door:a.front-.20,half:p.form==='coven'?.48:.59,side:.18,wall:.095};
 }).filter(p=>Number.isFinite(p.y));
 const radius=.145; // Matches the existing outdoor foot probe without enlarging the doorway.
 const close=(p,x,z)=>x>p.x0-.43&&x<p.x1+.43&&z>p.back-.43&&z<p.front+.72;
 const inShell=(p,x,z)=>x>p.x0+p.side&&x<p.x1-p.side&&z>p.back+.19&&z<p.door;
 const inside=(point)=>limits.find(p=>inShell(p,point.x,point.z))??null;
 function move(point,dx,dz,ordinary){
  if(point.drop||point.tunnel)return ordinary(point,dx,dz);
  const x1=point.x+dx,z1=point.z+dz,p=limits.find(p=>close(p,point.x,point.z)||close(p,x1,z1));
  if(!p)return ordinary(point,dx,dz);
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.040));
  let q=point;
  const block=()=>({...q,reason:'Cottage wall'});
  for(let i=0;i<n;i++){
   const x=q.x+dx/n,z=q.z+dz/n;
   const clearDoor=Math.abs(x-p.x)<=p.half-radius;
   const isInside=inShell(p,x,z);
   const wasInside=inShell(p,q.x,q.z);
   const atDoor=z>=p.door-radius&&z<=p.front+.19;
   const inNativeLip=z>=p.door&&z<=p.front+.31;
   if(isInside){
    if(x<p.x0+p.side+p.wall+radius||x>p.x1-p.side-p.wall-radius||
     z<p.back+.19+p.wall+radius||atDoor&&!clearDoor)return block();
    // Only the front opening may grant entry through the outside wall.
    if(!wasInside&&!(clearDoor&&q.z>=p.door&&q.z<=p.front+.31))return block();
    q={...q,x,z,y:p.y,reason:''};
   }else if(inNativeLip&&clearDoor){
    q={...q,x,z,y:p.y,reason:''};
   }else{
    if(wasInside)return block();
    const next=ordinary(q,dx/n,dz/n);
    if(next.reason||next.drop||next.tunnel)return next;
    q=next;
   }
  }
  return q;
 }
 return {inside,move,limits};
}

function cottageRoomMesh(room){
 const {x0,x1,door,half,x,back,model,y}=room;
 const L=x0+.245,R=x1-.245,N=back+.255,F=door-.044,T=y+(model.form==='canvas'?1.56:1.84);
 const wood=model.trim.map(v=>v/255*.68),plaster=[.65,.55,.42],trim=wood.map(v=>v*.68);
 const v=[];
 const q=(a,n,c,m,side)=>{for(const i of [0,1,2,0,2,3])v.push(...a[i],...c,m,...n);};
 const slices=[];
 const emit=(side,fn)=>{const start=v.length/10;fn();slices.push({side,start,count:v.length/10-start});};
 emit('floor',()=>{
  const rows=Math.ceil((F-N)/.24);
  for(let i=0;i<rows;i++){
   const z=N+(F-N)*i/rows,zz=N+(F-N)*(i+1)/rows,cut=L+(R-L)*(.25+(i*7%9)/17);
   for(const [a,b,j] of [[L,cut,0],[cut,R,1]]){
    const c=wood.map(w=>w*(.82+(i*11+j*3)%16/95));
    q([[a,y,z],[a,y,zz-.007],[b-.004,y,zz-.007],[b-.004,y,z]],[0,1,0],c,5);
   }
  }
  // The same floor reaches the original threshold, with no dangling gap.
  q([[x-half,y,F],[x-half,y,door+.085],[x+half,y,door+.085],[x+half,y,F]],[0,1,0],trim,5);
 });
 const panel=(side,a,b,n,top=T)=>emit(side,()=>{
  const plank=(Y,H,c,m)=>q([[a[0],Y,a[1]],[b[0],Y,b[1]],[b[0],H,b[1]],[a[0],H,a[1]]],n,c,m);
  plank(y,y+.11,trim,5);plank(y+.108,top-.07,plaster,7);plank(top-.071,top,wood,5);
 });
 panel('north',[R,N],[L,N],[0,0,1]);
 panel('west',[L,N],[L,F],[1,0,0]);
 panel('east',[R,F],[R,N],[-1,0,0]);
 panel('south',[L,F],[x-half,F],[0,0,-1]);
 panel('south',[x+half,F],[R,F],[0,0,-1]);
 return {v:new Float32Array(v),slices,L,R,N,F};
}
function cottageCutWall(mesh,eye){
 const [x,,z]=eye,dx=(x-(mesh.L+mesh.R)/2)/(mesh.R-mesh.L),dz=(z-(mesh.N+mesh.F)/2)/(mesh.F-mesh.N);
 return Math.abs(dx)>Math.abs(dz)?dx>0?'east':'west':dz>0?'south':'north';
}
