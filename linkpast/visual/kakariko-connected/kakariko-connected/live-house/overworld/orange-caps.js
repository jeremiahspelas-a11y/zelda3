// Rounded plant with the measured Orangecap silhouette, in the three colors
// of the original Castle East sprite. Physics keeps the native solid cells.
function makeOrangeCaps(groups,X,Z,ground,profile){
 const stems=new Map(),cells=new Set();
 // The ROM sprite is an oblique view, not a height map. Its measured
 // row widths control the silhouette; the elevation curve is authored.
 const rows=profile??[[1,4,3],[2,4,4],[4,4,6],[6,4,7],[8,4,7],[10,4,7],[12,4,7],[13,4,6],[14,4,4],[15,4,3],[16,4,2]];
 const width=j=>rows.find(row=>row[0]===j)[2]/16;
 const offset=rows.find(row=>row[0]===6)[1]/16;
 for(const [a,b] of groups){
  const i=a%512,j=Math.floor(a/512),id=(i>>6)+8*(j>>6);
  const x=X+.5*(i+.5),z=Z+.5*(j+1);
  if(!stems.has(id))stems.set(id,[]);
  stems.get(id).push([x,z,a]);
  cells.add(a);cells.add(b);
 }
 const palette=[[117,90,49],[104,123,47],[206,132,57],[239,173,74],[255,214,214]].map(c=>c.map(v=>v/255));
 const normal=(a,b,c)=>{
  const [x,y,z]=a.map((v,i)=>b[i]-v),[u,v,w]=a.map((v,i)=>c[i]-v);
  const n=[y*w-z*v,z*u-x*w,x*v-y*u],l=Math.hypot(...n)||1;
  return n.map(t=>t/l);
 };
 function draw(s,emit){
  for(const [pivot,z,seed] of stems.get(s.id)??[]){
   // This geometry follows the gold pixels, not the center of the
   // dark collider rectangle. The offset mirrors AWAY from the path.
   const direction=pivot<105?-1:1,x=pivot+direction*offset*1.02;
   const base=ground(pivot,z)??0,phase=(seed%619)*.263,N=24;
   const shell=[
    [0,.155,.158,0],[.09,.181,.177,0],[.135,.229,.236,1],
    ...[[16,.178,2],[15,.210,2],[14,.251,2],[13,.303,3],
        [12,.362,2],[10,.440,3],[8,.519,2],[6,.591,3],
        [4,.656,3],[2,.700,3],[1,.722,3]].map(([row,y,color])=>[y,width(row),width(row)*.82,color]),
    [.743,.105,.083,4],[.748,.041,.034,4],
   ];
   const point=(j,i)=>{
    const a=i*2*Math.PI/N,p=a+phase,[h,rx,rz]=shell[j];
    const facets=Math.cos(a*5+j*.73)*.028+Math.sin(a*3+phase)*.022;
    const tip=Math.sin(p)*.025*Math.max(0,h-.14);
    return [x+Math.cos(p)*rx*(1+facets),base+h+tip,z+Math.sin(p)*rz*(1+facets)];
   };
   const quad=(a,b,c,d,col,mat)=>emit([a,b,c,d],normal(a,b,c),col,mat);
   for(let j=0;j<shell.length-1;j++)for(let i=0;i<N;i++){
    const a=2*Math.PI*(i+.5)/N+phase;
    // Original yellow lobes wrap around the swollen sides; the
    // pale highlight belongs toward the crown and not on the trunk.
    const tint=j<3?shell[j][3]:j>=13?(j>=14||Math.cos(a+.45)>.68?4:3):
      (.66*Math.cos(j*1.32+a*2)+.34*Math.cos(a*5.02-j*.58)>.08?3:2);
    const rgb=palette[tint];
    const side=j<2?8:0;
    quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),rgb,side);
   }
   const crown=[x,base+.752,z],last=shell.length-1;
   for(let i=0;i<N;i++){
    const a=point(last,i),b=point(last,i+1);
    quad(a,crown,b,b,palette[4],0);
   }
   // Flattened basal leaves wrap along the longer leaf footprint but
   // don't reach any part of the native mint paving lane.
   for(let i=0;i<9;i++){
    const a=i*2*Math.PI/9+phase,fx=Math.cos(a),fz=Math.sin(a);
    const P=(l,w,h)=>[x+.18*(l*fx-w*fz),base+h,z+.255*(l*fz+w*fx)];
    const tip=P(1,0,.033),left=P(.41,.23,.07),right=P(.41,-.23,.065),origin=P(-.1,0,.07),ridge=P(.46,0,.132);
    quad(origin,left,tip,ridge,palette[i%3===0?0:1],8);
    quad(origin,ridge,tip,right,palette[1],8);
   }
  }
 }
 return {has:(i,j)=>cells.has(j*512+i),draw};
}
