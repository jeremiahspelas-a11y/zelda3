import {makeShieldSurfaces} from './shield-surfaces.js';
import {STARTER_PIXELS} from './starter-pixels.js';

// Don't recreate Young Link's rig. Fit the original ALttP level-one face and
// palette to his existing left-hand/right-hand/back mounts.
export function mountStarterGear(T,parts,bones){
 const pick=k=>bones.find(b=>b.name.includes(k));
 const left=pick('LeftHand'),right=pick('RightHand'),back=pick('BackLimb');
 if(!left||!right||!back)throw Error('Starter gear joints missing');
 const inv=back.matrixWorld.clone().invert(),bg=new T.Vector3();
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
 function shield(gear,bone,pose){
  const origin=new T.Vector3(...pose([0,0,0]));
  const dirs=[[1,0,0],[0,1,0],[0,0,1]].map(p=>new T.Vector3(...pose(p)).sub(origin));
  const m=new T.Matrix4().makeBasis(...dirs).setPosition(origin);
  let count=0;
  for(const {rgb,geometry:g} of makeShieldSurfaces(T,'fighter',STARTER_PIXELS.shield.palette)){
   // The historical back socket mirrors Z. Reverse its winding while the
   // normal matrix transforms the smooth vertex normals.
   if(m.determinant()<0){
    const a=g.index.array;
    for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]];
   }
   g.applyMatrix4(m);
   count+=g.index.count/3;
   parts.push({bone,gear,p:g.attributes.position,n:g.attributes.normal,uv:null,index:g.index,
    color:rgb.map(c=>c/255),count:g.index.count,map:null,a:0});
  }
  return count;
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
 shieldTriangles=shield('shield-hand',right,poseHand);
 shield('shield-back',back,poseBack);
 return {swordTriangles,shieldTriangles,scabbardTriangles,gearSource:'ALttP level-one shield; curved steel and enamel on original Young Link sockets'};
}
export function showStarterGear(gear,swordInHand,shieldInHand){
 if(gear==='legacy-gear')return false;
 if(gear==='sword-hand')return swordInHand;
 if(gear==='sword-hilt')return !swordInHand;
 if(gear==='shield-hand')return shieldInHand;
 if(gear==='shield-back')return !shieldInHand;
 return true;
}
