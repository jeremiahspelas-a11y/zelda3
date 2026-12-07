// Original footprints and paint are registered by the offline ROM stamp scan.
function drawRegisteredOrnaments(records,ground,put){
 const point=([x,z])=>[x/16-32,z/16-128];
 for(const r of records){
  const feet=r.feet.map(point),[x,z]=feet[0];
  const paint=r.tone.map(a=>a/255);
  if(r.family==='pillar'){
   drawRuinPillars({items:feet},ground,(q,n,c,m)=>put(q,n,r.screen===45?c:c.map((v,i)=>Math.max(0,Math.min(1,v*.65+paint[i]*.35))),m));
   continue;
  }
  const foot=ground(x,z);
  if(!Number.isFinite(foot))continue;
  const dim=(c,t)=>c.map(v=>v*t),trim=dim(paint,1.12),dark=dim(paint,.64);
  function face(q,color,up=[0,0,1]){put(q,up,color,45);}
  function stone(L,R,N,S,B,T,c){
   face([[L,B,S],[R,B,S],[R,T,S],[L,T,S]],c);
   face([[R,B,N],[L,B,N],[L,T,N],[R,T,N]],dim(c,.86),[0,0,-1]);
   face([[L,B,N],[L,B,S],[L,T,S],[L,T,N]],dim(c,.89),[-1,0,0]);
   face([[R,B,S],[R,B,N],[R,T,N],[R,T,S]],dim(c,.93),[1,0,0]);
   face([[L,T,N],[L,T,S],[R,T,S],[R,T,N]],dim(c,1.06),[0,1,0]);
  }
  const shape=(xc,Y,Z,rx,ry,depth,col,n=14)=>{
   const rim=[];
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n;
    rim.push([xc+Math.cos(a)*rx,Y+Math.sin(a)*ry,Z]);
   }
   for(let i=0;i<n;i++){
    const a=rim[i],b=rim[(i+1)%n],C=[xc,Y,Z+depth];
    const u=a.map((v,k)=>v-C[k]),v=b.map((w,k)=>w-C[k]);
    const nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...nn)||1;
    face([C,a,b,b],col,nn.map(v=>v/l));
   }
  };
  if(r.family==='mask'){
   const F=z+.60,back=z-.63;
   // Land the plinth before sculpting the smaller offset collar and face.
   const low=Math.min(foot,...[[-.94,-.63],[-.94,.65],[.94,-.63],[.94,.65]].map(([a,b])=>ground(x+a,z+b)).filter(Number.isFinite))-.065;
   stone(x-.97,x+.97,back,z+.68,low,foot+.13,dark);
   stone(x-.91,x+.91,z-.57,z+.64,foot+.13,foot+.27,trim);
   stone(x-.77,x+.77,z-.49,F,foot+.27,foot+1.07,paint);
   stone(x-.87,x+.87,z-.54,z+.62,foot+1.06,foot+1.31,trim);
   for(const sign of [-1,1]){
    shape(x+sign*.38,foot+.95,F+.012,.32,.29,.10,trim);
    shape(x+sign*.32,foot+.74,F+.081,.182,.154,.053,dark);
    shape(x+sign*.33,foot+.76,F+.118,.073,.074,.029,paint);
   }
   shape(x,foot+.64,F+.065,.21,.31,.105,trim);
   shape(x,foot+.46,F+.127,.136,.118,.058,dark);
   continue;
  }
  if(r.family==='grave'){
   const F=z+.47,back=z-.49,H=foot+.71,R=.64,K=.31,dx=.08;
   const low=Math.min(foot,...[ground(x-.84,back),ground(x+.84,F)].filter(Number.isFinite))-.09;
   stone(x-.92,x+.92,back,F,low,foot+.17,dark);
   stone(x-.85,x+.85,back+.04,F-.025,foot+.17,foot+.26,trim);
   stone(x-R,x+R,back+.06,F-.19,foot+.26,H,paint);
   for(let i=0;i<14;i++){
    const a=i*Math.PI/14,b=(i+1)*Math.PI/14,m=(a+b)*.5;
    const xy=(t,q,h,Z)=>[x+Math.cos(t)*q,H+Math.sin(t)*h,Z];
    const L=xy(a,R,K,F-.19),B=xy(b,R,K,F-.19),D=xy(b,R,K,back+.06),E=xy(a,R,K,back+.06);
    face([L,B,D,E],trim,[.77*Math.cos(m),Math.sin(m),0]);
    face([[x,H,F-.19],L,B,B],paint);
    face([[x,H,back+.06],D,E,E],dim(paint,.85),[0,0,-1]);
    const A=xy(a,R-dx,K-.04,F-.18),C=xy(b,R-dx,K-.04,F-.18);
    face([L,A,C,B],trim);
   }
   shape(x,foot+.56,F-.17,.21,.17,.026,dark);
   shape(x,foot+.575,F-.143,.155,.115,.025,trim);
   for(const [i,w] of [[0,.28],[1,.21],[2,.31]])stone(x-w/2,x+w/2,F-.189,F-.173,foot+.315+i*.043,foot+.327+i*.043,dark);
   continue;
  }
  if(r.family==='arch'){
   const [right,back]=feet[1],y2=ground(right,back);
   if(!Number.isFinite(y2))continue;
   // Both plinths stand on the confirmed blocked sides. The lintel spans the
   // native route entirely above Link and does not flatten the approach.
   const beam=Math.max(foot,y2)+2.31,half=.98,front=z+.50,rear=z-.58;
   for(const [xx,zz] of feet){
    const yy=ground(xx,zz);
    const low=Math.min(yy,...[ground(xx-.8,zz-.58),ground(xx+.8,zz+.55)].filter(Number.isFinite))-.10;
    stone(xx-half,xx+half,rear,front,low,yy+.26,dark);
    stone(xx-.86,xx+.86,rear+.05,front-.06,yy+.26,yy+.44,trim);
    stone(xx-.68,xx+.68,rear+.13,front-.13,yy+.44,beam-.23,paint);
    stone(xx-.89,xx+.89,rear+.01,front-.018,beam-.24,beam,trim);
    shape(xx,beam-.49,front+.005,.37,.27,.069,trim);
   }
   stone(x-half,right+half,rear,front,beam,beam+.25,paint);
   stone(x-half,right+half,rear-.03,front+.03,beam+.25,beam+.43,trim);
   shape((x+right)*.5,beam+.22,front+.035,.29,.119,.035,dark);
  }
 }
}
