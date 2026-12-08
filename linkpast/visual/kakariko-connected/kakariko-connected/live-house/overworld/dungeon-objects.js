// Item and room codecs projected from the original ROM and its receipt rules.
// The renderer is separate; granting and claiming share one atomic save write.
const DUNGEON_RECEIPT_MS=56*1000/60;
const DUNGEON_ITEM_NAMES={18:'Lamp',23:'Piece of Heart',40:'3 bombs',53:'5 rupees',54:'20 rupees'};
const dungeonChestId=(room,index)=>room+':'+index;
function dungeonItemGrant(data,item){
 const next={...data};
 // Link_PerformOpenChest $87B574: a second Lamp becomes the blue rupee.
 const received=item===0x12&&data.lamp?0x35:item;
 if(received===0x12)next.lamp=true;
 else if(received===0x35||received===0x36)next.rupees=Math.min(999,data.rupees+(received===0x35?5:20));
 else if(received===0x28)next.bombs=Math.min(10,(data.bombs||0)+3);
 else if(received===0x17){
  const pieces=(data.heartPieces||0)+1;next.heartPieces=pieces&3;
  if(pieces>=4){next.maxLife8=Math.min(160,(data.maxLife8||24)+8);next.life8=next.maxLife8;}
 }else return null;
 return {next,received,amount:received===0x35||received===0x36?next.rupees-data.rupees:received===0x28?next.bombs-(data.bombs||0):0};
}
function makeDungeonTreasureStore(save,commit,facts){
 function open(room,index){return save().data.chests[dungeonChestId(room,index)]===true;}
 function claim(room,index){
  const row=facts.chests[room]?.[index],r=save(),id=dungeonChestId(room,index);
  if(!row||![47,85,260].includes(room))return {ok:false,reason:'No treasure interaction here'};
  if(r.error)return {ok:false,reason:r.error};
  if(r.data.chests[id])return {ok:false,reason:'Already opened'};
  if(row.bigKey)return {ok:false,reason:'The Big Key is required'};
  const g=dungeonItemGrant(r.data,row.item);
  if(!g)return {ok:false,reason:'This item is not active in the 3D build'};
  const next={...g.next,chests:{...g.next.chests,[id]:true},dungeonRoomBits:{...g.next.dungeonRoomBits,[room]:(g.next.dungeonRoomBits?.[room]||0)|(row.mask>>4)}};
  try{commit(next);return {ok:true,room,index,...g,label:DUNGEON_ITEM_NAMES[g.received]};}
  catch{return {ok:false,reason:'Could not save. Nothing was collected.'};}
 }
 function collect(room,source){
  const row=facts.potSecrets[room]?.[source.join(':')],r=save();
  if(![0x07,0x0b,0x0c].includes(row)||r.error)return null;
  const next={...r.data};
  if(row===0x0c)next.magic=Math.min(0x80,(r.data.magic||0)+0x10);
  if(row===0x07)next.rupees=Math.min(999,r.data.rupees+5);
  if(row===0x0b)next.life8=Math.min(r.data.maxLife8||24,(r.data.life8??24)+8);
  try{commit(next);return {code:row,label:row===0x0c?'Small magic':row===0x07?'5 rupees':'Heart'};}catch{return null;}
 }
 const magic=(room,source)=>facts.potSecrets[room]?.[source.join(':')]===0x0c&&!!collect(room,source);
 return {open,claim,magic,collect};
}
function dungeonChestReach(w,c,heading){
 // Local chest fronts face south. Interact from the front, facing north.
 return w.z>c.front+.04&&w.z<c.front+.83&&Math.abs(w.x-c.x)<c.width*.5+.16&&Math.abs(w.y-c.y)<.28&&Math.cos(heading)<-.57;
}
function dungeonPotReach(w,p,heading,max=.88){
 const dx=p.x-w.x,dz=p.z-w.z,d=Math.hypot(dx,dz);
 return d>.20&&d<max&&Math.abs((p.y??0)-w.y)<.32&&(dx*Math.sin(heading)+dz*Math.cos(heading))>.45*d;
}
function dungeonThrowStep(f,dt,free,height){
 const t=Math.min(.74,f.t+dt),x=f.x+f.dx*t*3.4,z=f.z+f.dz*t*3.4;
 const y=f.y+2.2*t-6.6*t*t,wall=!free(x,z);
 return {...f,t,px:wall?f.px:x,pz:wall?f.pz:z,py:y,done:wall||t>=.74||y<=height(x,z)+.12};
}
function dungeonObjMesh(put){
 function face(a,b,c,d,t,k=0){
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const l=Math.hypot(...n);if(l>1e-7)put([a,b,c,d],n.map(x=>x/l),t,k);
 }
 function hull(A,B,col,k=0){for(let i=0;i<4;i++){const j=(i+1)%4;face(A[i],A[j],B[j],B[i],col,k);}}
 const ring=(l,r,n,f,y)=>[[l,y,n],[l,y,f],[r,y,f],[r,y,n]];
 function box(l,r,n,f,y,h,c,k=0){
  const A=ring(l,r,n,f,y),B=ring(l,r,n,f,y+h);hull(A,B,c,k);face(...B,c,k);
 }
 function chest(c,open){
  const {x,z,y,width:w,depth:d}=c,l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2,h=w*.365;
  const wood=[.392,.194,.137],trim=[.73,.49,.13],dark=[.104,.071,.043];
  const A=ring(l,r,n,f,y),B=ring(l,r,n,f,y+h);hull(A,B,wood,5);
  const inB=ring(l+.05,r-.05,n+.05,f-.05,y+h),inA=ring(l+.05,r-.05,n+.05,f-.05,y+.09);
  hull(inB,inA,dark,5);face(...inA,dark,0);
  for(let i=0;i<4;i++){const j=(i+1)%4;face(B[i],B[j],inB[j],inB[i],trim);}
  for(const X of [l+w*.17,r-w*.17]){
   box(X-.033,X+.033,f-.009,f+.013,y+.018,h-.012,trim);
   box(X-.033,X+.033,n-.013,n+.009,y+.018,h-.012,trim);
  }
  const angle=open*1.81,C=Math.cos(angle),S=Math.sin(angle),hy=y+h;
  const P=(X,Y,Z)=>[X,hy+Y*C+Z*S,n+Z*C-Y*S];
  for(let i=0;i<8;i++){
   const a=i/8,b=(i+1)/8,ay=.022+w*.15*Math.sin(Math.PI*a),by=.022+w*.15*Math.sin(Math.PI*b);
   const row=X=>[P(X,ay,a*d),P(X,by,b*d)];
   const [la,lb]=row(l),[ra,rb]=row(r);
   face(la,lb,rb,ra,wood,5);
   face(P(l,0,a*d),P(l,0,b*d),lb,la,wood,5);
   face(P(r,0,b*d),P(r,0,a*d),ra,rb,wood,5);
   for(const X of [l+w*.17,r-w*.17])face(P(X-.031,ay+.007,a*d),P(X-.031,by+.007,b*d),P(X+.031,by+.007,b*d),P(X+.031,ay+.007,a*d),trim);
  }
  face(P(l,0,0),P(r,0,0),P(r,0,d),P(l,0,d),dark);
  face(P(l,0,d),P(r,0,d),P(r,.023,d),P(l,.023,d),trim);
  box(x-.058,x+.058,f-.007,f+.025,y+h-.135,.128,trim);
  box(x-.015,x+.015,f+.024,f+.031,y+h-.094,.055,dark);
 }
 function pottery(o,scale=1){
  const {x,y,z}=o,R=[[0,.16],[.10,.255],[.26,.318],[.44,.23],[.51,.18],[.57,.215],[.57,.155],[.49,.147]];
  const V=(r,i)=>[x+Math.cos(i/12*Math.PI*2)*R[r][1]*scale,y+R[r][0]*scale,z+Math.sin(i/12*Math.PI*2)*R[r][1]*scale];
  for(let r=0;r<R.length-1;r++)for(let i=0;i<12;i++)face(V(r,i+1),V(r,i),V(r+1,i),V(r+1,i+1),r>=5?[.30,.141,.10]:[.656,.382,.222],5);
 }
 function prize(o,id){
  const {x,y,z}=o,g=[.91,.675,.16],blue=[.17,.38,.95];
  if(id===0x12){
   box(x-.113,x+.113,z-.096,z+.096,y,.054,g);box(x-.08,x+.08,z-.064,z+.064,y+.055,.15,[.97,.63,.26]);
   for(const k of [-1,1])box(x+k*.085-.013,x+k*.085+.013,z-.078,z+.078,y+.041,.184,g);
   box(x-.110,x+.110,z-.088,z+.088,y+.21,.040,g);box(x-.039,x+.039,z-.04,z+.04,y+.253,.033,g);
  }else if(id===0xdf){
   box(x-.088,x+.088,z-.071,z+.071,y,.164,[.24,.66,.267]);
   box(x-.056,x+.056,z-.051,z+.051,y+.165,.064,[.44,.81,.356]);
   box(x-.058,x+.058,z-.051,z+.051,y+.229,.024,[.55,.353,.195]);
  }else{
   const t=(id===0x17||id===0xd8)?[.92,.21,.30]:id===0x28?[.20,.22,.28]:id===0x36?[.89,.29,.22]:blue;
   for(const sign of [-1,1]){
    const p=[x,y+.165,z+sign*.073];
    const rim=[[x,y,z],[x+.10,y+.08,z],[x+.10,y+.25,z],[x,y+.33,z],[x-.10,y+.25,z],[x-.10,y+.08,z]];
    for(let i=0;i<6;i++){let a=rim[i],b=rim[(i+1)%6];if(sign>0)[a,b]=[b,a];face(a,b,p,p,t.map(c=>c*(i%2?.75:1)));}
   }
  }
 }
 return {chest,pottery,prize,box};
}
