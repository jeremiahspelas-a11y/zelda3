// First continuous slice of native room 97. One footprint owns the render,
// player floor and camera. The far wall is a real temporary closure, not a portal.
function makeCastleVestibule(plan,source,ground){
 if(!source||!plan?.bounds)return null;
 const {x,back,foot,rise,treads,bounds:[A,B]}=plan;
 const y=(ground(x,foot+.015)??0)+rise*treads;
 const L=x-(source.pixelSpan[1]-source.pixelSpan[0])/32,R=2*x-L;
 const Z=back-4.5,S=back, e=.21, ceiling=2.26, roof=2.48;
 const owns=(u,v)=>u>=L&&u<R&&v>=Z&&v<S;
 const hall=(u,v)=>u>L+e&&u<R-e&&v>Z+e&&v<S;
 const blocked=(u,v)=>!hall(u,v)||(v>S-e&&(u<=A||u>=B));
 function camera(u,v,h){
  if(!owns(u,v))return null;
  if(h>=roof+.15)return false;
  return blocked(u,v)||h>ceiling-.03||h<y-.015;
 }
 function emit(s,put){
  if(s.id!==27)return;
  const stone=[.56,.47,.34],trim=[.76,.65,.45],dark=[.37,.32,.25];
  const paver=source.blue.map(v=>v/255);
  function box(l,b,z,r,t,w,c,k=46){
   const a=[l,b,z],b0=[r,b,z],c0=[r,b,w],d=[l,b,w],E=[l,t,z],F=[r,t,z],G=[r,t,w],H=[l,t,w];
   for(const [q,n] of [[[a,d,H,E],[-1,0,0]],[[c0,b0,F,G],[1,0,0]],[[b0,a,E,F],[0,0,-1]],[[d,c0,G,H],[0,0,1]],[[E,H,G,F],[0,1,0]],[[b0,c0,d,a],[0,-1,0]]])
    put(q,n,c,k);
  }
  // Exact landing height through the open southern seam; no lip or overlap.
  box(L,y-.18,Z,R,y,S,paver,49);
  box(L,ceiling,Z,R,roof,S,[.70,.64,.51]);
  box(L,y,Z,L+e,ceiling,S,stone);box(R-e,y,Z,R,ceiling,S,stone);
  box(L+e,y,Z,R-e,ceiling,Z+e,stone);
  box(L+e,y,S-e,A,ceiling,S,stone);box(B,y,S-e,R-e,ceiling,S,stone);
  box(A,ceiling-.02,S-e,B,roof,S,stone);
  for(const [l,r] of [[L+e,L+e+.075],[R-e-.075,R-e]]){
   box(l,y,Z+e,r,y+.12,S-e,trim);
   box(l,ceiling-.12,Z+e,r,ceiling-.038,S-e,trim);
  }
  // Shallow dressed-stone pilasters and trim define the later north opening.
  // No collider is needed inside open floor: pilasters stay in the end-wall trim.
  for(const d of [-.99,.99]){
   const u=x+d;
   box(u-.11,y,Z+e,u+.11,ceiling-.12,Z+e+.045,trim);
  }
  box(x-1.10,ceiling-.19,Z+e,x+1.10,ceiling-.035,Z+e+.05,trim);
  // Warm wall sconces to make the chamber legible from the courtyard.
  for(const u of [x-1.65,x+1.65]){
   box(u-.095,y+.98,Z+e,u+.095,y+1.12,Z+e+.076,dark,48);
   box(u-.047,y+1.1,Z+e+.028,u+.047,y+1.26,Z+e+.12,[1.,.63,.22],50);
  }
 }
 return {owns,blocked,camera,emit,y,roof};
}
