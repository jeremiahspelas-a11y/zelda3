// Upper side doors share a stone kit. Their portal records are reference anchors;
// no entrances or story mechanics are enabled by this exterior art.
function castleTerraceFace(s,terrace,detail){
 const stone=[.68,.61,.47],trim=[.85,.76,.59],dark=[.25,.19,.15];
 for(const l of terrace.landings){
  const [x,q]=l.foot;
  if(x<s.ox||x>=s.ox+32||q<s.oz||q>=s.oz+32)continue;
  // Keep the tower barrier separate and don't place an unverified gate here.
  if(l.id===36)continue;
  const y=terrace.height,z=q-.75;
  const quad=(a,b,c,d,n,t,m)=>detail([a,b,c,d],n,t,m);
  const plane=(a,b,c,d,Z,color,m)=>quad([a,b,Z],[c,b,Z],[c,d,Z],[a,d,Z],[0,0,1],color,m);
  const back=z-.30,head=y+1.57;
  plane(x-1.30,y-.04,x-.72,head+.39,z,stone,2);
  plane(x+.72,y-.04,x+1.30,head+.39,z,stone,2);
  plane(x-1.30,head+.39,x+1.30,head+.75,z,stone,2);
  plane(x-.69,y,x+.69,head+.52,back,dark,5);
  plane(x-.09,y,x+.019,head+.35,back+.014,[.48,.38,.22],5);
  for(const k of [-1,1]){
   const a=k<0?x-1.02:x+.76,b=a+.26;
   for(let i=0;i<5;i++)plane(a,y+i*.34,b,y+i*.34+.323,z+.018,trim.map(v=>v*(i%2?.94:1)),2);
   plane(k<0?x-.75:x+.02,y+.66,k<0?x-.02:x+.75,y+.74,back+.019,[.41,.34,.24],5);
  }
  for(let i=0;i<12;i++){
   const point=(a,r)=>[x+Math.cos(a)*r,head+Math.sin(a)*r*.65,z+.022];
   const a=Math.PI*i/12,b=Math.PI*(i+1)/12;
   quad(point(a,.73),point(a,1.02),point(b,1.02),point(b,.73),[0,0,1],trim.map(v=>v*(i%3?.97:1.03)),2);
  }
  plane(x-1.35,head+.73,x+1.35,head+.91,z+.051,trim,2);
 }
}
