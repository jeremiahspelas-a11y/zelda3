/* Original US ROM: Beginning table $89C881, actor $3F.
   Coordinates remain relative to native area heads, not split 32-unit chunks. */
const PALACE_POSTS=Object.freeze([
 ['west-castle',27,[[1,18],[1,20]],0],
 ['castle-rampart',27,[[45,37]],0xb2],
 ['front-gate',27,[[32,41]],0xb3],
 ['estate-west',43,[[9,30],[11,30]],0],
 ['estate-south',44,[[13,30],[15,30]],0],
 ['estate-east',44,[[30,24],[30,26]],0],
]);
const PALACE_HOLE=Object.freeze({
 nativeArea:27,nativeTile:[56,10],screen:28,stamp:[2432,1696,16,80],x:120.5,z:-21.5,
 portal:{id:125,area:28,room:85,pretty:'Hyrule Castle Secret Cellar',castleEntry:true,hole:true,
         wx:120.5,wz:-21.5,spawn:[415,150],floor:-1,plane:1}
});
const isPalaceBush=o=>o?.rec?.[0]==='bush'&&PALACE_HOLE.stamp.every((v,i)=>o.rec[i+1]===v);
const palaceShaftCell=(i,j)=>i>=304&&i<=305&&j>=212&&j<=213;
function palaceShaftMesh(i,j,floor,put){
 const [a,b,c,d]=floor,h=p=>[p[0],p[1]-1.44,p[2]];
 const low=floor.map(h);
 put(low,[0,1,0],[.038,.029,.024],0);
 for(const [u,v,n,on] of [[a,b,[1,0,0],i===304],[c,d,[-1,0,0],i===305],
                           [d,a,[0,0,1],j===212],[b,c,[0,0,-1],j===213]]){
  if(!on)continue;
  const ring=[u,v,[v[0],v[1]-.18,v[2]],[u[0],u[1]-.18,u[2]]];
  put(ring,n,[.30,.233,.148],9);
  put([ring[3],ring[2],h(v),h(u)],n,[.152,.101,.068],11);
 }
}
function palacePostsAt(height,stand){
 return PALACE_POSTS.map(([id,area,tiles,message])=>{
  const ox=(area&7)*32-32,oz=(area>>3)*32-128;
  const guards=tiles.map(([u,v],i)=>{
   const x=ox+u+.5,z=oz+v+.625;
   if(stand(x,z,.16))return {x,z,y:height(x,z),i};
   // A terrain fit may move a foot by at most a few pixels on the same grade.
   const y=height(x,z);
   for(const r of [.10,.18,.27,.36])for(let j=0;j<12;j++){
    const a=j*Math.PI/6,p=x+r*Math.cos(a),q=z+r*Math.sin(a),h=height(p,q);
    if(Number.isFinite(h)&&Math.abs(h-y)<.20&&stand(p,q,.13))return {x:p,z:q,y:h,i};
   }
   return null;
  }).filter(Boolean);
  return {id,message,guards,ready:guards.length===tiles.length};
 });
}
function palacePostDistance(post,x,z){
 const [a,b]=post.guards;
 if(!a)return Infinity;
 if(!b){
  // The actual gate mouth runs east/west; a center guard denies crossing
  // at the threshold, not along the open approach.
  if(post.id==='front-gate')return Math.hypot(x-Math.max(a.x-1.42,Math.min(a.x+1.02,x)),z-a.z);
  return Math.hypot(x-a.x,z-a.z);
 }
 const u=b.x-a.x,v=b.z-a.z,k=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)));
 return Math.hypot(x-a.x-k*u,z-a.z-k*v);
}
function palacePostBlock(posts,p,dx,dz){
 const x=p.x+dx,z=p.z+dz;
 for(const g of posts){
  if(!g.ready||Math.abs(g.guards[0].y-p.y)>.65)continue;
  const before=palacePostDistance(g,p.x,p.z),after=palacePostDistance(g,x,z);
  // Permit backing away or sideways along the guard line; stop advancing through it.
  const r=g.guards.length===2?.79:g.id==='front-gate'?.58:.47;
  if(after<r&&after<before-.001)return g;
 }
 return null;
}
function palaceDropFrame(f,dt){
 const age=Math.min(f.duration,f.age+dt),v=age/f.duration,s=Math.min(1,age/.19);
 const x=f.x+(PALACE_HOLE.x-f.x)*s,z=f.z+(PALACE_HOLE.z-f.z)*s;
 return {x,z,y:f.y-1.37*v*v,done:v===1,flight:{...f,age}};
}

