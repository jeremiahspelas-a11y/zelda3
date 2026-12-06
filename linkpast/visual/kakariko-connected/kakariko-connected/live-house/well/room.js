function makeWesternWell(facts){
 const upper=Uint8Array.from(facts.upper.match(/../g),x=>parseInt(x,16));
 const lower=Uint8Array.from(facts.lower.match(/../g),x=>parseInt(x,16));
 const rim=.06,bottom=-1.04,water=bottom+.16,stair=[7.5,9,8.5,10.25];
 const floor=(i,j)=>{
  if(i<0||i>=64||j<0||j>=64)return 0;
  const a=upper[j*64+i],b=lower[j*64+i];
  if(i>=47&&i<=48&&j>=50&&j<=52)return 4;
  if(a===0x1c)return b===0?2:b===9?3:0;
  if(a===0x2a&&i===17&&j>=46&&j<=57)return 5;
  if(a===0x28&&j===45&&i>=18&&i<=29)return 6;
  if(a===0||a===0x8e)return 1;
  return 0;
 };
 const indices=(x,z)=>[Math.floor((x+16)*2),Math.floor((z+16)*2)];
 const cell=(x,z)=>floor(...indices(x,z));
 const clamp=t=>Math.max(0,Math.min(1,t));
 function height(x,z,k=cell(x,z)){
  const [i,j]=indices(x,z);
  if(k===2||k===3)return bottom;
  if(k===4)return bottom+(rim-bottom)*clamp((z-stair[1])/(stair[3]-stair[1]));
  if(k===5||k===6)return rim;
  return rim;
 }
 function at(x,z,r=.17){
  const k=cell(x,z);if(!k)return null;
  for(const [u,v] of [[r,0],[-r,0],[0,r],[0,-r]])if(!cell(x+u,z+v))return null;
  return {x,y:height(x,z,k),z};
 }
 function step(p,dx,dz,now=0){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.05));let q=p;
  for(let i=0;i<n;i++){
   const nx=q.x+dx/n,nz=q.z+dz/n,k=cell(nx,nz),old=cell(q.x,q.z),next=at(nx,nz);
   if((k===5&&dx>0||k===6&&dz>0)&&old===1){
    // Retail marked lips hop over their own wall thickness onto the lower floor.
    // No generic cliff traversal: require a valid landing on the native lower plane.
    for(let d=.45;d<=2.02;d+=.075){
     const x=nx+(k===5?d:0),z=nz+(k===6?d:0),cellAt=cell(x,z),a=at(x,z);
     if(a&&(cellAt===2||cellAt===3))return {...a,reason:'',drop:{fromY:q.y,t0:now}};
    }
    return {...q,reason:'No clear landing'};
   }
   if(!next)return {...q,reason:'Cave wall or obstacle'};
   if((k===5||old===5)&&dx<0||(k===6||old===6)&&dz<0)return {...q,reason:'Use the stairs to climb back up'};
   if(next.y>q.y+.23)return {...q,reason:'Use the stairs to climb back up'};
   if(next.y<q.y-.30&&k!==5&&k!==6)return {...q,reason:'Blocked ledge'};
   q=next;
  }
  return {...q,reason:''};
 }
 function nearChest(p){
  return facts.chests.filter(c=>p.z>=c.z+.36&&p.z<=c.z+1.07&&Math.abs(p.x-c.x)<.56)
   .sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0]??null;
 }
 return {upper,lower,floor,cell,height,at,step,nearChest,facts,rim,bottom,water,stair};
}
function emitWesternWell(m,s,v,put,box,save){
 const stone=[.44,.347,.289],rock=[.28,.225,.2],wet=[.24,.281,.27],copper=[.49,.32,.17],oak=[.38,.204,.118];
 const floorFace=(x,z,u,w,y0,y1,y2,y3,c,mat=0)=>put([[x,y0,z],[x,y1,w],[u,y2,w],[u,y3,z]],[0,1,0],c,mat);
 const wallFace=(x,z,u,w,y,top,shade,n)=>put([[x,y,z],[x,top,z],[u,top,w],[u,y,w]],n,shade,11);
 const nsew=[[0,-1],[0,1],[-1,0],[1,0]];
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){
  const k=m.floor(i,j),x=s.ox+i*.5,z=s.oz+j*.5;
  if(!k)continue;
  const e=.00001,H=(u,w)=>m.height(Math.min(x+.5-e,u+e),Math.min(z+.5-e,w+e),k);
  const y=H(x+.25,z+.25),grain=.89+.15*(.5+.5*Math.sin(i*49.07+j*29.8));
  const c=(k===2||k===3?wet:stone).map(v=>v*grain);
  floorFace(x,z,x+.5,z+.5,H(x,z),H(x,z+.5),H(x+.5,z+.5),H(x+.5,z),c,14);
  if(k===3)floorFace(x,z,x+.5,z+.5,m.water,m.water,m.water,m.water,[.124,.325,.43],6);
  for(const [dx,dz] of nsew){
   const n=m.floor(i+dx,j+dz);
   const xx=x+(dx>0?.5:0),zz=z+(dz>0?.5:0),u=xx+(dz?.5:0),w=zz+(dx?.5:0);
   const prop=(n===0&&m.upper[(j+dz)*64+i+dx]>=0x58&&m.upper[(j+dz)*64+i+dx]<=0x77);
   if(prop){
    floorFace(x+dx*.5,z+dz*.5,x+dx*.5+.5,z+dz*.5+.5,y,y,y,y,stone,14);
    continue;
   }
   if(n===0){
    const height=k===2||k===3?2.75:2.12;
    wallFace(xx,zz,u,w,y,y+height,rock.map(c=>c*grain),[-dx,0,-dz]);
    if((i+j)%2===0)floorFace(Math.min(xx,u)-.045,Math.min(zz,w)-.045,Math.max(xx,u)+.045,Math.max(zz,w)+.045,y+height,y+height,y+height,y+height,[.21,.18,.164],7);
   }else if((k===2||k===3)&&n===1){
    wallFace(xx,zz,u,w,m.bottom,m.rim,[.36,.285,.225],[-dx,0,-dz]);
   }
  }
 }
 // Four solid step treads over the same continuous support function, not decorative planes.
 for(let k=0;k<6;k++){
  const z=m.stair[1]+k*(m.stair[3]-m.stair[1])/6,y=m.height(8,z,4);
  box(7.53,z,.94,.16,.047,[.48,.398,.323],y-.025);
 }
 // Underground mouth of the shaft. Leave the center clear through both ends.
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7,b=(i+1)*Math.PI/7,x=-9.43,z=9.38;
  const X=x+Math.cos(a)*.73,Z=z+Math.sin(a)*.73,U=x+Math.cos(b)*.73,W=z+Math.sin(b)*.73;
  wallFace(X,Z,U,W,1.6,3.25,[.32,.27,.235],[-Math.cos((a+b)*.5),0,-Math.sin((a+b)*.5)]);
 }
 for(const [x,z] of m.facts.pots){
  const n=10,profile=[[.06,.12],[.12,.23],[.34,.25],[.52,.145],[.57,.177]];
  for(let t=1;t<profile.length;t++)for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,P=(k,w)=>[x+Math.cos(w)*k[1],m.rim+k[0],z+Math.sin(w)*k[1]];
   const mid=(a+b)*.5;
   put([P(profile[t-1],a),P(profile[t],a),P(profile[t],b),P(profile[t-1],b)],[Math.cos(mid),.15,Math.sin(mid)],[.55,.34,.22],0);
  }
 }
 for(const c of m.facts.chests){
  const {x,z}=c,open=save.open(c);
  box(x-.43,z-.30,.86,.60,.11,[.329,.23,.16],m.rim-.03);
  box(x-.39,z-.275,.78,.55,.30,oak,m.rim+.08);
  for(const X of [x-.33,x+.24])box(X,z-.286,.09,.58,.34,copper,m.rim+.075);
  if(open){
   box(x-.37,z-.24,.74,.46,.024,[.093,.07,.05],m.rim+.387);
   box(x-.39,z-.29,.78,.11,.40,oak,m.rim+.41);
   for(const X of [x-.32,x+.24])box(X,z-.30,.09,.12,.40,copper,m.rim+.41);
  }else{
   const q=(u,w,y)=>[x+u,m.rim+y,z+w];
   put([q(-.40,-.29,.39),q(-.36,-.16,.61),q(.36,-.16,.61),q(.40,-.29,.39)],[0,.65,-.76],oak,5);
   put([q(-.36,-.16,.61),q(-.36,.16,.61),q(.36,.16,.61),q(.36,-.16,.61)],[0,1,0],[.49,.282,.147],5);
   put([q(-.36,.16,.61),q(-.40,.29,.39),q(.40,.29,.39),q(.36,.16,.61)],[0,.65,.76],oak,5);
   put([q(-.40,-.29,.39),q(-.40,.29,.39),q(-.36,.16,.61),q(-.36,-.16,.61)],[-1,.2,0],oak,5);
   put([q(.40,.29,.39),q(.40,-.29,.39),q(.36,-.16,.61),q(.36,.16,.61)],[1,.2,0],oak,5);
   box(x-.066,z+.287,.132,.035,.14,copper,m.rim+.34);
  }
 }
}

function fitWellMouth(parts){
 const rim=parts.find(p=>p[0]==='well rim'),dark=parts.find(p=>p[0]==='well dark');
 if(!rim||!dark)return;
 // Put the opening directly beneath the original upper approach, without moving the rim sideways.
 for(const mesh of [rim,dark])for(const v of mesh[1])v[2]-=.94;
 const get=(p,k)=>[Math.min(...p[1].map(v=>v[k])),Math.max(...p[1].map(v=>v[k]))];
 const X=get(rim,0),Z=get(rim,2),Y=get(rim,1),ix=get(dark,0),iz=get(dark,2);
 const cx=(X[0]+X[1])/2,cz=(Z[0]+Z[1])/2,rx=(X[1]-X[0])/2,rz=(Z[1]-Z[0])/2,
  hx=(ix[1]-ix[0])/2,hz=(iz[1]-iz[0])/2,bot=Y[0]+.009,top=Y[1],p=[],f=[];
 // Same exterior footprint and opening as the original kit. Chamfer the rim
 // and turn the old dark block into a visible recessed shaft.
 const ring=(a,b,y,d)=>[[a-d,b],[a,b-d],[a,-b+d],[a-d,-b],[-a+d,-b],[-a,-b+d],[-a,b-d],[-a+d,b]]
  .map(([x,z])=>[cx+x,y,cz+z]);
 const rings=[[rx,rz,Y[0],.085],[rx,rz,top-.075,.085],[rx-.075,rz-.075,top,.105],
   [hx+.06,hz+.06,top,.078],[hx,hz,top-.075,.06],[hx,hz,bot,.06]];
 for(const row of rings)p.push(...ring(...row));
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<8;k++){
  const a=j*8+k,b=j*8+(k+1)%8,c=b+8,d=a+8;f.push([a,b,c],[a,c,d]);
 }
 rim[1]=p;rim[2]=f;
 dark[1]=ring(hx,hz,bot+.001,.06);dark[2]=Array.from({length:6},(_,i)=>[0,i+1,i+2]);dark[3]=[27,30,30];
 return {cx,cz,hx,hz,top:top-.075};
}
