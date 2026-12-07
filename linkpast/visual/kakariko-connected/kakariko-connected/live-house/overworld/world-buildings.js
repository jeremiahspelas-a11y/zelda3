// Exterior-only modular kit. All coordinates are pinned to the sprite's contact line.
function spriteBuildingAnchor(p){
 const ox=(p.screen%8)*32-32,oz=Math.floor(p.screen/8)*32-128;
 const [a,f,b]=p.span;
 return {x0:ox+a/16,x1:ox+b/16,front:oz+f/16,back:oz+(f-p.depth)/16,x:ox+p.door/16};
}
function emitSpriteBuilding(p,ground,put){
 const {x0,x1,x,front,back}=spriteBuildingAnchor(p),w=x1-x0,d=front-back;
 const y=ground(x,front-.30);
 if(!Number.isFinite(y))return null;
 const c=p.paint.map(v=>v/255),trim=p.trim.map(v=>v/255),shade=(t,f)=>t.map(v=>v*f);
 const wood=[.43,.27,.14],woodLight=[.63,.43,.22],dark=[.105,.085,.06],blue=[.20,.28,.26],metal=[.63,.51,.28];
 const stone=shade(trim,.72),wall=shade(trim,.86);
 function face(a,b,c0,e,color,m=0){
  const u=b.map((v,i)=>v-a[i]),v=c0.map((v,i)=>v-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
  if(l>.000001)put([a,b,c0,e],n.map(t=>t/l),color,m);
 }
 function block(l,r,a,b,z0,z1,color,m=0){
  if(r<=l||b<=a||z1<=z0)return;
  const A=[l,a,z0],B=[r,a,z0],C=[r,a,z1],D=[l,a,z1],E=[l,b,z0],F=[r,b,z0],G=[r,b,z1],H=[l,b,z1];
  face(D,C,G,H,color,m);face(B,A,E,F,color,m);face(A,D,H,E,shade(color,.91),m);face(C,B,F,G,shade(color,.98),m);
  face(H,G,F,E,shade(color,1.04),m);face(A,B,C,D,shade(color,.77),m);
 }
 function badge(X,Y,Z,rx,ry,col,cross=false,k=45){
  const N=cross?10:14,Q=[];
  for(let i=0;i<N;i++){
   const a=Math.PI*.5+2*Math.PI*i/N,R=cross&&i%2?.48:1;
   Q.push([X+rx*R*Math.cos(a),Y+ry*R*Math.sin(a),Z]);
  }
  for(let i=0;i<N;i++){
   const q=Q[i],r=Q[(i+1)%N];
   face([X,Y,Z+.035],q,r,r,col,k);
  }
 }
 function carving(U,Y,Z,scale,tone){
  const lo=shade(tone,.78),hi=shade(tone,1.07);
  badge(U,Y+.23*scale,Z,.43*scale,.32*scale,tone);
  badge(U,Y-.13*scale,Z+.018,.34*scale,.14*scale,lo);
  badge(U,Y-.055*scale,Z+.046,.16*scale,.102*scale,hi);
  for(const sign of [-1,1]){
   badge(U+sign*.196*scale,Y+.225*scale,Z+.065,.105*scale,.079*scale,lo);
   badge(U+sign*.182*scale,Y+.25*scale,Z+.096,.052*scale,.046*scale,hi);
   const x0=U+sign*.39*scale;
   block(x0-.037*scale,x0+.037*scale,Y-.28*scale,Y+.42*scale,Z-.044,Z+.044,tone,46);
   badge(x0,Y+.36*scale,Z+.043,.10*scale,.12*scale,hi);
  }
 }
 function jamb(z,base,half,height,material,fill=dark){
  const doorZ=fill===dark?z-.20:z;
  block(x-half,x+half,base,base+height,doorZ-.016,doorZ+.014,fill,5);
  for(const k of [-1,1]){
   const q=x+k*(half+.057);
   block(q-.073,q+.073,base,base+height+.075,z,z+.10,material,5);
  }
  block(x-half-.13,x+half+.13,base+height,base+height+.13,z,z+.115,material,5);
  block(x-half-.065,x+half+.065,base-.042,base+.047,z-.06,z+.11,shade(material,.69),5);
  if(fill===wood)for(const k of [-.64,-.32,0,.32,.64]){
   const q=x+k*half;block(q-.016,q+.016,base+.05,base+height-.04,z+.012,z+.022,shade(wood,.72),5);
  }
  if(fill===wood)block(x+half*.62,x+half*.62+.09,base+.87,base+.94,z+.02,z+.087,metal,45);
 }
 function windowAt(X,z,a,ww,hh){
  block(X-ww/2-.060,X+ww/2+.060,a-.075,a+hh+.078,z,z+.074,wood,5);
  block(X-ww/2,X+ww/2,a,a+hh,z+.074,z+.092,blue,5);
  block(X-.034,X+.034,a,a+hh,z+.092,z+.107,woodLight,5);
  block(X-ww/2,X+ww/2,a+hh*.51,a+hh*.51+.038,z+.092,z+.107,woodLight,5);
  block(X-ww/2-.086,X+ww/2+.086,a-.065,a-.012,z+.070,z+.17,trim,5);
 }
 function hip(eave,rise,dimensions,tint,m,rows=7){
  const [L,R,Z,F]=dimensions,flare=(w*.17),zCap=(F-Z)*.26;
  const levels=[];
  for(let i=0;i<=rows;i++){
   const t=i/rows,e=.83*t+.17*t*t,top=eave+rise*Math.sin(t*Math.PI*.48);
   levels.push([[L+flare*e,top,Z+zCap*e],[R-flare*e,top,Z+zCap*e],[R-flare*e,top,F-zCap*e],[L+flare*e,top,F-zCap*e]]);
  }
  for(let i=0;i<rows;i++)for(let j=0;j<4;j++){
   const a=levels[i],b=levels[i+1],k=(j+1)%4;
   const tint2=shade(tint,i%2===0?.94:1.0);
   face(a[j],b[j],b[k],a[k],tint2,m);
  }
  const cap=levels.at(-1);
  face(cap[3],cap[2],cap[1],cap[0],shade(tint,1.03),m);
 }
 if(['plank','estate','canvas','coven'].includes(p.form)){
  const hw=p.form==='coven'?.48:.59;
  const L=x0+.18,R=x1-.18,B=back+.19,F=front-.20;
  const samples=[ground(L,F),ground(R,F),ground(L,B),ground(R,B)].filter(Number.isFinite);
  const bottom=Math.min(y,...samples)-.18;
  const body=p.form==='canvas'?1.64:p.form==='coven'?2.18:2.03;
  block(L,R,bottom,y+.19,B,F,shade(stone,.92),45);
  const open=p.form==='canvas'||p.form==='coven',skin=p.form==='canvas'?shade(c,.68):wall,m=p.form==='canvas'?5:7;
  if(open){
   block(L,x-hw,y+.17,y+body,B,F,skin,m);
   block(x+hw,R,y+.17,y+body,B,F,skin,m);
   block(x-hw,x+hw,y+1.58,y+body,B,F,skin,m);
   block(x-hw,x+hw,y+.17,y+1.58,B,B+.08,shade(skin,.55),m);
  }else block(L,R,y+.17,y+body,B,F,skin,m);
  for(const e of [L+.04,R-.04]){
   block(e-.045,e+.096,y+.15,y+body,F-.095,F+.079,wood,5);
   block(e-.040,e+.092,y+.15,y+body,B-.067,B+.081,wood,5);
  }
  jamb(F,y+.025,hw,open?1.46:1.72,trim,open?dark:wood);
  if(p.form!=='coven'){
   for(const a of [(L+x-hw)*.5,(R+x+hw)*.5])if(Math.abs(a-x)>hw+.38)windowAt(a,F,y+.81,.66,.51);
   for(const a of [0.45,1.0,1.48])for(const X of [L,R-.029])
    block(X-.015,X+.043,y+a,y+a+.023,B+.04,F-.045,shade(wall,.77),5);
  }
  const roof=p.form==='canvas'?y+1.73:y+body+.045;
  block(x0+.024,x1-.024,roof-.105,roof+.041,back,front,trim,5);
  hip(roof,p.form==='canvas'?1.30:p.form==='coven'?1.31:1.53,
      [x0,x1,back,front],c,p.form==='plank'?5:p.form==='canvas'?7:3.25,p.form==='canvas'?4:9);
  if(p.form==='coven'){
   const tint=shade(trim,1.10);
   badge(x,y+1.98,F+.08,.32,.19,tint,true,5);
   // The roof emblem is mounted on the outward fascia, not floating above the dome.
   for(let i=0;i<3;i++){
    const u=x+(i-1)*.27;
    badge(u,y+1.78,F+.07,.057,.054,trim,false,5);
   }
  }
  if(p.form==='canvas'){
   for(const u of [x0+.67,x1-.67]){
    const zz=front-.37;
    block(u-.14,u+.14,y+.17,y+.61,zz,front-.02,wood,5);
    block(u-.16,u+.16,y+.60,y+.73,zz-.022,front+.01,trim,5);
    block(u-.071,u+.071,y+.71,y+.94,zz+.06,front-.06,shade(trim,.82),5);
   }
  }
  if(p.form==='estate'||p.form==='coven'){
   const h=roof+(p.form==='estate'?1.41:1.23);
   for(const u of [x0+w*.27,x1-w*.27])for(const t of [back+d*.38,front-d*.38]){
    if(p.form==='coven'&&t>back+d*.5)continue;
    block(u-.073,u+.073,h-.16,h+.04,t-.065,t+.065,stone,45);
   }
  }
 }else if(p.form==='tower'){
  const main=(x0+x1)*.5;
  for(let floor=0;floor<4;floor++){
   const inset=floor*.84,L=x0+inset,R=x1-inset,Z=back+.12+floor*.18,F=front-floor*.87;
   const bottom=y+floor*2.45,height=bottom+2.45;
   if(floor||x-L<1||R-x<1)block(L,R,bottom-.26,height,Z,F,c,45);
   else{
    block(L,x-.60,bottom-.26,height,Z,F,c,45);
    block(x+.60,R,bottom-.26,height,Z,F,c,45);
    block(x-.60,x+.60,bottom+1.87,height,Z,F,trim,45);
    block(x-.60,x+.60,bottom-.26,bottom+1.87,Z,Z+.17,stone,45);
   }
   block(L-.015,R+.015,height-.28,height+.055,Z-.045,F+.014,trim,46);
   for(const u of [L+.41,main-(R-L)*.27,main+(R-L)*.27,R-.41]){
    block(u-.24,u+.24,bottom-.12,height,Z-.04,F+.045,stone,46);
    block(u-.30,u+.30,bottom+.12,bottom+.33,F-.30,F+.075,trim,46);
    carving(u,bottom+1.64,F+.066,.61,trim);
   }
  }
  const top=y+9.81;
  for(let i=0;i<8;i++){
   const a=x0+2.45+i*(w-4.9)/8;
   block(a,a+.56,top-.04,top+.56,front-2.77,front-2.30,trim,46);
  }
 }else{
  const half=p.form==='palace'?1.02:p.form==='sluice'?.58:.54;
  const h=p.form==='palace'?3.36:p.form==='sluice'?2.68:2.28;
  const foot=Math.min(y-.13,...[ground(x0,front-.25),ground(x1,front-.25),ground(x,back+.12)].filter(Number.isFinite))-.14;
  block(x0,x-half,foot,y+h,back,front,c,45);
  block(x+half,x1,foot,y+h,back,front,c,45);
  block(x-half,x+half,y+1.68,y+h,back,front,stone,45);
  block(x-half,x+half,foot,y+1.68,back,back+.08,shade(c,.44),45);
  for(const u of p.form==='palace'?[x0+.56,x0+2.9,x1-2.9,x1-.56]:[x0+.23,x1-.23]){
   block(u-.18,u+.18,foot,y+h-.29,front-.21,front+.02,stone,46);
   block(u-.23,u+.23,y+h-.51,y+h-.24,front-.27,front+.044,trim,46);
  }
  block(x0-.015,x1+.015,y+h-.22,y+h+.045,back,front+.02,trim,46);
  if(p.form==='palace'){
   for(const u of [x0+1.16,x0+3.45,x1-3.45,x1-1.16]){
    carving(u,y+1.89,front+.028,1.47,trim);
    block(u-.58,u+.58,y+.29,y+.50,front-.073,front+.054,trim,46);
   }
   block(x0+.07,x1-.07,y+h-.58,y+h-.48,back+.05,front+.026,shade(trim,.88),46);
  }
  if(p.form==='desert'){
   const sc=w>4?1.22:1.02;
   carving(x,y+1.75,front+.036,sc,trim);
   for(const u of [x-half-.12,x+half+.12]){
    badge(u,y+1.04,front+.046,.20,.37,trim);
    badge(u,y+.58,front+.048,.17,.19,shade(trim,.88));
   }
  }
  if(p.form==='sluice'){
   for(const u of [x0+.73,x1-.73]){
    carving(u,y+1.55,front+.032,.73,trim);
    block(u-.33,u+.33,y+.20,y+.37,front-.084,front+.048,trim,46);
   }
   block(x-.45,x+.45,y+2.13,y+2.50,front-.12,front+.03,shade(c,.81),45);
   for(const u of [x-.26,x+.26])badge(u,y+2.33,front+.054,.10,.10,trim);
  }
  if(p.form!=='palace'){
   const v=w*.20;
   block(x0+v,x1-v,y+h+.04,y+h+.23,back+d*.14,front-d*.16,stone,46);
  }
 }
 return {x0,x1,x,front,back,y};
}
