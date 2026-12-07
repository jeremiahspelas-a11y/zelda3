// Upright flower with the bulbous Orangecap silhouette, in the three colors
// of the original Castle East sprite. Physics keeps the native solid cells.
function makeOrangeCaps(groups,X,Z,ground){
 const stems=new Map(),cells=new Set();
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
  for(const [x,z,seed] of stems.get(s.id)??[]){
   const base=ground(x,z)??0,phase=(seed%619)*.263,N=18;
   const shell=[
    [0,.064,.11,0],[.16,.068,.08,0],[.22,.114,.145,1],
    [.26,.168,.208,2],[.33,.218,.261,2],[.405,.232,.283,3],
    [.48,.201,.235,3],[.54,.147,.162,3],[.582,.085,.090,3],[.592,.024,.029,4],
   ];
   const point=(j,i)=>{
    const a=i*2*Math.PI/N,p=a+phase,[h,rx,rz]=shell[j];
    const petals=Math.cos(a*6+j*.30)*.050+Math.sin(a*3+phase)*.033;
    return [x+Math.cos(p)*rx*(1+petals),base+h+(j>3?petals*.15:0),z+Math.sin(p)*rz*(1+petals)];
   };
   const quad=(a,b,c,d,col,mat)=>emit([a,b,c,d],normal(a,b,c),col,mat);
   for(let j=0;j<shell.length-1;j++)for(let i=0;i<N;i++){
    const rgb=palette[j>=6&&i%6===0?4:shell[j][3]];
    const side=j<2?8:0;
    quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),rgb,side);
   }
   const crown=[x,base+.603,z],last=shell.length-1;
   for(let i=0;i<N;i++){
    const a=point(last,i),b=point(last,i+1);
    quad(a,crown,b,b,palette[4],0);
   }
   // Flattened basal leaves wrap along the longer leaf footprint but
   // don't reach any part of the native mint paving lane.
   for(let i=0;i<9;i++){
    const a=i*2*Math.PI/9+phase,fx=Math.cos(a),fz=Math.sin(a);
    const P=(l,w,h)=>[x+.18*(l*fx-w*fz),base+h,z+.399*(l*fz+w*fx)];
    const tip=P(1,0,.033),left=P(.41,.23,.07),right=P(.41,-.23,.065),origin=P(-.1,0,.07),ridge=P(.46,0,.132);
    quad(origin,left,tip,ridge,palette[i%3===0?0:1],8);
    quad(origin,ridge,tip,right,palette[1],8);
   }
  }
 }
 return {has:(i,j)=>cells.has(j*512+i),draw};
}
