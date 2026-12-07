// One architecture profile over the original four Castle buffers. All new
// massing sits on proven native stone, never painted blue paving or openings.
function castleExteriorPlan(meta,field){
 if(!meta?.masonry?.screens||meta.masonry.screens.length!==4)return [];
 const native=meta.masonry.screens;
 const doors=[
  // Actual proposed gallery: padded west, east, tower and rear hall volumes.
  [80.4,85.1,-30.1,-27.9],[106.4,111.1,-30.1,-27.9],[93.4,98.1,-30.1,-24.9],
  [80.4,111.1,-32.1,-29.9],
  // The two earlier gates have physically separate lower passages.
  [94.5,97.5,-16,-13],[94,98,5,14]
 ];
 const meets=([x0,x1,z0,z1],[a,b,c,d])=>x0<b&&x1>a&&z0<d&&z1>c;
 const specs=[
  // Each flank rests on the actual dominant stone shoulders; the entire
  // rear and the upper three door approaches remain open between them.
  ['west-turret',[88.5,92.75,-29,-27.5],2.36,'tower'],
  ['east-turret',[99.25,103.5,-29,-27.5],2.36,'tower'],
  // Modest court-side wings stay on the original continuous masonry.
  ['court-facade',[85.5,106.5,-18.5,-17.25],.72,'court'],
  ['court-west',[85,86.5,-20.5,-18.5],.94,'pier'],
  ['court-east',[105.5,107,-20.5,-18.5],.94,'pier'],
  // Modest south shoulders frame the original bridge gate without adding
  // anything over the draw path, beside the moat or on the outer walkway.
  ['south-west',[89,92,11.5,12.5],.34,'cap'],
  ['south-east',[100,103,11.5,12.5],.34,'cap']
 ];
 const plan=specs.flatMap(([id,bounds,rise,kind])=>{
  if(doors.some(v=>meets(v,bounds)))return [];
  const [x0,x1,z0,z1]=bounds, levels=[];
  for(let z=Math.floor(z0*2)/2;z<z1;z+=.5)for(let x=Math.floor(x0*2)/2;x<x1;x+=.5){
   const u=x+.25,v=z+.25,i=Math.floor((u+32)*2),j=Math.floor((v+128)*2);
   if(!native.includes(field.idAt(u,v))||field.feature(i,j)!==3)return [];
   // A deliberately authored vestibule roof may replace a solid proxy.
   // It must opt in with its real measured bearing height, per native cell.
   const roof=field.castleExteriorBase?.(i,j);
   if(!Number.isFinite(roof)&&!field.staticSolid(u,v))return [];
   const y=Number.isFinite(roof)?roof:field.castleWallTop(u,v);
   if(!Number.isFinite(y))return [];
   levels.push(y);
  }
  if(!levels.length||Math.max(...levels)-Math.min(...levels)>.25)return [];
  const base=Math.min(...levels);
  if(!Number.isFinite(base))return [];
  const top=base+rise;
  return [{id,bounds,base,top,kind}];
 });
 // A taller rear is an upper-building overlay, not a terrain step. Verify
 // the wide bearing course against the same modeled gallery roof used by
 // the interior. The ROM-traced tower doorway sets the tower's center axis.
 const west=plan.find(x=>x.id==='west-turret'),east=plan.find(x=>x.id==='east-turret');
 const upper=typeof makeCastleUpper==='function'?makeCastleUpper(meta.terrace,meta.castleFootprints):null;
 const axis=meta.castleFootprints?.upper?.find(d=>d.id===36)?.front?.[0];
 const rear=[80.5,111,-32,-30];
 const anchored=upper&&Number.isFinite(axis)&&upper.top>=4.67&&
  [80.625,85,91,96,103,110.875].every(x=>[-31.875,-31,-30.125].every(z=>upper.occupied(x,z)));
 if(west&&east&&Math.min(west.top,east.top)>=4.80){
  if(anchored){
   plan.push({id:'rear-keep',bounds:rear,base:upper.top+.016,top:upper.top+.98,kind:'keep'});
   const top=upper.top+1.23;
   plan.push({id:'tower-bridge',bounds:[90.90,101.1,-31.79,-27.57],base:upper.top+.10,top,kind:'span'});
   plan.push({id:'tower-crest',bounds:[axis-4.22,axis+4.22,-31.57,-27.70],base:top,top:top+2.25,kind:'tower'});
  }else{
   plan.push({id:'tower-bridge',bounds:[90.9,101.1,-28.93,-27.57],base:4.77,top:5.39,kind:'span'});
   plan.push({id:'tower-crest',bounds:[92.26,99.74,-28.85,-27.65],base:5.39,top:7.12,kind:'tower'});
  }
 }
 return plan;
}
function drawCastleExterior(s,meta,field,put){
 if(!meta?.masonry?.screens?.includes(s.id))return;
 const sx=s.ox,sz=s.oz,pale=[.88,.82,.68],block=[.65,.59,.48],dark=[.52,.47,.40];
 // Clip quads against render-buffer boundaries, not against the building
 // footprint. A face on the border is owned by one side only.
 function emit(points,n,c,mat){
  let poly=points;
  for(const [axis,edge,sign] of [[0,sx,1],[0,sx+32,-1],[2,sz,1],[2,sz+32,-1]]){
   if(!poly.length)return;
   const out=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],t=(a[axis]-edge)*sign,u=(b[axis]-edge)*sign;
    if(t>=0)out.push(a);
    if((t>=0)!==(u>=0)){const f=t/(t-u);out.push(a.map((v,j)=>j===axis?edge:v+(b[j]-v)*f));}
   }
   poly=out;
  }
  if(poly.length<3)return;
  const x=poly.reduce((n,v)=>n+v[0],0)/poly.length,z=poly.reduce((n,v)=>n+v[2],0)/poly.length;
  if(x>=sx+32||z>=sz+32)return;
  for(let i=1;i<poly.length-1;i++){
   const a=poly[0],b=poly[i],c0=poly[i+1],u=b.map((p,z)=>p-a[z]),v=c0.map((p,z)=>p-a[z]);
   if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-9)continue;
   put([a,b,c0,c0],n,c,mat);
  }
 }
 function blockFaces([L,R,N,S],y,t,c,mat=45,roof=true){
  if(t<=y)return;
  emit([[L,y,S],[R,y,S],[R,t,S],[L,t,S]],[0,0,1],c,mat);
  emit([[R,y,N],[L,y,N],[L,t,N],[R,t,N]],[0,0,-1],c,mat);
  emit([[L,y,N],[L,y,S],[L,t,S],[L,t,N]],[-1,0,0],c,mat);
  emit([[R,y,S],[R,y,N],[R,t,N],[R,t,S]],[1,0,0],c,mat);
  if(roof)emit([[L,t,N],[L,t,S],[R,t,S],[R,t,N]],[0,1,0],c,mat);
 }
 const plan=castleExteriorPlan(meta,field);
 for(const {id,bounds,base,top,kind} of plan){
  const [L,R,N,S]=bounds;
  if(R<sx||L>=sx+32||S<sz||N>=sz+32)continue;
  // Join a full section of stone up from the old cap rather than exposing a
  // gap or floating roof. Material is shared with bridge and central gate.
  const roof=top-.13, bevel=[L+.055,R-.055,N+.04,S-.04];
  const toe=kind==='cap'?.10:kind==='pier'?.18:.20;
  blockFaces(bounds,base-.016,base+toe,dark,45,false);
  if(kind==='span'||id==='rear-keep'){const y=base-.016;emit([[L,y,S],[L,y,N],[R,y,N],[R,y,S]],[0,-1,0],dark,46);}
  blockFaces(bevel,base+toe,roof,block,45,false);
  blockFaces(bounds,roof,top,pale,46,true);
  if(['tower','keep','gallery'].includes(kind)){
   const cr=kind==='tower'?.31:kind==='keep'?.24:.17;
   // Simple low source-style coping piers, not oversized crenels or turrets
   // over passages. End spacing is symmetric and uses the same stone kit.
   const len=R-L,n=Math.max(2,Math.round(len/(kind==='gallery'?1.8:1.1)));
   for(let j=0;j<n;j++){
    const a=L+len*(j+.18)/n,b=L+len*(j+.82)/n;
    if(plan.some(v=>v.id!==id&&v.base>=base&&v.base<=top&&v.top>top&&v.bounds[0]<b&&v.bounds[1]>a&&v.bounds[3]>S-.27&&v.bounds[2]<S))continue;
    blockFaces([a,b,S-.27,S-.021],top,top+cr,pale,46);
   }
  }
  if(id==='tower-crest'||id==='rear-keep'){
   // Blind slit recess accents stay attached to the approved upper shell.
   const span=R-L,n=id==='rear-keep'?11:5;
   for(let k=1;k<=n;k++){
    const mid=L+k*span/(n+1),y=top-(id==='rear-keep'?.53:1.09),w=id==='rear-keep'?.134:.185;
    if(plan.some(v=>v.id!==id&&v.bounds[0]<=mid+w&&v.bounds[1]>=mid-w&&v.bounds[3]>=S&&v.base<=y&&v.top>=y))continue;
    emit([[mid-w,y-.25,S-.039],[mid+w,y-.25,S-.039],[mid+w,y+.26,S-.039],[mid-w,y+.26,S-.039]],[0,0,1],dark,46);
   }
  }
 }
}
