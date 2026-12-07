// Reconstruction behind the three native raised landings, not transplanted
// dungeon rooms. A single half-unit layout drives both rendering and collision.
function makeCastleUpper(terrace,footprint=null){
 if(!terrace?.landings)return null;
 const y=terrace.height,top=y+2.75,ceiling=y+2.31,rim=.18;
 const doors=terrace.landings.map(d=>{const [x,z]=d.foot;const [X,Z]=footprint?.upper.find(v=>v.id===d.id)?.front??[x,Math.round((z-.75)*2)/2];return {id:d.id,x:X,z:Z};});
 const regions=[[80.5,111,-32,-30],[80.5,85,-30,-28],[106.5,111,-30,-28],[93.5,98,-30,-25]];
 const occupied=(x,z)=>regions.some(([l,r,n,s])=>x>=l&&x<r&&z>=n&&z<s);
 function blocked(x,z){
  if(!occupied(x,z))return null;
  if(!occupied(x-rim,z)||!occupied(x+rim,z)||!occupied(x,z-rim))return true;
  if(!occupied(x,z+rim))return !doors.some(d=>Math.abs(d.x-x)<=.74&&Math.abs(d.z-z)<=rim+.001);
  return false;
 }
 const camera=(x,z,h)=>!occupied(x,z)?null:h>=top+.15?false:blocked(x,z)||h<y-.015||h>=ceiling-.035;
 function draw(s,put){
  if(s.id!==27&&s.id!==28)return;
  const body=[.59,.53,.43],inside=[.58,.48,.35],light=[.84,.76,.60],floor=[.29,.44,.47],roof=[.58,.57,.46];
  function face(a,b,c,d,n,color,mat){put([a,b,c,d],n,color,mat);}
  function box(l,r,n,s,b,t,color,mat=46){
   if(r<=l||s<=n||t<=b)return;
   const A=[l,b,n],B=[r,b,n],C=[r,b,s],D=[l,b,s],E=[l,t,n],F=[r,t,n],G=[r,t,s],H=[l,t,s];
   face(A,D,H,E,[-1,0,0],color,mat);face(C,B,F,G,[1,0,0],color,mat);
   face(B,A,E,F,[0,0,-1],color,mat);face(D,C,G,H,[0,0,1],color,mat);
   face(E,H,G,F,[0,1,0],color,mat);face(B,C,D,A,[0,-1,0],color,mat);
  }
  const split=(l,r,fn)=>{
   l=Math.max(l,s.ox);r=Math.min(r,s.ox+32);if(r>l)fn(l,r);
  };
  // Slabs share exactly the same recorded y and seam x=96. North corridor
  // meets all rooms without a lip, double wall or change of scene.
  for(const [L,R,n,z] of regions)split(L,R,(l,r)=>{
   box(l,r,n,z,y-.16,y,floor,49);
   box(l,r,n,z,ceiling,top,roof);
  });
  // Build wall thickness only at exterior edges of the union. Match the
  // physical setback in blocked(); real door arches replace wall intervals.
  for(const [L,R,n,z] of regions){
   for(let x=L;x<R;x+=.5)split(x,x+.5,(l,r)=>{
    const u=x+.25;
    if(!occupied(u,n-.01))box(l,r,n,n+rim,y,ceiling,inside);
    if(!occupied(u,z+.01)){
     const d=doors.find(d=>Math.abs(d.z-z)<.001&&x<d.x+.74&&x+.5>d.x-.74);
     if(!d)box(l,r,z-rim,z,y,ceiling,body);
     else{box(l,Math.min(r,d.x-.74),z-rim,z,y,ceiling,body);
          box(Math.max(l,d.x+.74),r,z-rim,z,y,ceiling,body);}
    }
   });
   for(let q=n;q<z;q+=.5){
    if(!occupied(L-.01,q+.25))split(L,L+rim,(l,r)=>box(l,r,q,q+.5,y,ceiling,inside));
    if(!occupied(R+.01,q+.25))split(R-rim,R,(l,r)=>box(l,r,q,q+.5,y,ceiling,inside));
   }
  }
  for(const d of doors){
   if(d.x<s.ox||d.x>=s.ox+32)continue;
   const {x,z}=d,h=y+1.60,arch=.37,w=.74;
   for(const sign of [-1,1]){
    const u=x+sign*.84;
    box(u-.11,u+.11,z-.20,z+.11,y,h+.03,light);
    box(u-.125,u+.125,z-.23,z+.14,y,y+.14,light);
    box(u-.12,u+.12,z-.23,z+.13,h-.13,h+.045,light);
   }
   for(let k=0;k<16;k++){
    const a=k*Math.PI/16,b=(k+1)*Math.PI/16,m=(a+b)/2;
    const P=(v,r,t,Z)=>[x+Math.cos(v)*r,h+Math.sin(v)*t,Z];
    const I=(v,Z)=>P(v,w,arch,Z),O=v=>P(v,w+.19,arch+.14,z+.106);
    const a0=I(a,z+.106), b0=I(b,z+.106),A=O(a),B=O(b);
    face(a0,A,B,b0,[0,0,1],light.map(v=>v*(k%2?.96:1)),46);
    face(A,[A[0],ceiling,A[2]],[B[0],ceiling,B[2]],B,[0,0,1],body,46);
    const n=[-.4*Math.cos(m),-Math.sin(m),0],len=Math.hypot(...n);
    face(I(a,z-rim),a0,b0,I(b,z-rim),n.map(v=>v/len),inside,46);
   }
   // Lintel is capped by a narrow weathered band, not a painted black door.
   box(x-1.02,x+1.02,z-.21,z+.13,ceiling-.09,ceiling+.07,light);
   for(const dx of [-1.24,1.24]){
    const u=x+dx;
    box(u-.065,u+.065,z-.36,z-.19,y+1.06,y+1.17,[.22,.19,.16],48);
    box(u-.036,u+.036,z-.39,z-.23,y+1.16,y+1.31,[.99,.60,.23],50);
   }
  }
 }
 return {y,ceiling,top,doors,occupied,blocked,camera,draw};
}
