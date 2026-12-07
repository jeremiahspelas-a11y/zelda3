const romDrops=makeRomDropRules(ROM_DROP_SPEC),revealedProps=new Set(),activeRomDrops=[];
let romDropBuffer=null;
const pickupNames={217:'Green rupee',220:'Bomb',216:'Heart',227:'Fairy',62:'Rock crab',121:'Bee'};
function originalDropOrigin(o){
 if(o.lesson)return null;
 if(o.rec)return [o.rec[1],o.rec[2]];
 // Authored village instances already carry the audited native stem position.
 if(o.i!==undefined&&Number.isFinite(o.x)&&Number.isFinite(o.z))
  return [Math.floor(o.x+32)*16,Math.floor(o.z+128)*16];
 return null;
}
function specialRomReveal(o){
 const p=originalDropOrigin(o);
 return p&&romDrops.at(...p)>=128;
}
function spawnOriginalDrop(o,now){
 const p=originalDropOrigin(o);if(!p)return;
 const key=p.join(',');
 if(revealedProps.has(key))return;
 revealedProps.add(key);
 const drop=romDrops.reveal(...p,now);
 if(!drop||!pickupNames[drop.sprite])return;
 activeRomDrops.push({...drop,x:o.x,y:o.y,z:o.z,start:now});
}
function drawOriginalDrops(gl,attr,restore,now){
 if(!propOutdoors()||cameraMode==='map'||!activeRomDrops.length)return;
 const out=[];
 const tint=(c,f)=>c.map(v=>v*f);
 const tri=(a,b,c,color,kind=0)=>{
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
  for(const p of [a,b,c])out.push(...p,...color,kind,...n.map(x=>x/l));
 };
 const panels=(center,r,h,col,N=7)=>{
  const C=(i,radius,h)=>[center[0]+Math.cos(i/N*6.283)*radius,center[1]+h,center[2]+Math.sin(i/N*6.283)*radius];
  const peak=[center[0],center[1]+h,center[2]];
  for(let i=0;i<N;i++){
   const a=C(i,r,.30*h),b=C(i+1,r,.30*h),c=C(i+1,r*.94,.69*h),d=C(i,r*.94,.69*h);
   const tone=tint(col,i%2?.87:1.04);
   tri(a,b,c,tone);tri(a,c,d,tone);tri(d,c,peak,col);
   tri([center[0],center[1]-.01,center[2]],b,a,tint(col,.85));
  }
 };
 for(let i=activeRomDrops.length-1;i>=0;i--){
  const d=activeRomDrops[i],age=(now-d.start)*.001,id=d.sprite;
  if(age>(id===62||id===121?9:23)){activeRomDrops.splice(i,1);continue;}
  if(Math.hypot(d.x-walker.x,d.z-walker.z)>28)continue;
  const t=Math.min(1,age/.40),y=d.y+.09+(d.hop/16)*Math.sin(Math.PI*t)*.32+.04*Math.sin(age*7);
  const passive=id===62||id===121;
  const x=d.x+(passive?Math.sin(age*3)*.18:0),z=d.z+(passive?Math.cos(age*3)*.18:0);
  if(!passive&&age>.29&&Math.hypot(walker.x-x,walker.z-z)<.38&&Math.abs(walker.y-d.y)<.57){
   if(collectOriginalDrop(id)){activeRomDrops.splice(i,1);msg(pickupNames[id]+' collected');refresh();continue;}
  }
  const A=age*2.4;
  const at=(u,v,w)=>[x+u*Math.cos(A)+w*Math.sin(A),y+v,z+w*Math.cos(A)-u*Math.sin(A)];
  if(id===217){
   const ring=[[0,.35],[.125,.24],[.125,.11],[0,0],[-.125,.11],[-.125,.24]];
   for(let j=0;j<6;j++){
    const a=ring[j],b=ring[(j+1)%6];
    for(const [sign,c] of [[1,[.20,.87,.30]],[-1,[.10,.63,.21]]])
     tri(at(...a,0),at(...b,0),at(0,.17,sign*.078),tint(c,j%2?.81:1.04),49);
   }
  }else if(id===216){
   const ring=[[0,0],[.15,.147],[.167,.223],[.124,.275],[.058,.276],[0,.21],[-.058,.276],[-.124,.275],[-.167,.223],[-.15,.147]];
   for(let j=0;j<ring.length;j++)for(const sign of [-1,1])
    tri(at(...ring[j],0),at(...ring[(j+1)%ring.length],0),at(0,.125,sign*.055),j%2?[.92,.13,.18]:[1,.24,.25]);
  }else if(id===220){
   panels([x,y,z],.128,.226,[.15,.23,.33],9);
   panels([x+.006,y+.213,z],.060,.055,[.69,.59,.40],6);
   const flicker=.025+.020*Math.sin(age*29);
   tri([x-.036,y+.265,z],[x+.020,y+.259,z],[x+.064,y+.294+flicker,z],[1,.59,.15],49);
  }else if(id===227||id===121){
   const lift=id===227?.43:.32,flap=Math.sin(age*29)*.106;
   panels([x,y+lift,z],id===227?.059:.063,.12,id===227?[1,.51,.71]:[.91,.70,.19],7);
   for(const k of [-1,1]){
    const c=id===227?[.96,.86,1]:[.80,.82,.65];
    tri([x,y+lift+.06,z],[x+k*.145,y+lift+.15+flap,z+.009],[x+k*.095,y+lift+.008-flap,z+.064],c,49);
    tri([x,y+lift+.06,z],[x+k*.095,y+lift+.008-flap,z+.064],[x+k*.10,y+lift+.135+flap,z-.072],c,49);
   }
  }else{
   panels([x,y-.04,z],.108,.15,[.70,.32,.25]);
   for(const k of [-1,1]){
    panels([x+k*.121,y-.005,z+.04],.049,.068,[.93,.49,.33],5);
    const leg=Math.sin(age*12)*.037;
    for(let j=-1;j<2;j++)tri([x+k*.063,y,z+j*.049],[x+k*.184,y-.022,z+j*.049+leg],[x+k*.10,y+.027,z+j*.049+.041],[.74,.31,.22]);
   }
  }
 }
 if(!out.length)return;
 romDropBuffer??=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,romDropBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
 for(const [loc,off,size] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
 gl.drawArrays(gl.TRIANGLES,0,out.length/10);restore();
}
function collectOriginalDrop(id){
 const r=lightSave.get();
 if(r.error)return false;
 const s=r.data,next={...s};
 if(id===217)next.rupees=Math.min(999,s.rupees+1);
 else if(id===220)next.bombs=Math.min(10,(Number.isInteger(s.bombs)?s.bombs:0)+1);
 else if(id===216||id===227){
  const hearts=Number.isInteger(s.life8)?s.life8:24;
  next.life8=Math.min(24,hearts+(id===227?56:8));
 }else return false;
 try{localStorage.setItem(LIGHT_SAVE_KEY,JSON.stringify(next));return true;}catch{return false;}
}
