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
 .replace('h=.68+seed(...a)*.16','h=.95+seed(...a)*.22'),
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
const model=props.models.bush,b0=fromModel(model),h=Math.max(...model.p.map(p=>p[1]));
const trial=structuredClone(model);
trial.p=trial.p.map(([x,y,z])=>{
 // Ground anchor never moves. Upper lobes stay put in plan while the
 // old flattened shoulders rise and round outward into a tall lower skirt.
 const u=Math.max(0,y)/h,wx=1+.085*Math.sin(Math.PI*u),wz=(.72+.095*Math.sin(Math.PI*u));
 const Y=y<0?y:y+.36*Math.pow(u,.82);
 return [x*wx,Y,z*wz];
});
const bush=fromModel(trial);
const cfg={posts:[[-20,-13],[-4,-13],[12,-13]],rails:[[[-20,-13],[-4,-13]],[[-4,-13],[12,-13]]]};
const fence=which=>emit((v,put)=>kits[which]({ox:0,oz:0},cfg,v,put,null,()=>0).fence());
const tallFence=emit((v,put)=>{
 // Same centers and post turning tool, with a single continuous beam rather
 // than overlapping rails at the middle post. Only the actual run ends show
 // end grain; don't repeat an ornamental overhang at every interior post.
 kits.studioFenceKit({ox:0,oz:0},{posts:cfg.posts,rails:[]},v,put,null,()=>0).fence();
 const L=-1.25,R=1.25,Y=.655,H=.083,W=.073,B=.016;
 const perimeter=[[-H+B,-W],[-H,-W+B],[-H,W-B],[-H+B,W],
                  [H-B,W],[H,W-B],[H,-W+B],[H-B,-W]];
 const wood=[[.45,.324,.212],[.61,.462,.30],[.63,.476,.313],[.61,.462,.30],
             [.67,.52,.34],[.71,.56,.365],[.66,.501,.323],[.53,.386,.248]];
 const pt=(x,[y,z],scale=1)=>[x,Y+y*scale,z*scale];
 function surface(q,n,c){put(q,n,c,5);}
 for(let k=0;k<8;k++){
  const j=(k+1)%8;
  const [dy,dz]=perimeter[j].map((q,i)=>q-perimeter[k][i]);
  const len=Math.hypot(dy,dz);
  surface([pt(L,perimeter[k]),pt(R,perimeter[k]),pt(R,perimeter[j]),pt(L,perimeter[j])],
          [0,-dz/len,dy/len],wood[k]);
 }
 for(const [x,sign] of [[L,-1],[R,1]]){
  const tint=[[.63,.457,.296],[.49,.332,.203],[.67,.49,.311],[.54,.369,.23]];
  const radii=[1,.76,.58,.36,0];
  for(let band=0;band<4;band++)for(let k=0;k<8;k++){
   const j=(k+1)%8,a=perimeter[k],b=perimeter[j],t=radii[band],u=radii[band+1];
   const q=[pt(x,a,t),pt(x,b,t),pt(x,b,u),pt(x,a,u)];
   surface(sign<0?q:[...q].reverse(),[sign,0,0],tint[band]);
  }
 }
});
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
 bush:{name:'Bush',ref:'Original green bush stamp',note:'The sprite shows a crown above the visible lower leaves, not a footprint. The trial rises at the same ground pivot and uses less depth than the flat study. Hidden depth is inferred.',crop:[bx,bz,bx+bw,bz+bw],at:[8,13.5],angle:52,base:b0,trial:bush},
 fence:{name:'Post fence',ref:'Original east–west fence in the Kakariko Maze',note:'The same post spacing, with taller posts and a single beam raised above the grass. The beam projects through the two end posts and has cut end grain. The exposed ends are a studio interpretation, not a change to the game.',crop:[142,2703,184,2724],at:[22,14],angle:52,base:fence('environmentKit'),trial:tallFence},
 door:{name:'Cottage door',ref:'Original west cottage doorstep, frame and door',note:'The original separates the warm arch from darker upright jambs. The study makes the uprights taller, separates the boards and models the little heart and latch visible in the sprite. The existing doorway is untouched.',crop:[189,1890,225,1928],at:[19,31],angle:46,base:door(false),trial:door(true)},
 tree:{name:'Rooted oak',ref:'Original Castle West oak stamp',note:'The existing eight roots stay put. This crown study rounds out the canopy shoulder. The sprite shows three front root groups; the rear roots are an interpretation.',crop:[tx-3,tz-2,tx+67,tz+84],at:[35,63],angle:52,base:tree,trial:treeTrial},
};
for(const k of ['small','large','pile']){
 const [x,z,w]=props.sources[k];
 const shared=fromModel(props.models[k]);
 B[k]={name:{small:'Small stone',large:'Large stone',pile:'Stone pile'}[k],ref:'Original Light World stone stamp',note:'Existing sprite-fit geometry. Included as a baseline for the next pass, not an approved new version.',crop:[x,z,x+w,z+w],at:[w/2,w*.73],angle:52,base:shared};
}
assert(B.bush.trial.p.length===B.bush.base.p.length);
assert(dims(bush)[1][1]>.65&&dims(bush)[1][0]===dims(b0)[1][0]);
assert(dims(bush)[2][1]-dims(bush)[2][0]<.85*(dims(b0)[2][1]-dims(b0)[2][0]));
assert(dims(tallFence)[1][1]>dims(B.fence.base)[1][1]+.22);
assert(dims(tallFence)[0][0]===-1.25&&dims(tallFence)[0][1]===1.25);
for(const x of [-1.25,1.25])assert(tallFence.p.some((v,i)=>i%3===0&&v===x&&tallFence.n[i]===Math.sign(x)));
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
