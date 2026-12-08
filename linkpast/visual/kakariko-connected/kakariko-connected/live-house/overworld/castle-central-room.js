// ROM room 97, from the inside edge of each wall base in the local 512px room
// image. Coordinates refer to actual floor contacts, not wall/cornice tops.
const CENTRAL_FLOOR_RING=[[72,192],[152,192],[152,120],[360,120],[360,192],[440,192],[440,300],
 [412,328],[328,328],[328,440],[264,440],[264,512],[248,512],[248,440],[184,440],[184,328],[100,328],[72,300]];
const CENTRAL_HALL_FIXTURES={plinths:[104,136,168,344,376,408],statues:[232,280]};
function centralHallFloor(s,x,z){
 const X=(x-s.ox)*16,Z=(z-s.oz)*16;
 let hit=false;
 for(let i=0,j=CENTRAL_FLOOR_RING.length-1;i<CENTRAL_FLOOR_RING.length;j=i++){
  const [a,b]=CENTRAL_FLOOR_RING[i],[c,d]=CENTRAL_FLOOR_RING[j];
  if((b>Z)!==(d>Z)&&X<(c-a)*(Z-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
function emitCastleCentralHall(s,put){
 const at=(px,y,pz)=>[s.ox+px/16,y,s.oz+pz/16];
 const slate=[.218,.338,.361],stone=[.365,.331,.243],trim=[.485,.405,.278],base=[.30,.249,.176];
 const brass=[.59,.46,.225],bronze=[.44,.315,.19],dark=[.142,.134,.102],sill=[.35,.318,.248];
 const q=(p,n,c,k=193)=>put(p.map(a=>at(...a)),n,c,k);
 const deck=(x,z,r,f,y,c,k=192)=>q([[x,y,z],[x,y,f],[r,y,f],[r,y,z]],[0,1,0],c,k);
 function block(x,z,r,f,lo,hi,c,k=45){
  deck(x,z,r,f,hi,c,k);
  q([[x,lo,z],[x,hi,z],[r,hi,z],[r,lo,z]],[0,0,-1],c,k);
  q([[r,lo,f],[r,hi,f],[x,hi,f],[x,lo,f]],[0,0,1],c,k);
  q([[x,lo,f],[x,hi,f],[x,hi,z],[x,lo,z]],[-1,0,0],c,k);
  q([[r,lo,z],[r,hi,z],[r,hi,f],[r,lo,f]],[1,0,0],c,k);
 }
 // Apparent 2.5D molding width is not floor depth. Fill the traced interior.
 [[152,120,360,192],[72,192,440,300],[184,300,328,440],[248,440,264,512]].forEach(a=>deck(...a,-.018,slate));
 deck(100,300,184,328,-.018,slate);deck(328,300,412,328,-.018,slate);
 q([[72,-.018,300],[100,-.018,328],[100,-.018,300],[100,-.018,300]],[0,1,0],slate,192);
 q([[412,-.018,300],[412,-.018,328],[440,-.018,300],[440,-.018,300]],[0,1,0],slate,192);
 // Stone walls, continuous plinth and lighter return/coping.
 function wall(a,b,lo=.0,hi=2.55,c=stone,th=7){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const V=([x,z],y,t=0)=>[x+nx*t,y,z+nz*t];
  q([V(a,lo),V(b,lo),V(b,hi),V(a,hi)],[nx,0,nz],c);
  q([V(b,lo,-th),V(a,lo,-th),V(a,hi,-th),V(b,hi,-th)],[-nx,0,-nz],c);
  q([V(a,hi,-th),V(a,hi),V(b,hi),V(b,hi,-th)],[0,1,0],c);
  for(const [p,sign] of [[a,-1],[b,1]])q([V(p,lo),V(p,hi),V(p,hi,-th),V(p,lo,-th)],[sign*dx/len,0,sign*dz/len],c);
 }
 function segment(a,b){
  wall(a,b);wall(a,b,0,.19,base,8);wall(a,b,2.53,2.68,trim,9);
 }
 function upperArch(a,b,darkDoor=false,low=1.76){
  const nx=b[0]-a[0],nz=b[1]-a[1],center=t=>[a[0]+nx*t,a[1]+nz*t];
  const lintel=t=>low+.28*Math.sin(Math.PI*t)**.63;
  if(darkDoor)wall(a,b,0,2.19,dark,3.5);
  for(let j=0;j<12;j++){
   const x=j/12,y=(j+1)/12;
   wall(center(x),center(y),(lintel(x)+lintel(y))/2,2.55,j%4===0?trim:stone);
  }
  wall(a,b,2.53,2.68,trim,9);
  if(darkDoor)for(let j=1;j<6;j++){
   const a=center(j/6-.012),b=center(j/6+.012);
   wall(a,b,.06,lintel(j/6)-.05,bronze,1);
  }
 }
 // Read the side openings and north stair mouth from their original sprite
 // positions. These remain visually shut until their story travel is wired.
 for(let i=0;i<CENTRAL_FLOOR_RING.length;i++){
  const a=CENTRAL_FLOOR_RING[i],b=CENTRAL_FLOOR_RING[(i+1)%CENTRAL_FLOOR_RING.length];
  if(i===11){upperArch(a,b,false);continue;} // separate physical exit arch
  if(i===17||i===2||i===5){
   const isNorth=i===2,k=isNorth?0:1;
   const opening=isNorth?[244,268]:a[k]<b[k]?[248,280]:[280,248];
   const p=[...a],u=[...a];p[k]=opening[0];u[k]=opening[1];
   if(p[k]>Math.max(a[k],b[k])||p[k]<Math.min(a[k],b[k])||u[k]>Math.max(a[k],b[k])||u[k]<Math.min(a[k],b[k])){segment(a,b);continue;}
   segment(a,p);segment(u,b);upperArch(p,u,isNorth);continue;
  }
  segment(a,b);
 }
 // The sprite stamps give mirrored floor anchors: six gilt stone pedestals
 // and two raised bronze statues. Mesh spreads stay inside blocked footprints.
 for(const x of CENTRAL_HALL_FIXTURES.plinths){
  const z=240;
  block(x-6,z-5,x+6,z+7,0,.12,base);
  block(x-5,z-4,x+5,z+6,.12,.72,brass);
  block(x-6,z-5,x+6,z+7,.72,.86,trim);
  const fillet=trim.map(x=>x*.76);deck(x-4.4,z-3.4,x+4.4,z+5.4,.861,fillet,46);
 }
 for(const x of CENTRAL_HALL_FIXTURES.statues){
  const z=271;
  block(x-6,z-4,x+6,z+7,0,.17,sill);
  block(x-3.7,z-2,x+3.7,z+5,.17,.57,bronze);
  block(x-4.6,z-2.8,x+4.6,z+5.8,.55,.94,bronze);
  block(x-3.5,z-2.2,x+3.5,z+5.3,.94,1.22,brass);
  block(x-2.9,z+5.1,x+2.9,z+5.55,1.04,1.10,dark,0);
 }
 // Thin, slightly raised threshold stone. Action still uses native entrance 4.
 deck(248,470,264,475,.004,trim,46);
}
