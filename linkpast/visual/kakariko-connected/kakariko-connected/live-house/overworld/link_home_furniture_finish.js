// Link's House (room 260): DD-Table / Rock [4-way], 123-Table and F99-Chest.
// Motifs are shaped in the mesh's local space; nothing is stamped on the floor.
function linkHomeFinishFurniture(kind,ctx){
 const {l,n,r,f,x,z,width,depth,y,block,quad,tri,tableLegs,shade,oak,dark,light,mapGold,gold,iron,sprite}=ctx;
 const rgb=(a,b,c)=>[a/255,b/255,c/255];
 if(kind==='table'){
  // DD's larger top has three linked diamonds; 123 has a compact center motif.
  const large=sprite==='DD-Table / Rock [4-way]', top=y+.67;
  const umber=rgb(140,107,66), straw=rgb(214,165,115);
  tableLegs(l,r,n,f,top,.100,umber);
  for(const q of [l+.062,r-.091])
   block(q,q+.029,n+.075,f-.075,top-.151,top-.078,oak,5,.012);
  for(const q of [n+.061,f-.091])
   block(l+.077,r-.077,q,q+.030,top-.151,top-.079,oak,5,.012);
  block(l,r,n,f,top-.08,top,light,5,.027);
  block(l+.036,r-.036,n+.036,f-.036,top-.011,top+.004,straw,5,.009);
  const a=l+.058,b=r-.058,c=n+.053,d=f-.053,Y=top+.006;
  // Thin inlay channels follow the diamond-and-chevron sprite silhouette.
  function line(u,v,U,V,w,col){
   const A=[a+(b-a)*u,c+(d-c)*v],B=[a+(b-a)*U,c+(d-c)*V];
   const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz)||1;
   const i=dz/L*w*.5,j=-dx/L*w*.5;
   quad([A[0]+i,Y,A[1]+j],[A[0]-i,Y,A[1]-j],[B[0]-i,Y,B[1]-j],[B[0]+i,Y,B[1]+j],col,0);
  }
  function path(p,w,col){
   for(let i=1;i<p.length;i++)line(...p[i-1],...p[i],w,col);
  }
  const inlay=shade(umber,1.04);
  path([[0,.02],[1,.02],[1,.98],[0,.98],[0,.02]],.011,inlay);
  for(const t of [.13,.87]){
   line(.015,t,.985,t,.009,inlay);
   line(.10,t+.035*(t>.5?-1:1),.90,t+.035*(t>.5?-1:1),.007,shade(inlay,1.14));
  }
  const count=large?3:1;
  for(let i=0;i<count;i++){
   const X=(i+.5)/count,D=.42/count;
   path([[X,.22],[X+D,.49],[X,.78],[X-D,.49],[X,.22]],.013,inlay);
   path([[X,.35],[X+D*.45,.49],[X,.64],[X-D*.45,.49],[X,.35]],.009,shade(inlay,1.13));
   for(const [V,S] of [[.16,1],[.84,-1]]){
    path([[X-D*.61,V],[X,V+S*.10],[X+D*.61,V]],.009,inlay);
   }
  }
  for(const X of [.018,.982]){
   const s=X<.5?1:-1;
   path([[X,.28],[X+s*.10,.40],[X+s*.10,.59],[X,.72]],.011,inlay);
  }
  return true;
 }
 if(kind!=='chest')return false;
 // F99: mahogany/blush face, dark iron straps, sun-yellow gilded trim.
 const mahogany=rgb(132,66,66), blush=rgb(198,107,107), brass=rgb(214,173,49);
 const strap=rgb(49,49,49),shine=rgb(231,231,231);
 const body=y+.285, lower=y+.029, shoulder=.304,rise=.113;
 block(l,r,n,f,lower,body,dark,5,.018);
 for(const X of [l+.033,r-.033])for(const Z of [n+.027,f-.027])
  block(X-.025,X+.025,Z-.019,Z+.019,y,lower+.006,strap,0,.005);
 block(l+.017,r-.017,n+.003,f+.003,lower+.026,body-.019,mahogany,5,.015);
 block(l+.023,r-.023,f+.002,f+.012,lower+.056,body-.043,shade(blush,.79),5,.011);
 block(l-.003,r+.003,n-.003,f+.003,lower+.009,lower+.033,brass,0,.006);
 block(l-.004,r+.004,n-.003,f+.003,body-.026,body-.007,brass,0,.005);
 // Continuous curved lid plus closed end cheeks, not a stack of little boxes.
 const profile=(t,dy=0)=>[y+shoulder+rise*Math.sin(t*Math.PI)+dy,n+depth*t];
 const P=(X,t,dy=0)=>{const [h,z]=profile(t,dy);return [X,h,z];};
 const bands=[l+.052,r-.052],half=.017,segments=12;
 for(let i=0;i<segments;i++){
  const a=i/segments,b=(i+1)/segments, grade=.97+.12*Math.sin((a+b)*Math.PI*.5);
  quad(P(l,a),P(l,b),P(r,b),P(r,a),shade(mahogany,grade),5);
  quad([l,body,n+depth*a],P(l,a),P(l,b),[l,body,n+depth*b],shade(mahogany,.85),5);
  quad([r,body,n+depth*b],P(r,b),P(r,a),[r,body,n+depth*a],shade(mahogany,.92),5);
  for(const X of bands){
   quad(P(X-half,a,.007),P(X-half,b,.007),P(X+half,b,.007),P(X+half,a,.007),strap,0);
   for(const [q,t] of [[X-half,-1],[X+half,1]])
    quad(P(q,a,.009),P(q,b,.009),P(q+t*.005,b,.009),P(q+t*.005,a,.009),brass,0);
  }
 }
 for(const [Z,flipped] of [[n,false],[f,true]]){
  block(l,r,Z-.004,Z+.004,body,y+shoulder,strap,0,.003);
  for(const X of bands){
   block(X-half,X+half,Z-.011,Z+.011,lower+.028,y+shoulder,strap,0,.005);
   for(const h of [lower+.051,body-.044])
    block(X-.008,X+.008,Z+(flipped?.011:-.016),Z+(flipped?.016:-.011),h-.008,h+.008,shine,0,.002);
  }
 }
 block(x-.039,x+.039,f+.006,f+.024,body-.082,body+.036,brass,0,.009);
 block(x-.015,x+.015,f+.024,f+.028,body-.054,body+.016,strap,0,.004);
 const keyY=body-.018;
 tri([x-.009,keyY-.013,f+.031],[x+.009,keyY-.013,f+.031],[x,keyY+.009,f+.031],shine,0);
 return true;
}
