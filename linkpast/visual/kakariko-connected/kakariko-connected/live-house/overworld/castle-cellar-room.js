// Hyrule Castle Secret Cellar. ROM room 0x55; source y is converted to world z.
// Layer1 supplies fixtures, the wet stair and chest plinth. The merged collision
// sheet is the authority for the walkable outline. No projected wall pixels are
// printed onto the floor. Vertical dimensions are 3D reconstruction choices.
const castleCellar85=(()=>{
 const W=64, CELL=.5, H=2.8;
 // Native view quadrants sit 16 blank map rows apart. The previous build
 // filled that padding with hallway. Preserve the two threshold half-tiles.
 const SKIP=16, SEAM=25;
 function compactGrid(native){
  const grid=new Uint8Array(W*W).fill(1);
  for(let j=0;j<W-SKIP;j++){const from=j+(j>=SEAM?SKIP:0);grid.set(native.subarray(from*W,(from+1)*W),j*W);}
  return grid;
 }
 const projectZ=(oz,z)=>z-((z-oz)>=41*CELL?SKIP*CELL:0);
 const sourceZ=(oz,z)=>z+((z-oz)>=SEAM*CELL?SKIP*CELL:0);
 const roots=[[52,20],[15,44]], hardcodes=new Set([1,2,3,4,8,11,32,38,39,67,70,...Array.from({length:16},(_,i)=>80+i),...Array.from({length:14},(_,i)=>176+i)]);
 const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
 const tile=(s,i,j)=>i>=0&&j>=0&&i<W&&j<W?s.grid[j*W+i]:1;
 const pass=k=>!hardcodes.has(k)&&!(k>=108&&k<=121);
 // Native entity stamps block the player, not architectural volumes.
 const furniture=(i,j,k)=>(k===0x58&&i>=48&&i<=49&&j>=28&&j<=29)||
   ((k===0x70||k===0x71)&&i>=51&&i<=52&&j>=33&&j<=36);
 const daisEdge=(i,j,k)=>k===2&&i>=44&&i<=53&&j>=26&&j<=32;
 const cache=new WeakMap(), architectureCache=new WeakMap();
 function footprint(s,architecture=false){
  const memo=architecture?architectureCache:cache;
  if(memo.has(s.grid))return memo.get(s.grid);
  const cells=new Uint8Array(W*W),queue=[roots[0]];
  cells[20*W+52]=1;
  for(let n=0;n<queue.length;n++){
   const [i,j]=queue[n];
   for(const [dx,dz] of dirs){
    const I=i+dx,J=j+dz,key=J*W+I;
    const code=tile(s,I,J);
    if((!pass(code)&&!(architecture&&(furniture(I,J,code)||daisEdge(I,J,code))))||cells[key])continue;
    cells[key]=1;queue.push([I,J]);
   }
  }
  memo.set(s.grid,cells);return cells;
 }
 const belongs=(s,i,j,architecture=false)=>i>=0&&j>=0&&i<W&&j<W&&!!footprint(s,architecture)[j*W+i];
 const architectural=(s,i,j)=>belongs(s,i,j,true);
 const pots=s=>[49,51].map(j=>({source:[51,j],x:s.ox+52*CELL,z:projectZ(s.oz,s.oz+(j+1)*CELL),radius:.33}));
 const sat=(v)=>Math.min(1,Math.max(0,v));
 function floorAt(s,x,z){
  const u=(x-s.ox)/CELL,v=(sourceZ(s.oz,z)-s.oz)/CELL;
  // Main wet access stair. Four physical treads go DOWN when entering from
  // the south doorway. Gradual foot target prevents a visible snap on steps.
  const south=.48*sat((v-53)/2);
  // The full south vestibule is the stair landing, not a second floating mesh.
  if(v>=53&&u<23)return south;
  // Green chest platform + short single axial access stair recorded as 0x22.
  if(u>=44&&u<53.999&&v>=42&&v<49){
   if(v<47)return .39;
   if(u>=46&&u<50)return .39*sat((49-v)/2);
  }
  return 0;
 }
 const rgb=(r,g,b)=>[r/255,g/255,b/255];
 const pal={stone:[rgb(33,57,74),rgb(41,66,82),rgb(57,82,99)],
  grout:rgb(24,24,41),wall:[rgb(57,49,90),rgb(82,74,123),rgb(115,107,148)],
  water:rgb(24,27,37),foam:rgb(48,58,82),green:rgb(41,107,41),band:rgb(82,49,33),
  iron:rgb(49,49,49),oak:rgb(132,66,66),woodHi:rgb(198,107,107),gold:rgb(222,181,41),
  white:rgb(239,198,105),flame:rgb(239,123,48),clay:rgb(173,123,82),clayDark:rgb(123,74,74)};
 const scale=(c,s)=>c.map(k=>Math.min(1,k*s));
 const noise=(i,j,k=0)=>.5+.5*Math.sin(i*23.979+j*71.27+k*17.31);
 function emit(s,v,put,box){
  const X=i=>s.ox+i*CELL,Z=j=>s.oz+j*CELL,NZ=j=>projectZ(s.oz,Z(j));
  const flat=(x,z,a,b,y,c,k=0)=>put([[x,y,z],[x,y,b],[a,y,b],[a,y,z]],[0,1,0],c,k);
  const apron=(i,j)=>i>=44&&i<54&&j>=42-SKIP&&j<47-SKIP;
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
   if(!architectural(s,i,j))continue;
   const x=X(i),z=Z(j),code=tile(s,i,j),y=floorAt(s,x+.25,z+.25);
   const plinth=daisEdge(i,j,code),green=apron(i,j)&&!plinth,water=code===9,con=code===0x84,tread=code===0x3d||code===0x22;
   const edges=dirs.map(([di,dj])=>!architectural(s,i+di,j+dj));
   const face=(dx,dz,a,b,y0,y1,color,k=7)=>{
    const ridge=(dx>0?x+.5:dx<0?x:z+(dz>0?.5:0));
    if(dx){
     const A=[ridge,y0,z+a],B=[ridge,y0,z+b],C=[ridge,y1,z+b],D=[ridge,y1,z+a];
     put(dx>0?[A,B,C,D]:[A,D,C,B],[-dx,0,0],color,k);
    }else{
     const A=[x+a,y0,ridge],B=[x+b,y0,ridge],C=[x+b,y1,ridge],D=[x+a,y1,ridge];
     put(dz>0?[A,D,C,B]:[A,B,C,D],[0,0,-dz],color,k);
    }
   };
   if(water){
    flat(x,z,x+.5,z+.5,y-.045,pal.water,12);
    if((i+j*3)%7===0)flat(x+.08,z+.19,x+.42,z+.205,y-.043,pal.foam);
   }else if(plinth){
    box(x,z,.5,.5,.44,pal.wall[2],-.05);
   }else if(green||tread){
    const set=green?pal.green:pal.wall[2], units=tread?2:1;
    for(let t=0;t<units;t++){
     const a=z+t*.5/units,b=a+.5/units,yy=floorAt(s,x+.25,(a+b)*.5);
     box(x,a,.5,b-a,yy+.055,scale(set,.85+noise(i,j,t)*.22),-.055);
    }
   }else{
    flat(x,z,x+.5,z+.5,y-.033,pal.grout);
    const mid=.21+noise(i,j)*.1;
    for(const [a,b,c,d,k] of [[.014,.013,.486,mid-.008,0],[.014,mid+.008,.486,.486,1]]){
     const tone=pal.stone[(i*3+j*5+k)%pal.stone.length];
     flat(x+a,z+b,x+c,z+d,y-.026,scale(tone,(con?.83:.9)+noise(i,j,k)*.20),7);
    }
   }
   for(let d=0;d<4;d++){
    const [dx,dz]=dirs[d];
    if(!edges[d]){
     const other=tile(s,i+dx,j+dz);
     if(water&&other!==9)face(dx,dz,0,.5,y-.048,y-.005,pal.band);
     continue;
    }
    // One uninterrupted opaque panel under the coursed surface. Tie
    // its top to both true vault corners, including beside raised landings.
    const axis=dx?i+(dx>0?1:0):j+(dz>0?1:0);
    const A=dx?[X(axis),y-.09,z]:[x,y-.09,Z(axis)];
    const B=dx?[X(axis),y-.09,z+.5]:[x+.5,y-.09,Z(axis)];
    const C=dx?[B[0],roofHeight(s,axis,j+1)+.045,B[2]]:[B[0],roofHeight(s,i+1,axis)+.045,B[2]];
    const D=dx?[A[0],roofHeight(s,axis,j)+.045,A[2]]:[A[0],roofHeight(s,i,axis)+.045,A[2]];
    const order=dx?dx>0:dz<0,n=dx?[-dx,0,0]:[0,0,-dz];
    put(order?[A,B,C,D]:[A,D,C,B],n,pal.wall[1],193);
    const thick=.105;
    if(dx)box(x+(dx>0?.5:-thick),z,thick,.5,.10,pal.wall[1],y+H-.1);
    else box(x,z+(dz>0?.5:-thick),.5,thick,.10,pal.wall[1],y+H-.1);
   }
  }
  const torch=(u,v,n)=>{
   const x=X(u),z=NZ(v),h=1.64,depth=.16;
   // Orient each bracket off the north or south stone face.
   box(x-.18,z-(n>0?0:depth),.36,depth,.38,pal.oak,h-.16);
   box(x-.19,z-(n>0?0:depth+.03),.38,depth+.03,.078,pal.gold,h+.21);
   box(x-.11,z+n*.11-.08,.22,.16,.11,pal.iron,h+.29);
   const flameZ=z+n*.12, a=[x-.11,h+.38,flameZ],b=[x+.11,h+.38,flameZ],p=[x+.035,h+.65,flameZ];
   put([a,b,p,a],[0,0,1],pal.flame);
   put([b,a,p,b],[0,0,-1],pal.flame);
   const c=[x,h+.4,flameZ-.10],d=[x,h+.4,flameZ+.10];
   put([c,d,p,c],[-1,0,0],pal.white);
   put([d,c,p,d],[1,0,0],pal.white);
  };
  // ROM 55/56 wall torches; their sprite footprints identify wall bay; use its actual 3D wall surface.
  for(const u of [28,40])torch(u,14,1);
  for(const u of [28,40])torch(u,18,-1);
  for(const u of [13,17])torch(u,24,-1);
  for(const u of [13,19,49])torch(u,42,1);
  // One shared masonry threshold, not an extra gallery. Keep the full
  // capsule opening between the physical jambs and cap it with a lintel.
  for(const side of [0,1]){
   const edge=X(side?17:15),heel=side?edge:edge-.13;
   box(heel,Z(SEAM)-.48,.13,.96,2.32,pal.wall[2],0);
   box(heel+(side?0:-.04),Z(SEAM)-.5,.17,1, .10,pal.wall[1],2.24);
  }
  box(X(15)-.13,Z(SEAM)-.44,1.26,.88,.24,pal.wall[2],2.34);
  // ROM 22 thin rails, across the south vestibule; leave stair mouth clear.
  for(const [a,b] of [[9,14],[18,22]]){
   const x=X(a),z=NZ(56.02),len=(b-a)*.5;
   box(x,z,len,.08,.085,pal.wall[2],1.00);
   for(const dx of [0,len-.095])box(x+dx,z-.02,.095,.12,.56,pal.wall[1],.48);
  }
  // ROM F99 (48,44) sits on the DC green stone chest dais.
  const chestX=X(48),chestZ=NZ(44),chestY=.39;
  box(chestX+.08,chestZ+.13,.84,.66,.38,pal.oak,chestY);
  box(chestX+.055,chestZ+.105,.89,.71,.12,pal.woodHi,chestY+.35);
  for(const dx of [.14,.72])box(chestX+dx,chestZ+.096,.11,.72,.40,pal.gold,chestY+.02);
  box(chestX+.42,chestZ+.78,.16,.045,.16,pal.gold,chestY+.23);
  // ROM FAF pots, preserving the exact blocked footprints and their spacing.
  for(const {x,z,source:[,j]} of pots(s)){
   const rings=[[0,.17],[.09,.27],[.25,.33],[.43,.24],[.53,.20],[.58,.23]];
   for(let r=0;r<rings.length-1;r++)for(let a=0;a<10;a++){
    const V=(k,i)=>{const [y,R]=rings[k],ang=i*Math.PI*.2;return [x+R*Math.cos(ang),y,z+R*Math.sin(ang)];};
    const ang=(a+.5)*Math.PI*.2;
    put([V(r,a+1),V(r,a),V(r+1,a),V(r+1,a+1)],[Math.cos(ang),.12,Math.sin(ang)],r>=4?pal.clayDark:scale(pal.clay,.84+noise(a,r,j)*.22));
   }
   for(let a=0;a<10;a++){
    const V=(R,k,y=.58)=>{const ang=k*Math.PI*.2;return [x+R*Math.cos(ang),y,z+R*Math.sin(ang)];};
    put([V(.23,a+1),V(.23,a),V(.17,a),V(.17,a+1)],[0,1,0],pal.clay);
    put([V(.17,a+1,.49),V(.17,a,.49),[x,.49,z],[x,.49,z]],[0,1,0],pal.grout);
   }
  }
 }
 const shaft=(i,j)=>i>=52&&i<54&&j>=19&&j<21;
 function roofHeight(s,u,w){
  // Rounded vault shoulders rise toward the center of each real plan span.
  // Use corner samples so adjacent roof pieces share the exact same vertices.
  const open=(a,b)=>architectural(s,Math.floor(a),Math.floor(b));
  let reach=0;
  for(const d of [.25,.60,1.0,1.50,2.0])if([[d,0],[-d,0],[0,d],[0,-d]].every(([du,dw])=>open(u+du,w+dw)))reach=d;
  const x=s.ox+u*CELL,z=s.oz+w*CELL, rise=.51*Math.sin(Math.min(1,reach/2)*Math.PI/2);
  return H+rise+Math.max(0,floorAt(s,x,z)-.02);
 }
 function emitCeiling(s,put){
  const point=(i,j,offset=0)=>[s.ox+i*CELL,roofHeight(s,i,j)+offset,s.oz+j*CELL];
  function surface(p,c){
   const u=p[1].map((x,i)=>x-p[0][i]),v=p[2].map((x,i)=>x-p[0][i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;
   put(p,n.map(i=>i/len),c,194);
  }
  for(let j=0;j<W-SKIP;j++)for(let i=0;i<W;i++){
   if(!architectural(s,i,j)||shaft(i,j))continue;
   const ij=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
   const lo=ij.map(([x,z])=>point(x,z)),hi=ij.map(([x,z])=>point(x,z,.20));
   const stone=pal.wall[(i+j)%5===0?1:0], tint=.83+noise(i,j,8)*.28;
   surface(lo,scale(stone,tint));
   surface([...hi].reverse(),scale(stone,tint*.9));
   // Seal outer edges, and leave the drop mouth open while lining its shaft.
   for(let k=0;k<4;k++){
    const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][k], next=(k+1)%4;
    const hatch=shaft(i+dx,j+dz);
    if(!hatch&&architectural(s,i+dx,j+dz))continue;
    const h=hatch?.86:.20;
    surface([lo[next],lo[k],point(...ij[k],h),point(...ij[next],h)],scale(stone,hatch?.71:.9));
   }
  }
 }
 function showCeiling(s,eye){
  return !!eye&&Number.isFinite(eye.y)&&eye.y<2.56+(Number.isFinite(eye.x)&&Number.isFinite(eye.z)?floorAt(s,eye.x,eye.z):0);
 }
 return {compactGrid,projectZ,sourceZ,footprint,belongs,architectural,floorAt,pots,emit,emitCeiling,showCeiling};
})();
