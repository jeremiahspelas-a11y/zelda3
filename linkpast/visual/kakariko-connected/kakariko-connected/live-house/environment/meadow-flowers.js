// One source tile = one decorative bloom. No collider or nav override.
function drawMeadowFlowers(anchors,ground,put){
 const leaf=[.28,.46,.20], stem=[.30,.43,.20], petal=[.88,.95,.78], lit=[.96,.99,.88];
 const seed=(x,z)=>{const a=Math.sin(x*93.17+z*41.74)*19341.54;return a-Math.floor(a);};
 for(const [u,v] of anchors){
  const x=u/16-32,z=v/16-128,y=ground(x,z);
  if(!Number.isFinite(y))continue;
  const s=seed(u,v),h=.195+.082*s,a=s*2*Math.PI;
  const dir=[Math.cos(a),Math.sin(a)],dx=dir[0]*.035,dz=dir[1]*.035;
  const pt=(x0,y0,z0)=>[x+x0,y+y0,z+z0];
  const tetra=(p,q,r,n,c,m)=>put([p,q,r,r],n,c,m);
  const S=.018;
  for(const k of [0,1,2]){
   const o=k*Math.PI*2/3;const X=S*Math.cos(o),Z=S*Math.sin(o),W=S*Math.cos(o+2*Math.PI/3),V=S*Math.sin(o+2*Math.PI/3);
   put([pt(X,0,Z),pt(W,0,V),pt(W+dx,h,V+dz),pt(X+dx,h,Z+dz)],[Math.cos(o),.03,Math.sin(o)],stem,8);
  }
  for(const j of [-1,1]){
   const ax=dir[0]*j,az=dir[1]*j,n=[.15*ax,.98,.15*az];
   const center=pt(ax*.054,h*.38,az*.054),tip=pt(ax*.12,h*.52,az*.12);
   const a=pt(-az*.027+ax*.039,h*.36,ax*.027+az*.039),b=pt(az*.026+ax*.039,h*.35,-ax*.026+az*.039);
   tetra(pt(0,h*.18,0),a,center,n,leaf,8);tetra(a,tip,center,n,leaf,8);
   tetra(center,tip,b,n,leaf.map(x=>x*.87),8);tetra(center,b,pt(0,h*.18,0),n,leaf,8);
  }
  const center=pt(dx,h+.003,dz);
  for(let j=0;j<5;j++){
   const o=a+j*Math.PI*2/5;
   const p=(r,t,h0)=>pt(dx+Math.cos(o+t)*r,h+h0,dz+Math.sin(o+t)*r);
   const m=p(.054,0,.027),f=p(.079,0,.051),b=p(.069,-.38,.045),c=p(.069,.38,.045);
   tetra(center,b,m,[0,1,0],petal,0);tetra(b,f,m,[0,1,0],lit,0);
   tetra(center,m,c,[0,1,0],petal,0);tetra(m,f,c,[0,1,0],lit,0);
  }
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,b=(j+1)*Math.PI/3;
   tetra(pt(dx,h+.02,dz),pt(dx+Math.cos(a)*.024,h+.02,dz+Math.sin(a)*.024),pt(dx+Math.cos(b)*.024,h+.02,dz+Math.sin(b)*.024),[0,1,0],[.58,.69,.36],0);
  }
 }
}
