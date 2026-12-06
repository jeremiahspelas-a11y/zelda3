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
const model=props.models.bush,b0=fromModel(model),h=Math.max(...model.p.map(p=>p[1]));
const trial=structuredClone(model);
trial.p=trial.p.map(([x,y,z])=>{
 // Ground anchor never moves. Upper lobes stay put in plan while the
 // old flattened shoulders rise and round outward into a tall lower skirt.
 const u=Math.max(0,y)/h,wx=1+.085*Math.sin(Math.PI*u),wz=(.72+.095*Math.sin(Math.PI*u));
 const Y=y<0?y:y+.36*Math.pow(u,.82);
 return [x*wx,Y,z*wz];
});
// Shaped leaf blades emerging out of the existing foliage. Shorter new
// growth sits high; longer leaves sweep over the rim in irregular bands.
const bush=fromModel(trial);
const skins=[[[.20,.37,.079],[.39,.55,.13]],[[.24,.41,.085],[.45,.61,.155]],[[.25,.40,.076],[.48,.62,.17]]];
function blade(a,root,y,L,W,rise,sweep,palette){
 const pa=[],co=[];
 const rows=[[0,.24],[.22,.75],[.49,1],[.73,.72],[.9,.34],[1,0]];
 const point=(t,w,v)=>{
  const r=root+L*t,b=a+sweep*t;
  return [r*Math.cos(b)-Math.sin(b)*W*w*v,
   y+rise*t+.038*Math.sin(Math.PI*t)+.021*(1-Math.abs(v))*Math.sin(Math.PI*t),
   r*Math.sin(b)+Math.cos(b)*W*w*v];
 };
 const color=(t,v)=>{
  const [dark,light]=palette,m=(v===0?.69:v<0?.34:.46)+.19*t;
  return dark.map((d,k)=>snap(d+(light[k]-d)*m));
 };
 const v=(row,k)=>[point(...rows[row],k),color(rows[row][0],k)];
 const face=(...tri)=>{for(const [p,c] of tri){pa.push(...p.map(snap));co.push(...c);}};
 for(let i=0;i<rows.length-1;i++)for(const k of [-1,0]){
  face(v(i,k),v(i,k+1),v(i+1,k+1));
  if(i<rows.length-2)face(v(i,k),v(i+1,k+1),v(i+1,k));
 }
 bush.p.push(...pa);bush.c.push(...co);bush.n.push(...meshNormals(pa));
}
for(const [row,count,root,y,L,w,rise] of [[0,8,.27,.25,.29,.085,-.09],[1,7,.23,.43,.28,.083,.007],[2,5,.145,.58,.24,.075,.11],[3,3,.068,.66,.159,.065,.148]]){
 for(let i=0;i<count;i++){
  const q=row*11+i,a=Math.PI*2*i/count+row*.59+Math.sin(q*4.3)*.13;
  blade(a,root,y+.021*Math.cos(q*4),L*(1+.14*Math.sin(q*2.3)),w*(1+.13*Math.cos(q*6.7)),rise+.031*Math.sin(q*5.6),.17*Math.cos(q*2.8),skins[(row+i)%skins.length]);
 }
}
const cfg={posts:[[-20,-13],[-4,-13],[12,-13]],rails:[[[-20,-13],[-4,-13]],[[-4,-13],[12,-13]]]};
const fence=which=>emit((v,put)=>kits[which]({ox:0,oz:0},cfg,v,put,null,()=>0).fence());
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
 bush:{name:'Bush',ref:'Original green bush stamp',note:'Curved leaf tips project from the sides and lift through the crown. The base stays planted at the sprite contact. Compare the side and orbit views for height and leaf spread.',crop:[bx,bz,bx+bw,bz+bw],at:[8,13.5],angle:52,base:b0,trial:bush},
 fence:{name:'Post fence',ref:'Original east–west fence in the Kakariko Maze',note:'Keep the source post spacing. The new rail matches the single visible crosspiece in this stamp; the current kit has two rails.',crop:[142,2703,184,2724],at:[22,14],angle:52,base:fence('environmentKit'),trial:fence('studioFenceKit')},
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
assert(Math.max(...bush.p.filter((_,i)=>i%3===2))>.49);
assert(B.fence.trial.p.length<B.fence.base.p.length);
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
