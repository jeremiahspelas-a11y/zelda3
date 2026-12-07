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
 // The sprite has no fronds or a tall stalk: only a low brown mounting
 // collar under the amber mass, with two gold bands and a little pale crown.
 const palette=[[41,41,41],[140,99,57],[206,132,57],[239,173,74],[255,214,214]].map(c=>c.map(v=>v/255));
 const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const smooth=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u);};
 const normal=(a,b,c)=>{
  const [x,y,z]=a.map((v,i)=>b[i]-v),[u,v,w]=a.map((v,i)=>c[i]-v);
  const n=[y*w-z*v,z*u-x*w,x*v-y*u],l=Math.hypot(...n)||1;
  return n.map(t=>t/l);
 };
 function draw(s,emit){
  for(const [pivot,z,seed] of stems.get(s.id)??[]){
   // Use the traced outward displacement of the gold footprint; preserve
   // the original mint path, even at the widest lip of the bulb.
   const direction=pivot<105?-1:1,x=pivot+direction*offset*1.02;
   const base=ground(pivot,z)??0,phase=(seed%619)*.263,N=24;
   const profileRings=[
    [0,.135,.132],[.046,.177,.180],[.104,.182,.185],[.132,.163,.166],
    ...[[16,.136],[15,.16],[14,.198],[13,.238],[12,.287],[10,.368],
        [8,.448],[6,.515],[4,.568],[2,.604],[1,.621]].map(([row,y])=>[y,width(row),width(row)*.94]),
    [.637,.118,.114],[.650,.069,.071],[.656,.026,.026],
   ];
   const shell=profileRings.flatMap((row,j)=>{
    const next=profileRings[j+1];
    return next&&j>=4&&next[0]-row[0]>.034?[row,row.map((v,k)=>(v+next[k])*.5)]:[row];
   });
   const point=(j,i)=>{
    const a=i*2*Math.PI/N,p=a+phase,[h,rx,rz]=shell[j];
    const t=smooth(.13,.62,h),elastic=Math.sin(p*3-.2)*.023+Math.cos(p*2+.72)*.016;
    const relief=Math.sin(p*3+.5)*.009*smooth(.12,.35,h)*(1-t);
    return [x+Math.cos(p)*rx*(1+elastic),base+h+relief,z+Math.sin(p)*rz*(1+elastic)];
   };
   const quad=(a,b,c,d,col,mat)=>emit([a,b,c,d],normal(a,b,c),col,mat);
   for(let j=0;j<shell.length-1;j++)for(let i=0;i<N;i++){
    const a=2*Math.PI*(i+.5)/N+phase;
    // The original brighter strokes are nested above one another. Give
    // them coherent curved borders that wrap, not alternating random tiles.
    const h=(shell[j][0]+shell[j+1][0])*.5, wave=.053*Math.cos(a*3+.27)+.018*Math.sin(2*a+.5);
    const upper=smooth(.487,.519,h+wave);
    const belt=smooth(.237,.284,h+wave)*(1-smooth(.364,.420,h+wave));
    const cap=smooth(.601,.657,h+.010*Math.cos(a+.5));
    const pigment=j<3?blend(palette[0],palette[1],j===1?.80:.57):
     blend(blend(palette[2],palette[3],Math.max(upper,belt)),palette[4],cap);
    quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),pigment,j<3?45:0);
   }
   const crown=[x,base+.658,z],last=shell.length-1;
   for(let i=0;i<N;i++){
    const a=point(last,i),b=point(last,i+1);
    quad(a,crown,b,b,palette[4],0);
   }
  }
 }
 return {has:(i,j)=>cells.has(j*512+i),draw};
}
