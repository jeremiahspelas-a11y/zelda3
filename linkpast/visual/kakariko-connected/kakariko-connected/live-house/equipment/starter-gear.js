import {STARTER_PIXELS} from './starter-pixels.js';

// Don't recreate Young Link's rig. Fit the original ALttP level-one face and
// palette to his existing left-hand/right-hand/back mounts.
export function mountStarterGear(T,parts,bones){
 const pick=k=>bones.find(b=>b.name.includes(k));
 const left=pick('LeftHand'),right=pick('RightHand'),back=pick('BackLimb');
 if(!left||!right||!back)throw Error('Starter gear joints missing');
 const inv=back.matrixWorld.clone().invert(),bg=new T.Vector3();
 const shieldColors=STARTER_PIXELS.shield.palette.map(c=>c.map(v=>v/255));
 const [blade,gold,steel]=STARTER_PIXELS.sword.palette.map(c=>c.map(v=>v/255));
 let swordTriangles=0,shieldTriangles=0,scabbardTriangles=0;
 const poseHand=([u,v,w])=>[-.11+v,-.044+u,-.075-w];
 const poseBack=([u,v,w])=>bg.set(u-.04,v+2.57,-.68-w).applyMatrix4(inv).toArray();
 const swordLocal=([u,v,w])=>[w,.235+u,-.025+v];
 const sheath=([u,v,w])=>bg.set(-.42+.54*w+.84*u,2.92-.84*w+.54*u,-.63+v).applyMatrix4(inv).toArray();
 function triangulator(gear,bone,pose){
  const bins=new Map();
  return {
   tri(a,b,c,col){
    const name=col.join(',');
    if(!bins.has(name))bins.set(name,{col,points:[]});
    bins.get(name).points.push(...pose(a),...pose(b),...pose(c));
   },
   quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);},
   done(){
    let count=0;
    for(const {col,points} of bins.values()){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3));g.computeVertexNormals();
     const p=g.attributes.position,n=g.attributes.normal;
     count+=p.count/3;
     parts.push({bone,gear,p,n,uv:null,index:null,color:col,count:p.count,map:null,a:0});
    }
    return count;
   }
  };
 }
 function shield(mesh){
  const {pixels}=STARTER_PIXELS.shield,sx=.187,sy=.175;
  const at=(x,y)=>pixels[y]?.[x]??0;
  const pt=(x,y,face)=>[(x-8)*sx,(9.67-y)*sy,face?.12-.0065*(x-8)**2+.016*Math.cos((y-8)*.3):-.048];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const i=at(x,y);if(!i)continue;
   const a=[x,y],b=[x+1,y],c=[x+1,y+1],d=[x,y+1];
   const poly=[a,b,c,d],f=poly.map(v=>pt(...v,true)),r=poly.map(v=>pt(...v,false));
   mesh.quad(f[0],f[3],f[2],f[1],shieldColors[i-4]);
   mesh.quad(r[0],r[1],r[2],r[3],[.24,.143,.096]);
   for(const [k,l,u,v] of [[0,1,x,y-1],[1,2,x+1,y],[2,3,x,y+1],[3,0,x-1,y]])
    if(!at(u,v))mesh.quad(f[k],f[l],r[l],r[k],shieldColors[1]);
  }
 }
 const loft=(m,rings,cols)=>{
  const circum=(x,y,z)=>[[-x,0,z],[0,-y,z],[x,0,z],[0,y,z]];
  const rows=rings.map(r=>circum(...r));
  for(let j=1;j<rows.length;j++)for(let i=0;i<4;i++){
   const k=(i+1)%4;m.quad(rows[j-1][i],rows[j-1][k],rows[j][k],rows[j][i],cols[i%cols.length]);
  }
  const a=rows[0],b=rows.at(-1);m.quad(a[3],a[2],a[1],a[0],cols[0]);m.quad(...b,cols[0]);
 };
 function hilt(m){
  loft(m,[[.07,.05,-.33],[.11,.068,-.28],[.079,.065,-.22],[.08,.062,.10]],[[.21,.15,.10],steel]);
  loft(m,[[.24,.10,.09],[.265,.10,.145],[.18,.093,.207]], [gold,gold.map(v=>v*.78)]);
 }
 const active=triangulator('sword-hand',left,swordLocal);hilt(active);
 loft(active,[[.15,.073,.19],[.142,.063,1.75],[.065,.041,1.97],[.012,.008,2.14]],[blade,steel]);
 swordTriangles=active.done();
 const stow=triangulator('sword-hilt',back,sheath);hilt(stow);stow.done();
 const scabbard=triangulator('starter-scabbard',back,sheath);
 loft(scabbard,[[.18,.09,.17],[.172,.085,1.72],[.095,.075,1.90],[.021,.031,2.02]],[[.29,.17,.105],[.17,.105,.075]]);
 scabbardTriangles=scabbard.done();
 const sh=triangulator('shield-hand',right,poseHand);shield(sh);
 const sb=triangulator('shield-back',back,poseBack);shield(sb);
 shieldTriangles=sh.done();sb.done();
 return {swordTriangles,shieldTriangles,scabbardTriangles,gearSource:'ALttP US level-one sprite reference on Young Link joints'};
}
export function showStarterGear(gear,swordInHand,shieldInHand){
 if(gear==='legacy-gear')return false;
 if(gear==='sword-hand')return swordInHand;
 if(gear==='sword-hilt')return !swordInHand;
 if(gear==='shield-hand')return shieldInHand;
 if(gear==='shield-back')return !shieldInHand;
 return true;
}
