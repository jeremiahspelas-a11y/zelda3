import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const r='kakariko-connected/live-house/environment/',src=r+'asset-studio/';
const site='kakariko-reference/private-site/dist/connected-village/';
const app=fs.readFileSync(site+'index.html','utf8');
const props=JSON.parse(app.match(/const ROM_PROP=(.*);/)[1]);
const wide=JSON.parse(app.match(/const WIDE_LIGHT=(.*);/)[1]);
const data=JSON.parse(app.slice(app.indexOf('const data=')+11).split(';const material=')[0]);

function stream(v,dx=0,dz=0){
 const p=[],c=[],n=[];
 assert(v.length%30===0);
 for(let i=0;i<v.length;i+=10){
  p.push(v[i]-dx,v[i+1],v[i+2]-dz);c.push(...v.slice(i+3,i+6));
  n.push(...v.slice(i+7,i+10));
 }
 return {p:p.map(snap),c:c.map(snap),n:n.map(snap)};
}
function snap(x){return Math.round(x*10000)/10000;}
const read=n=>fs.readFileSync(r+n,'utf8');
const kits=vm.runInNewContext([read('rom-props.js'),read('kit.js'),read('radial-oak.js'),
 read('kit.js').replace('function environmentKit','function studioFenceKit')
 .replace('rail(p,q,aY+.44,bY+.43,.056,.096,c);','rail(p,q,aY+.43,bY+.43,.062,.115,c);')
 .replace('    rail(p,q,aY+.25,bY+.25,.045,.069,shade(c,.83));',''),
 '({environmentKit,studioFenceKit,radialOakStudy,castleOakPlacement,romPropDraw})'].join('\n'));
function emit(fn){
 const v=[];
 const put=(q,n,c,m)=>{for(const i of [0,1,2,0,2,3])v.push(...q[i],...(Array.isArray(c[0])?c[i]:c),m,...(Array.isArray(n[0])?n[i]:n));};
 fn(v,put);return stream(v);
}
function fromModel(m){const v=[];kits.romPropDraw(m,0,0,0,v);return stream(v);}
function meshNormals(p){const n=[];for(let i=0;i<p.length;i+=9){
 const [x,y,z]=p.slice(i,i+3),[a,b,c]=p.slice(i+3,i+6).map((v,k)=>v-[x,y,z][k]),
 [d,e,f]=p.slice(i+6,i+9).map((v,k)=>v-[x,y,z][k]);
 const N=[b*f-c*e,c*d-a*f,a*e-b*d],L=Math.hypot(...N)||1;
 for(let q=0;q<3;q++)n.push(...N.map(v=>snap(v/L)));
 }return n;}
const model=props.models.bush,b0=fromModel(model);
const [bushX,bushZ,bushSize]=props.sources.bush;
// Read the exact 16x16 source crop during build. Dark areas inside the
// silhouette are gaps/shading between lobes, not missing plant material.
const stamp=JSON.parse(execFileSync('python',['-c',
 'from PIL import Image; import sys,json; f,x,z,w=sys.argv[1:]; x,z,w=map(int,(x,z,w)); a=Image.open(f).convert("RGB").crop((x,z,x+w,z+w)); print(json.dumps(list(a.getdata())))',
 site+'world/overworld-light.png',bushX,bushZ,bushSize],{encoding:'utf8'}));
// Only color entries from the visible green pixels; the neutral pixels
// represent negative space on the sprite, not a third leaf paint.
const greens=[...new Map(stamp.filter(([r,g,b])=>g>r+35&&g>b+35)
 .map(rgb=>[rgb.join(','),rgb])).values()].sort((a,b)=>a[1]-b[1]);
assert.equal(greens.length,2,'expected the two original leaf colors');
function spriteBush(){
 const n=64,cx=8,cz=8.5,px=(x,z)=>stamp[Math.max(0,Math.min(15,z))*16+Math.max(0,Math.min(15,x))];
 const tau=Math.PI*2,angles=Array.from({length:n},(_,k)=>k*tau/n);
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const raw=angles.map(a=>{
  let last=0;
  for(let r=.25;r<12;r+=.10){
   const x=Math.floor(cx+r*Math.cos(a)),z=Math.floor(cz+r*Math.sin(a));
   if(x>=0&&x<16&&z>=0&&z<16&&px(x,z)[1]>85)last=r;
  }
  return last;
 });
 const edge=angles.map((_,k)=>[-3,-2,-1,0,1,2,3].reduce((v,d)=>v+(4-Math.abs(d))*raw[(k+d+n)%n],0)/16/16);
 // Centers of the four directional leaf masses, traced in sprite pixels.
 // Opposite backs are inferred, but take their bearings from the same motif.
 const leaves=[[4.5,6],[11.5,6],[4.5,10.2],[11.5,10.2]].map(([x,z])=>Math.atan2(z-cz,x-cx));
 // The little green tips on either shoulder of each primary mass get
 // their own shallow lobes, but share edges with the main surface.
 const offsets=[[.31,-.34],[.29,-.35],[.32,-.33],[.35,-.30]];
 const sprays=leaves.flatMap((a,k)=>offsets[k].map((d,j)=>[a+d,.79+.12*Math.sin(k*3.1+j*1.7),k,j]));
 const p=[],f=[],c=[];
 function add(x,y,z,r,a,t,lobe){
  const u=cx+Math.cos(a)*r*16,v=cz+Math.sin(a)*r*16;
  // A one-pixel-wide filter preserves the broad green and shadow pattern
  // while avoiding a checkerboard of jagged pixel edges on rotating faces.
  let ink=0,sum=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const sx=Math.floor(u)+i,sz=Math.floor(v)+j;
   const q=px(sx,sz),w=Math.exp(-.85*((u-sx-.5)**2+(v-sz-.5)**2));
   ink+=w*(q[1]>140?1:q[1]>85?.55:0);sum+=w;
  }
  const q=ink/sum,lit=clamp(.01+.82*q+.13*t+.18*lobe);
  const color=[22+56*lit,50+114*lit,29+48*lit];
  p.push([x,y,z]);c.push(color.map(Math.round));
 }
 // One skin from the ground contact through the rounded shoulder and
 // projecting lip, then back to the taller central leaf. No separate blades.
 const rings=[
  [.63,-.03,0,0],[.78,.015,.03,0],[.89,.095,.05,.025],[.99,.191,.07,.055],
  [.99,.283,.10,.072],[.90,.374,.12,.13],[.78,.469,.13,.15],[.63,.561,.105,.13],
  [.49,.625,.071,.09],[.34,.679,.04,.065],[.22,.753,.017,.023],[.11,.785,.005,.006]
 ];
 for(const [j,[rad,y,push,relief]] of rings.entries())for(const [k,a] of angles.entries()){
  const t=j/(rings.length-1);
  const lobe=Math.max(...leaves.map(b=>Math.pow(Math.max(0,Math.cos(a-b)),44)));
  const small=Math.max(...sprays.map(([b,w,i,j])=>{
   const tier=Math.exp(-((t-(.38+.16*j+.027*Math.sin(i*1.9)))**2)/.045);
   return w*tier*Math.pow(Math.max(0,Math.cos(a-b+(t-.42)*.13)),96);
  }));
  const flare=1+.225*Math.sin(Math.PI*t)**1.35;
  const r=rad*(.61*edge[k]+.39*.47)*flare+push*(lobe-.28)+.174*small*Math.sin(Math.PI*t);
  const rise=relief*(lobe-.29)+.116*small*Math.sin(Math.PI*t);
  add(r*Math.cos(a),y+rise,r*Math.sin(a),r/flare,a,t,clamp(lobe+.98*small));
 }
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
  const a=j*n+k,b=j*n+(k+1)%n;f.push([a,a+n,b+n],[a,b+n,b]);
 }
 const ground=p.length;add(0,-.03,0,0,0,0,0);
 const top=p.length;add(0,.795,0,0,0,1,1);
 const end=(rings.length-1)*n;
 for(let k=0;k<n;k++){const next=(k+1)%n;f.push([ground,k,next],[top,end+next,end+k]);}
 // The cached in-game normal builder expects consistently wound indexed faces.
 const edges=new Map();
 for(const face of f)for(let k=0;k<3;k++){
  const a=face[k],b=face[(k+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');
  const [count,balance]=edges.get(key)??[0,0];edges.set(key,[count+1,balance+Math.sign(a-b)]);
 }
 assert([...edges.values()].every(([n,b])=>n===2&&b===0),'closed single mesh');
 return {p,f,c,mat:model.mat};
}
function layeredBush(){
 const m=spriteBush();
 // Retain the stamp's original green family on the planted inner cushion.
 // It's narrowed to sit behind the tiers instead of capping their edges.
 m.p=m.p.map(([x,y,z])=>[x*.64,y<=0?y:y*.87,z*.64]);
 m.c=m.c.map(()=>greens[0]);
 const steps=12,ribs=[0,.76,1.40,Math.PI/2,1.74,2.38,Math.PI,3.93,4.71,5.50],arc=ribs.length,tau=Math.PI*2,seeds=[];
 function leaf(a,r,y,L,W,drop,arch,light,curl){
  const start=m.p.length;
  const radial=[Math.cos(a),Math.sin(a)],side=[-radial[1],radial[0]];
  function add(t,b,end=false){
   const swell=end?0:Math.sin(Math.PI*t)**1.15*(1.17-.28*t);
   const cross=Math.cos(b),up=Math.sin(b);
   const s=W*swell*cross+curl*t*t;
   const R=r+t*L,Y=y-drop*t**1.36+arch*Math.sin(Math.PI*t)+
    (.031+.012*light)*swell*up-.045*cross*cross*swell+
    .009*swell*Math.max(0,up)*Math.exp(-140*cross*cross);
   m.p.push([R*radial[0]+s*side[0],Y,R*radial[1]+s*side[1]]);
   const vein=Math.exp(-140*cross*cross)*Math.max(0,up)*Math.sin(Math.PI*t)**.35;
   const v=(.18+.66*t+.13*vein-.075*Math.abs(cross))*light*(up<0?.69:1);
   m.c.push(greens[v>.56?1:0]);
  }
  add(0,0,true);
  for(let i=1;i<steps;i++)for(let j=0;j<arc;j++)add(i/steps,ribs[j]);
  const end=m.p.length;add(1,0,true);
  for(let j=0;j<arc;j++){
   const k=(j+1)%arc;
   m.f.push([start,start+1+j,start+1+k]);
   for(let i=0;i<steps-2;i++){
    const p=start+1+i*arc+j,q=start+1+i*arc+k;
    m.f.push([p,p+arc,q+arc],[p,q+arc,q]);
   }
   m.f.push([end,end-arc+k,end-arc+j]);
  }
  let vol=0;
  for(let i=m.f.length-(steps-1)*2*arc;i<m.f.length;i++){
   const [a,b,c]=m.f[i].map(k=>m.p[k]);
   vol+=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
  }
  assert(vol>0,'leaf closed with outward winding');seeds.push(start);
 }
 // The picture reads as a four-point crown above smaller interleaved
 // leaves. Side leaves hang downward like shingles; no flat cards.
 const tiers=[
  [9,.28,.142,.30,.335,.139,.285,.055,.62],
  [9,.47,.118,.43,.453,.164,.269,.065,.73],
  [8,.17,.085,.565,.500,.162,.217,.078,.85],
  [8,.392,.058,.688,.466,.133,.125,.066,.92],
  [4,0,.018,.766,.527,.173,.108,.058,1.14],
  [4,Math.PI/4,.018,.802,.374,.122,.088,.048,1.18]
 ];
 for(const [row,[count,shift,r,y,L,W,drop,arch,light]] of tiers.entries())for(let j=0;j<count;j++){
  const seed=(j+1)*7.74+row*13.51,main=row>=4;
  leaf(j*tau/count+shift+(main?0:.043*Math.sin(seed)),r,y+.009*Math.cos(seed),
   L*(1+.038*Math.sin(seed*2.2)),W*(1+.055*Math.sin(seed)),drop,arch,
   light*(1+.065*Math.cos(seed*1.57)),main?.008*Math.sin(seed):.042*Math.sin(seed));
 }
 assert.equal(seeds.length,42);
 return m;
}
const bush=fromModel(layeredBush());
const cfg={posts:[[-20,-13],[-4,-13],[12,-13]],rails:[[[-20,-13],[-4,-13]],[[-4,-13],[12,-13]]]};
const fence=which=>emit((v,put)=>kits[which]({ox:0,oz:0},cfg,v,put,null,()=>0).fence());
const fenceCrop=[142,2703,184,2724];
// Rows 1–15 contain the three stakes and their beam, without the separate
// tan prop at the bottom of the crop. Read wood swatches, not grass/outline.
const fenceStamp=JSON.parse(execFileSync('python',['-c',
 'from PIL import Image; import sys,json; a=Image.open(sys.argv[1]).convert("RGB").crop(tuple(map(int,sys.argv[2:]))); print(json.dumps(list(a.getdata())))',
 site+'world/overworld-light.png',...fenceCrop],{encoding:'utf8'}));
const woods=[...new Map(fenceStamp.slice(42,16*42).filter(([r,g,b])=>r>g+8&&g>b+12)
 .map(c=>[c.join(','),c])).values()].sort((a,b)=>a[0]-b[0]);
assert.equal(woods.length,3);
const wood=i=>woods[i].map(c=>c/255);
function roundFence(){
 const beam=emit((v,put)=>kits.studioFenceKit({ox:0,oz:0},{posts:[],rails:cfg.rails},v,put,null,()=>0).fence());
 // Rails keep the existing shape and height; repaint only their surfaces.
 for(let i=0;i<beam.p.length;i+=3)beam.c.splice(i,3,...wood(beam.n[i+1]>.5?2:beam.n[i+2]<0?0:1).map(snap));
 const m={p:[],c:[],n:[]},n=24,tau=Math.PI*2;
 const point=(x,y,r,theta)=>[x+r*Math.cos(theta),y,r*Math.sin(theta)];
 const nd=(theta,slope=0)=>{const len=Math.hypot(1,slope);return [Math.cos(theta)/len,slope/len,Math.sin(theta)/len];};
 const vert=(p,n,i)=>{m.p.push(...p.map(snap));m.n.push(...n.map(snap));m.c.push(...wood(i).map(snap));};
 for(const [a,z] of cfg.posts){
  const x=(a+4)/16,seed=Math.sin(a*12.9898+z*78.233+40.41)*43758.5453;
  const h=.68+(seed-Math.floor(seed))*.16;
  const rings=[[0,.166],[.052,.181],[h-.043,.181],[h,.152],[h+.003,.108],[h+.003,.055]];
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
   const theta=k*tau/n,phi=(k+1)*tau/n,[y,r]=rings[j],[Y,R]=rings[j+1];
   const p=point(x,y,r,theta),q=point(x,y,r,phi),P=point(x,Y,R,theta),Q=point(x,Y,R,phi);
   const [left,right]=j>=3?[[0,1,0],[0,1,0]]:[nd(theta,(r-R)/(Y-y)),nd(phi,(r-R)/(Y-y))];
   const tone=j===0?0:j===1?(k%7===2?0:1):j===2?2:j===3?2:1;
   for(const [v,n] of [[p,left],[P,left],[Q,right],[p,left],[Q,right],[q,right]])vert(v,n,tone);
  }
  for(const [j,sign,tone] of [[0,-1,0],[rings.length-1,1,2]]){
   const [y,r]=rings[j],normal=[0,sign,0];
   for(let k=0;k<n;k++){
    vert([x,y,0],normal,tone);
    vert(point(x,y,r,(k+(sign===1?1:0))*tau/n),normal,tone);
    vert(point(x,y,r,(k+(sign===1?0:1))*tau/n),normal,tone);
   }
  }
 }
 for(const k of ['p','c','n'])m[k].push(...beam[k]);
 return m;
}
const stakeFence=roundFence();
const doorParts=data.parts.filter(([name])=>/^west cottage (door|arch frame|timber jamb)$/.test(name));
assert.equal(doorParts.length,13);
function door(study){
 const p=[],c=[];
 const sample={door:[140,101,60],timber:[98,75,52],frame:[166,132,84]};
 for(const [name,v,f,rgb] of doorParts){
  const frame=name.includes('arch frame'),jamb=name.includes('timber jamb');
  const target=sample[frame?'frame':jamb?'timber':'door'];
  for(const face of f)for(const i of face){
   const [x,y,z]=v[i],center=x+18.995895;
   p.push(snap(center*(study&&frame?1.07:1)),snap(y*(study?1.12:1)),snap(z+7.924));
   c.push(...rgb.map((v,k)=>snap((study?.33*v+.67*target[k]:v)/255)));
  }
 }
 if(study){
  const tri=(a,b,d,t)=>{for(const v of [a,b,d]){p.push(...v.map(snap));c.push(...t.map(n=>snap(n/255)));}};
  const panel=(l,b,r,t,z,col)=>{
   const A=[l,b,z],B=[r,b,z],D=[l,t,z],E=[r,t,z];
   tri(A,B,E,col);tri(A,E,D,col);
  };
  // Split the visual surface into upright boards, then model the source
  // heart and dark latch. The shapes are geometry, not a sprite decal.
  const colors=[[145,106,62],[164,122,73],[155,116,68],[131,94,53]];
  for(let j=0;j<4;j++)panel(-.385+j*.195,.035,-.385+j*.195+.183,1.16,.009,colors[j]);
  const heart=[[-.163,.98],[-.168,1.06],[-.115,1.115],[-.058,1.119],[0,1.084],[.058,1.119],[.115,1.115],[.168,1.06],[.163,.98],[0,.837]].reverse();
  for(let j=0;j<heart.length;j++){
   const a=heart[j],b=heart[(j+1)%heart.length];
   const rim=([x,y])=>[x*1.14,.98+(y-.98)*1.13,.013];
   const P=[...a,.017],Q=[...b,.017];
   tri([0,.98,.017],P,Q,[54,48,34]);
   tri(P,rim(a),rim(b),[108,77,45]);tri(P,rim(b),Q,[108,77,45]);
  }
  panel(.142,.397,.30,.66,.017,[76,59,39]);panel(.175,.45,.265,.556,.026,[155,122,69]);
  panel(.199,.482,.244,.523,.035,[77,61,39]);
 }
 return {p,c,n:meshNormals(p)};
}
const record=wide.radialOak.instances[0],place=kits.castleOakPlacement(record);
const tree=emit((v,put)=>kits.radialOakStudy(wide.radialOak,0,0,0,()=>0,put,'even',place.seed));
const treeTrial=structuredClone(tree);
for(let i=0;i<treeTrial.p.length;i+=3){
 const [x,y,z]=tree.p.slice(i,i+3);
 // Canopy study only: round the crown through its shoulder without
 // touching the accepted trunk and eight roots.
 const w=Math.max(0,Math.min(1,(y-1.9)/1.4));
 const b=.075*Math.sin(Math.PI*.75*w);
 treeTrial.p[i]=snap(x*(1+b));treeTrial.p[i+1]=snap(y+.18*w*w);treeTrial.p[i+2]=snap(z*(1+b));
}

const dims=m=>[0,1,2].map(k=>{
 let a=Infinity,b=-Infinity;for(let i=k;i<m.p.length;i+=3){a=Math.min(a,m.p[i]);b=Math.max(b,m.p[i]);}
 return [snap(a),snap(b)];
});
const [tx,tz]=wide.trees[27].find(d=>d[0]===wide.radialOak.placement[0]&&d[1]===wide.radialOak.placement[1]).slice(5);
const [bx,bz,bw]=props.sources.bush;
const B={
 bush:{name:'Bush',ref:'Original green bush stamp',palette:greens,note:'Four smaller crown leaves alternate with a second, even smaller set. The two leaf greens are sampled directly from the original sprite. Lighting adds the 3D shadows.',crop:[bx,bz,bx+bw,bz+bw],at:[8,13.5],angle:52,base:b0,trial:bush},
 fence:{name:'Post fence',ref:'Original east–west fence in the Kakariko Maze',palette:woods,note:'Thick round stakes with flat, cut-log ends. The post centers and single crossrail stay put. The wood colors come directly from the sprite.',crop:fenceCrop,at:[22,14],angle:52,base:fence('environmentKit'),trial:stakeFence},
 door:{name:'Cottage door',ref:'Original west cottage doorstep, frame and door',note:'The original separates the warm arch from darker upright jambs. The study makes the uprights taller, separates the boards and models the little heart and latch visible in the sprite. The existing doorway is untouched.',crop:[189,1890,225,1928],at:[19,31],angle:46,base:door(false),trial:door(true)},
 tree:{name:'Rooted oak',ref:'Original Castle West oak stamp',note:'The existing eight roots stay put. This crown study rounds out the canopy shoulder. The sprite shows three front root groups; the rear roots are an interpretation.',crop:[tx-3,tz-2,tx+67,tz+84],at:[35,63],angle:52,base:tree,trial:treeTrial},
};
for(const k of ['small','large','pile']){
 const [x,z,w]=props.sources[k];
 const shared=fromModel(props.models[k]);
 B[k]={name:{small:'Small stone',large:'Large stone',pile:'Stone pile'}[k],ref:'Original Light World stone stamp',note:'Existing sprite-fit geometry. Included as a baseline for the next pass, not an approved new version.',crop:[x,z,x+w,z+w],at:[w/2,w*.73],angle:52,base:shared};
}
assert(B.bush.trial.p.length>B.bush.base.p.length);
assert(dims(bush)[1][1]>.65&&dims(bush)[1][0]===dims(b0)[1][0]);
assert(dims(bush)[1][1]>.78);
assert(dims(bush)[0][1]-dims(bush)[0][0]>1.11,'wider fan');
assert(Math.max(...bush.p.filter((_,i)=>i%3===2))>.43);
assert(dims(stakeFence)[2][1]>.17&&dims(stakeFence)[2][0]<-.17);
assert(Math.abs(dims(stakeFence)[1][1]-dims(B.fence.base)[1][1])<.01);
assert(B.door.trial.p.length>B.door.base.p.length);
for(let i=0;i<tree.p.length;i+=3)if(tree.p[i+1]<=1.9)assert.deepEqual(treeTrial.p.slice(i,i+3),tree.p.slice(i,i+3));
for(const [id,a] of Object.entries(B)){
 a.dim=dims(a.base);if(a.trial)a.trialDim=dims(a.trial);
 assert([...a.base.p,...a.base.n].every(Number.isFinite));
 assert(!a.trial||[...a.trial.p,...a.trial.n].every(Number.isFinite));
}
const out=site+'asset-studio/';fs.mkdirSync(out,{recursive:true});
const index={};
for(const [id,{base,trial,...a}] of Object.entries(B)){
 index[id]={...a,hasTrial:!!trial};
 fs.writeFileSync(out+id+'-geometry.json',JSON.stringify({base,trial}));
}
fs.writeFileSync(out+'studio.json',JSON.stringify(index));
for(const f of ['index.html','viewer.mjs'])fs.copyFileSync(src+f,out+f);
execFileSync('python',[src+'proof.py',out,site+'world/overworld-light.png'],{stdio:'inherit'});
console.log(Object.entries(B).map(([k,a])=>[k,a.dim,a.trialDim]));
