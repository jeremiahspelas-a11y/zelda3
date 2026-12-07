// One edge profile for all four documented landforms. Trace and collision
// remain fixed; only a small rock shoulder extends the face at middle height.
const LINK_HILL_CLIFF={
 id:'link-hill',x:76,z:32,rise:.91,sheer:true,gates:[[244,265,329],[391,426,326]],
 points:[
 [160,319],[174,299],[194,280],[216,272],[259,234],[279,226],[366,226],
 [397,201],[401,158],[436,120],[462,114],[565,114],[595,140],[623,170],
 [625,345],[603,374],[581,384],[451,384],[434,366],[426,345],[426,326],
 [391,326],[389,349],[378,375],[366,385],[292,385],[275,371],[266,351],
 [265,329],[244,329],[244,348],[234,371],[217,384],[200,379],[177,359],[162,340],
 ],
};
const cliffEase=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
function cliffLift(s,x,z){
 if(!s.gates)return s.rise;
 const a=(x-s.x)*16,b=(z-s.z)*16;
 let f=1;
 for(const [left,right,threshold] of s.gates){
  const inGate=cliffEase((a-left+11)/11)*cliffEase((right+11-a)/11);
  f=Math.min(f,1-inGate*(1-cliffEase((threshold-b)/48)));
 }
 return s.rise*f;
}
function roundCliffRim(raw,s){
 const out=[];
 for(let i=0;i<raw.length;i++){
  const q=raw[i],a=raw[(i+raw.length-1)%raw.length],b=raw[(i+1)%raw.length];
  // Keep channel mouths aligned to original steps; soften only natural corners.
  const move=(p,ratio)=>[q[0]+(p[0]-q[0])*ratio,q[1]+(p[1]-q[1])*ratio];
  const l=Math.hypot(a[0]-q[0],a[1]-q[1]),r=Math.hypot(b[0]-q[0],b[1]-q[1]);
  const trim=Math.min(s.sheer?.23:.36,l*.32,r*.32);
  const u=move(a,trim/l),v=move(b,trim/r);
  for(let k=0;k<=4;k++){
   const t=k/4,c=1-t;
   out.push([c*c*u[0]+2*c*t*q[0]+t*t*v[0],c*c*u[1]+2*c*t*q[1]+t*t*v[1]]);
  }
 }
 return out;
}
// Height fraction, tiny outward offset, and material (from base upward).
// The dark band and a lit hairline read as a sediment seam, not a shelf.
const CLIFF_FACE_COURSES=[
 [0,0,[.46,.356,.23]], [.12,.095,[.52,.411,.26]],
 [.46,.086,[.555,.433,.279]], [.499,.060,[.373,.282,.182]],
 [.521,.047,[.657,.530,.342]], [.555,.056,[.58,.468,.311]],
 [.89,.043,[.604,.485,.315]], [1,0,null],
];
