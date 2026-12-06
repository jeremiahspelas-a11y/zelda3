 /* Both Annex interfaces are height-constrained by their neighbors. */
 function annexHeight(x,z){
  const Z=z-32;
  let y=0;
  for(const g of ANNEX_MODULE.platforms){
   const P=g.polygon;
   let inside=false,dist=Infinity;
   for(let a=0,b=P.length-1;a<P.length;b=a++){
    const [X,Z0]=P[a],[U,V]=P[b],dx=U-X,dz=V-Z0;
    if((Z0>Z)!==(V>Z)&&x<dx*(Z-Z0)/(V-Z0)+X)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-X)*dx+(Z-Z0)*dz)/(dx*dx+dz*dz)));
    dist=Math.min(dist,Math.hypot(x-X-t*dx,Z-Z0-t*dz));
   }
   y=Math.max(y,g.raise*(inside?1:1-smooth(dist/g.blend)));
  }
  // The original north trail winds between the Library and eastern plateau.
  // Keep its center at the village grade; the grassy shoulders blend to the terraces.
  const channel=23.58+Math.max(0,Math.min(Z,12))*.087;
  const hollow=(1-smooth((Math.abs(x-channel)-.66)/1.40))*(1-smooth((Z-9.1)/4.05));
  y*=1-hollow;
  // At x=0, use exactly the Maze edge profile, including the z=61 ramp.
  const west=1-smooth(x/2.35),neighbor=1.16*smooth((Math.abs(z-61)-1.10)/1.5);
  y+=(neighbor-y)*west;
  // Blend to the existing village terrain, not a newly flattened north border.
  if(Z<1.25){
   const north=1-smooth(Z/1.25),limit=Math.max(.02,Math.min(31.78,x));
   const base=walkWorld.height(limit,31.78)??0;
   y+=(base-y)*north;
  }
  return y;
 }
 function annexArchitecture(s,v,put,box){
  if(s.id!==40&&s.id!==41)return;
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),shade=(c,m)=>c.map(x=>x*m);
  const tri=(q,n,c,k=0)=>{for(const p of q)v.push(...p,...c,k,...n);};
  const local=(x,z)=>[s.ox+x,s.oz+z];
  const houses=s.id===40?[ANNEX_MODULE.mazeBuilding]:ANNEX_MODULE.buildings;
  for(const g of houses){
   const [L,T,R,B]=g.bbox,[lx,t]=local(L,T),[rx,b]=local(R,B),[door,zFront]=local(...g.door);
   const west=g.seam==='west',east=g.seam==='east';
   const x=lx+(west?0:.22),u=rx-(east?0:.22),z=t+.28,w=zFront,base=g.floor;
   const e=base+1.89,peak=base+g.height+.57,m=(t+b)*.5;
   const plaster=rgb(g.plaster),roof=rgb(g.roof),beam=rgb('#674b37'),stone=rgb('#a6997e'),inside=rgb('#493729');
   // Ground-contact foundation reaches underneath the entire fitted building.
   const terrain=Math.min(base,areaHeight(s,x,w),areaHeight(s,u,w),areaHeight(s,x,z),areaHeight(s,u,z));
   box(x,z,u-x,w-z,.24+base-terrain,stone,terrain-.03);
   // Divide the facade at the extracted door anchor, rather than drawing a door at center.
   const width=.43;
   for(const [a,c] of [[x,door-width],[door+width,u]])if(c>a)box(a,w-.17,c-a,.17,1.60,plaster,base+.15);
   box(x,z,u-x,.17,e-base,plaster,base);
   if(!west)box(x,z,.17,w-z,e-base,plaster,base);
   if(!east)box(u-.17,z,.17,w-z,e-base,plaster,base);
   box(x,w-.17,u-x,.17,e-base-1.39,plaster,base+1.39);
   box(door-width-.06,w-.14,.091,.19,1.46,beam,base);
   box(door+width-.026,w-.14,.091,.19,1.46,beam,base);
   box(door-width-.07,w-.10,2*width+.14,.18,.128,beam,base+1.34);
   box(door-width+.045,w-.106,2*width-.09,.07,1.33,inside,base);
   box(door-width-.12,w+.013,2*width+.24,.20,.09,stone,base-.045);
   box(door+.29,w-.023,.039,.04,.063,rgb('#baa278'),base+.61);
   for(const X of [x+.22,u-.29])if(Math.abs(X-door)>.65)box(X,z+.005,.084,w-z+.025,e-base-.13,beam,base+.12);
   box(x,z+.001,u-x,w-z,.094,beam,e-.13);
   const ox=lx,ou=rx,eaveFront=w+.19;
   put([[ox,e,t],[ox,peak,m],[ou,peak,m],[ou,e,t]],[0,.84,-.542],shade(roof,.79),3.25);
   put([[ox,peak,m],[ox,e,eaveFront],[ou,e,eaveFront],[ou,peak,m]],[0,.84,.542],roof,3.25);
   // Continue the canopy, wall plate, bands and ridge through x=0 without overlapping a gable.
   if(!west)tri([[x,e,t],[x,e,eaveFront],[x,peak,m]],[-1,0,0],plaster);
   if(!east)tri([[u,e,eaveFront],[u,e,t],[u,peak,m]],[1,0,0],plaster);
   box(ox,m-.045,ou-ox,.09,.074,shade(roof,.79),peak-.018);
   for(const X of [door-1.24,door+1.22])if(X-.26>x&&X+.26<u){
    box(X-.24,w-.018,.48,.069,.44,beam,base+.73);
    box(X-.184,w+.047,.368,.017,.328,rgb('#697766'),base+.79);
    box(X-.023,w+.055,.046,.024,.35,beam,base+.78);
    box(X-.189,w+.053,.38,.025,.041,beam,base+.941);
   }
   if(g.sign==='book' || g.sign==='game'){
    box(door-.245,w+.04,.49,.07,.27,beam,base+1.52);
    const c=rgb(g.sign==='book'?'#e1cf9e':'#cda46d');
    if(g.sign==='book'){
     for(const d of [-1,1]){
      const outer=door+d*.16;
      put([[door,base+1.575,w+.12],[outer,base+1.637,w+.12],[outer,base+1.755,w+.12],[door,base+1.701,w+.12]],[0,0,1],c);
     }
    }else{
     box(door-.141,w+.108,.28,.03,.118,c,base+1.57);
     box(door-.13,w+.126,.258,.038,.047,shade(c,1.14),base+1.677);
    }
   }
  }
  if(s.id!==41)return;
  // Original library and game steps. Visual treads sample the same grade that carries Link.
  for(const [X,Z,W,D] of ANNEX_MODULE.stairs){
   const [x,z]=local(X,Z);
   for(let j=0;j<10;j++){
    const Z=z+(j+.36)*D/10,Y=Math.min(areaHeight(s,x-W*.31,Z),areaHeight(s,x+W*.31,Z));
    box(x-W*.5,Z,W,.105,.066,rgb(j%2?'#91785b':'#a38a6c'),Y-.022);
   }
  }
 }
