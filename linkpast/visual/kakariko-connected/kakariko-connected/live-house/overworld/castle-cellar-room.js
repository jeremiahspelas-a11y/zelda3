// Hyrule Castle Secret Cellar. ROM room 0x55; source y is converted to world z.
// Layer1 supplies fixtures, the wet stair and chest plinth. The merged collision
// sheet is the authority for the walkable outline. No projected wall pixels are
// printed onto the floor. Vertical dimensions are 3D reconstruction choices.
const castleCellar85=(()=>{
 const W=64, CELL=.5, H=2.8;
 const roots=[[52,20],[15,60]], hardcodes=new Set([1,2,3,4,8,11,32,38,39,67,70,...Array.from({length:16},(_,i)=>80+i),...Array.from({length:14},(_,i)=>176+i)]);
 const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
 const tile=(s,i,j)=>i>=0&&j>=0&&i<W&&j<W?s.grid[j*W+i]:1;
 const pass=k=>!hardcodes.has(k)&&!(k>=108&&k<=121);
 const cache=new WeakMap();
 function footprint(s){
  if(cache.has(s.grid))return cache.get(s.grid);
  const cells=new Uint8Array(W*W),queue=[roots[0]];
  cells[20*W+52]=1;
  for(let n=0;n<queue.length;n++){
   const [i,j]=queue[n];
   for(const [dx,dz] of dirs){
    const I=i+dx,J=j+dz,key=J*W+I;
    if(!pass(tile(s,I,J))||cells[key])continue;
    cells[key]=1;queue.push([I,J]);
   }
  }
  cache.set(s.grid,cells);return cells;
 }
 const belongs=(s,i,j)=>i>=0&&j>=0&&i<W&&j<W&&!!footprint(s)[j*W+i];
 const sat=(v)=>Math.min(1,Math.max(0,v));
 function floorAt(s,x,z){
  const u=(x-s.ox)/CELL,v=(z-s.oz)/CELL;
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
  const X=i=>s.ox+i*CELL,Z=j=>s.oz+j*CELL;
  const flat=(x,z,a,b,y,c,k=0)=>put([[x,y,z],[x,y,b],[a,y,b],[a,y,z]],[0,1,0],c,k);
  const apron=(i,j)=>i>=44&&i<54&&j>=42&&j<47;
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
   if(!belongs(s,i,j))continue;
   const x=X(i),z=Z(j),code=tile(s,i,j),y=floorAt(s,x+.25,z+.25);
   const green=apron(i,j),water=code===9,con=code===0x84,tread=code===0x3d||code===0x22;
   const edges=dirs.map(([di,dj])=>!belongs(s,i+di,j+dj));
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
    // Deterministic two-part ashlar courses, cap and rebuilt horizontal seams.
    // Room collision and the wall facing share exactly the same cell boundary.
    for(let r=0;r<7;r++){
     const lo=y+r*.37,hi=Math.min(y+H,lo+.349);
     const wedge=.19+noise(i+(dx!==0?d:0),j,r)*.12;
     face(dx,dz,0,.5,lo,lo+.025,pal.grout);
     for(const [a,b,k] of [[.008,wedge-.006,0],[wedge+.006,.492,1]])
      face(dx,dz,a,b,lo+.025,hi,scale(pal.wall[r===0?2:((i+j+r+k)%5===0?0:1)],.88+noise(i,j,r+k)*.24));
    }
    face(dx,dz,0,.5,y+2.57,y+H,pal.wall[2]);
    const thick=.105;
    if(dx)box(x+(dx>0?.5:-thick),z,thick,.5,.10,pal.wall[1],y+H-.1);
    else box(x,z+(dz>0?.5:-thick),.5,thick,.10,pal.wall[1],y+H-.1);
   }
  }
  const torch=(u,v,n)=>{
   const x=X(u),z=Z(v),h=1.64,depth=.16;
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
  // ROM 22 thin rails, across the south vestibule; leave stair mouth clear.
  for(const [a,b] of [[9,14],[18,22]]){
   const x=X(a),z=Z(56.02),len=(b-a)*.5;
   box(x,z,len,.08,.085,pal.wall[2],1.00);
   for(const dx of [0,len-.095])box(x+dx,z-.02,.095,.12,.56,pal.wall[1],.48);
  }
  // ROM F99 (48,44) sits on the DC green stone chest dais.
  const chestX=X(48),chestZ=Z(44),chestY=.39;
  box(chestX+.08,chestZ+.13,.84,.66,.38,pal.oak,chestY);
  box(chestX+.055,chestZ+.105,.89,.71,.12,pal.woodHi,chestY+.35);
  for(const dx of [.14,.72])box(chestX+dx,chestZ+.096,.11,.72,.40,pal.gold,chestY+.02);
  box(chestX+.42,chestZ+.78,.16,.045,.16,pal.gold,chestY+.23);
  // ROM FAF pots, preserving the exact blocked footprints and their spacing.
  for(const j of [49,51]){
   const x=X(52),z=Z(j+1),rings=[[0,.17],[.09,.27],[.25,.33],[.43,.24],[.53,.20],[.58,.23]];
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
 return {footprint,belongs,floorAt,emit};
})();
