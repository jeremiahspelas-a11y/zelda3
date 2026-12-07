import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {gallery} from './gallery.mjs';
import {sanctuaryModel,palaceModel,watergateModel,sluiceModel} from './threshold-kit.mjs';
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
function doorBase(){
 const p=[],c=[];
 for(const [,v,f,rgb] of doorParts)for(const face of f)for(const i of face){
  const [x,y,z]=v[i];p.push(snap(x+18.995895),snap(y),snap(z+7.924));
  c.push(...rgb.map(v=>snap(v/255)));
 }
 return {p,c,n:meshNormals(p)};
}

const doorCrop=[189,1890,225,1928];
const doorStamp=JSON.parse(execFileSync('python',['-c',
 'from PIL import Image; import sys,json; a=Image.open(sys.argv[1]).convert("RGB").crop(tuple(map(int,sys.argv[2:]))); print(json.dumps(list(a.getdata())))',
 site+'world/overworld-light.png',...doorCrop],{encoding:'utf8'}));
const doorWood=([r,g,b])=>r>g&&g>b+11;
const doorPalette=[...new Map(doorStamp.filter(c=>doorWood(c)||c[0]===c[2]&&c[1]-c[0]===8)
 .map(rgb=>[rgb.join(','),rgb])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
assert.equal(doorPalette.length,5);
const [outline,shadow,board,arch,ivory]=doorPalette;
const frameFront=.104,frameBack=-.135,leafThickness=.044,spriteTilt=46;
const panelCenter=(frameFront+frameBack)/2;
const doorJoint={x:-.462,z:panelCenter+.083,degrees:90,gap:.012,
 leafFace:panelCenter+leafThickness/2,leafBack:panelCenter-leafThickness/2,
 trimFace:frameFront,trimBack:frameBack};
const panelOffset=doorJoint.leafFace-.103;
const frameCenter=18.5;
function ovalDoor(){
 // Read the crop as elevations, not depth: the rim has an oval rise,
 // and the leaf is a separate solid inset one hairline from the jamb.
 const cx=frameCenter,outer={rx:15.5,rise:8,shoulder:11.5,base:33.5,foot:true},
 into={rx:9.0,rise:3.6,shoulder:16.6,base:33.5},
 leaf={rx:9-doorJoint.gap/.052,rise:3.6-doorJoint.gap/.053,shoulder:16.6,base:33.5-doorJoint.gap/.053};
 const p=[],c=[],wrap=[],valid=new Set(doorPalette.map(c=>c.join(',')));
 function leafEdge(t){
  const A=into.rx*.052,B=into.rise*.053,ct=Math.cos(t),st=Math.sin(t);
  const nx=ct/A,ny=st/B,n=Math.hypot(nx,ny),s=doorJoint.gap/n;
  return [ct*A-s*nx,into.shoulder-(st*B-s*ny)/.053];
 }
 const unit=v=>Math.max(0,Math.min(1,v)),ease=t=>t*t*(3-2*t);
 function jambProfile(y){
  const t=unit((y-16.65)/(30.4-16.65)),foot=ease(unit((y-30.4)/(outer.base-30.4)));
  const swell=Math.sin(Math.PI*t)*Math.sin(Math.PI*3.3*t);
  return {width:-.112*ease(t)+.023*swell+.053*foot,
          depth:-.045*ease(t)+.009*swell+.024*foot};
 }
 function x(o,y,k){
  if(o===leaf){
   if(y>=leaf.shoulder)return cx+k*leaf.rx;
   let lo=0,hi=Math.PI/2;
   for(let j=0;j<23;j++){
    const t=(lo+hi)/2;
    if(leafEdge(t)[1]>y)lo=t;else hi=t;
   }
   return cx+k*leafEdge((lo+hi)/2)[0]/.052;
  }
  const flare=o.foot?jambProfile(y).width/.052:0;
  return cx+k*(flare+o.rx*Math.sqrt(Math.max(0,1-(Math.max(0,o.shoulder-y)/o.rise)**2)));
 }
 for(let j=0;j<=16;j++){
  const t=j*Math.PI/32,[u,v]=leafEdge(t);
  assert(Math.abs(Math.hypot(into.rx*.052*Math.cos(t)-u,.053*(into.shoulder-v)-into.rise*.053*Math.sin(t))-doorJoint.gap)<1e-9);
 }
 const stamp=(x,y)=>doorStamp[Math.min(37,Math.max(0,y))*36+Math.min(35,Math.max(0,x))];
 function color(u,v,floor){
  const rgb=stamp(u,v);if(valid.has(rgb.join(',')))return rgb;
  for(const [i,j] of [[0,1],[0,-1],[-1,0],[1,0],[0,2],[0,-2]]){
   const q=stamp(u+i,v+j);if(valid.has(q.join(',')))return q;
  }
  return floor;
 }
 const surface=(u,v,Z)=>[(u-cx)*.052,(outer.base-v)*.053,Z];
 const tris=(q,a,rev=false,anchors=null)=>{
  for(let j=1;j+1<q.length;j++){
   const order=rev?[0,j+1,j]:[0,j,j+1];
   const t=order.map(i=>q[i]);
   const u=t[1].map((p,k)=>p-t[0][k]),v=t[2].map((p,k)=>p-t[0][k]);
   if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-8)continue;
   for(const i of order){
    if(anchors){const [u,v]=surface(...anchors[i],0);wrap.push(p.length/3,snap(u),snap(v));}
    p.push(...q[i].map(snap));c.push(...a.map(n=>snap(n/255)));
   }
  }
 };
 function clip(poly,d){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],u=d(a),v=d(b);
   if(u>=0)out.push(a);
   if((u>=0)!==(v>=0)){const f=u/(u-v);out.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);}
  }
  return out;
 }
 function frontRange(top,bottom,interval,z,paint,reverse=false,projectColumn=null){
  // Cells keep the palette and the sprite's own locations for the carved
  // crown, vertical boards, heart recess and offset latch. Analytic edges
  // clip the cells to a smooth ellipse rather than extruding a pixel grid.
  const rows=[top,...Array.from({length:38},(_,k)=>k).filter(k=>k>top&&k<bottom),bottom];
  for(let j=0;j+1<rows.length;j++){
   const y=rows[j],Y=rows[j+1],A=interval(y),B=interval(Y);
   const edge=(v,k)=>A[k]+(B[k]-A[k])*(v-y)/(Y-y);
   for(const [k,a] of A.entries())for(const [u,v] of [[a,y],[B[k],Y]])assert(Number.isFinite(u+v));
   const first=projectColumn?0:Math.floor(Math.min(A[0],B[0]));
   const last=projectColumn?35:Math.ceil(Math.max(A[1],B[1]));
   for(let u=first;u<=last;u++){
    const L=projectColumn?projectColumn(u):u,R=projectColumn?projectColumn(u+1):u+1;
    if(L>Math.max(A[1],B[1])||R<Math.min(A[0],B[0]))continue;
    let q=[[L,Y],[R,Y],[R,y],[L,y]];
    q=clip(q,([u,v])=>u-edge(v,0));if(q.length<3)continue;
    q=clip(q,([u,v])=>edge(v,1)-u);if(q.length<3)continue;
    const a=paint(u,Math.floor((y+Y)/2));
    tris(q.map(([u,v])=>surface(u,v,z(u,v))),a,reverse);
   }
  }
 }
 const top=outer.shoulder-outer.rise,innerTop=into.shoulder-into.rise,leafTop=leaf.shoulder-leaf.rise;
 const bounds=o=>y=>[x(o,y,-1),x(o,y,1)];
 // Source rows 4–9 are an exposed top in the SNES camera, not
 // extra height on the vertical trim. The visible face resumes at row 10.
 const edgeSize=.019;
 const inset=(o,sign)=>({...o,rx:o.rx+sign*edgeSize/.052,rise:o.rise+sign*edgeSize/.053});
 const outerLip=inset(outer,-1),innerLip=inset(into,1);
 const lipTop=outerLip.shoulder-outerLip.rise,mouth=innerLip.shoulder-innerLip.rise;
 // Read one shared half of the decorative sprite trim. Isolated
 // dark source pixels at the outer edge belong to the original 2D
 // silhouette, not to the wood. Inner reveals and hardware stay dark.
 const isOutline=rgb=>rgb.join(',')===outline.join(',');
 function trimColor(u,v,fallback=board){
  const mirror=2*cx-1-u,right=Math.max(u,mirror),left=Math.min(u,mirror);
  const main=color(right,v,fallback);
  if(!isOutline(main))return main;
  const other=color(left,v,fallback);
  return isOutline(other)?shadow:other;
 }
 const frontCrownPaint=(u,v)=>{
  const t=Math.max(0,Math.min(.999,(v+.5-top)/(innerTop-top)));
  const q=trimColor(u,10+Math.floor(3*t));
  return q.join(',')===ivory.join(',')?arch:q;
 };
 // Both sides sample the same sprite coordinates through the slab,
 // so the motif and hardware naturally reverse when viewed from behind.
 function matchedFaces(draw,front,back){
  const first=p.length;draw(front,false);const middle=p.length;
  draw(back,true);
  assert.equal(p.length-middle,middle-first,'matching faces have identical tessellation');
  assert.deepEqual(c.slice(first,middle),c.slice(middle),'matching faces have identical paint');
  for(let i=0;i<middle-first;i+=9)for(const [a,b] of [[0,0],[3,6],[6,3]]){
   assert.equal(p[first+i+a],p[middle+i+b]);
   assert.equal(p[first+i+a+1],p[middle+i+b+1]);
  }
 }
 const stripeColors=[shadow,board,arch];
 function sideStripe(y){
  if(y>=27)return board; // Plain lower return; the small flare provides the detail.
  // Pick the dominant wood swatch in this source row, ignoring its
  // outline. Carry it across the entire depth at that height instead
  // of letting a dark source column turn into a vertical stripe.
  const row=Math.floor(y),columns=[27,28,29,30,31];
  const colors=columns.map(u=>stamp(u,row).join(','));
  return stripeColors.map((rgb,i)=>[rgb,colors.filter(c=>c===rgb.join(',')).length,i])
   .sort((a,b)=>b[1]-a[1]||a[2]-b[2])[0][0];
 }
 function jambFacePaint(u,v){
  const k=u+.5<cx?-1:1;
  const distance=Math.abs(x(outerLip,v+.5,k)-(u+.5));
  // The outermost painted wood on both faces meets the same crosswise
  // stripe as the rounded edge and side, rather than starting a new band.
  return v>=13&&distance<1.2?sideStripe(v+.5):trimColor(u,v);
 }
 function paintTrim(at,reverse){
  frontRange(lipTop,mouth,bounds(outerLip),at,frontCrownPaint,reverse);
  for(const k of [-1,1])frontRange(mouth,outer.base,y=>k<0?[x(outerLip,y,-1),x(innerLip,y,-1)]:[x(innerLip,y,1),x(outerLip,y,1)],at,jambFacePaint,reverse);
 }
 matchedFaces(paintTrim,()=>frameFront,()=>frameBack);
 const trimFaceEnd=p.length;
 function wall(a,b,Z,z,tone,reverse=false,anchors=null){
  tris([surface(...a,Z),surface(...b,Z),surface(...b,z),surface(...a,z)],tone,reverse,anchors);
 }
 function path(o,k){
  const a=Array.from({length:25},(_,i)=>o.shoulder-o.rise*Math.cos(i*Math.PI/48));
  a.push(o.base);return a.map(y=>[x(o,y,k),y]);
 }
 // Round each front/back 90-degree junction in three steps.
 // The facing edges and the outer/reveal shell use the same row samples.
 function contours(base,lip,k,breaks){
  const top=lip.shoulder-lip.rise;
  const rows=[...new Set([top,lip.shoulder,lip.base,...breaks,...Array.from({length:38},(_,v)=>v)]
   .filter(y=>y>=top&&y<=lip.base))].sort((a,b)=>a-b);
  return rows.map(y=>{
   const Y=y<lip.shoulder?base.shoulder-(lip.shoulder-y)*base.rise/lip.rise:y;
   return {skin:[x(base,Y,k),Y],face:[x(lip,y,k),y]};
  });
 }
 // Project the actual source pixels at the Sprite angle, with a crown
 // join pinned to the original front/top seam. The side returns use the
 // sprite's jamb pixels at the corresponding heights, across their
 // width: no repeating cap rows or longitudinal striping.
 const tilt=spriteTilt*Math.PI/180,apex=(outer.base-top)*.053;
 const sourceRowAtCrownJoin=9;
 const wrapColor=(u,y,z)=>{
  if(y>=outer.shoulder+1)return sideStripe(y);
  const Y=(outer.base-y)*.053;
  const py=sourceRowAtCrownJoin+
   ((z-frameFront)*Math.sin(tilt)-(Y-apex)*Math.cos(tilt))/(.053*Math.cos(tilt));
  const across=Math.max(0,Math.min(1,(z-frameBack)/(frameFront-frameBack)));
  const sideU=31-across*5,mirroredU=cx+Math.abs(u-cx);
  const w=Math.max(0,Math.min(1,(y-(outer.shoulder-1.0))/2));
  return trimColor(Math.floor(mirroredU*(1-w)+sideU*w),Math.floor(py*(1-w)+y*w));
 };
 const frontCore=frameFront-edgeSize,backCore=frameBack+edgeSize;
 function edgePoint(l,face,t){
  const f=1-Math.cos(t),dz=edgeSize*Math.sin(t);
  const [u,v]=l.skin.map((n,k)=>n+(l.face[k]-n)*f);
  return surface(u,v,(face>0?frontCore:backCore)+face*dz);
 }
 function roundedEdge(a,b,paint,k,inside=false){
  for(const face of [1,-1])for(let band=0;band<3;band++){
   const A=band*Math.PI/6,B=(band+1)*Math.PI/6;
   tris([edgePoint(a,face,A),edgePoint(b,face,A),edgePoint(b,face,B),edgePoint(a,face,B)],
    // Ink only the middle facet of the rounded 90° edge. The broad
    // surfaces and neighboring bevel shoulders keep their wood paint.
    band===1?outline:paint(face,band),Boolean((k<0)^(face>0)^inside),inside?null:[a.face,b.face,b.face,a.face]);
  }
 }
 for(const k of [-1,1]){
  const O=contours(outer,outerLip,k,[mouth]),I=contours(into,innerLip,k,[]);
  for(let j=0;j+1<O.length;j++){
   const a=O[j],b=O[j+1];
   // Subdivide the broad arcs by projected sprite pixels as well as
   // depth. This keeps each individual notch across the arch or jamb.
   const span=Math.max(1,Math.ceil(Math.abs(b.skin[0]-a.skin[0])*2));
   const mix=(a,b,t)=>Object.fromEntries(['skin','face'].map(key=>[key,a[key].map((v,k)=>v+(b[key][k]-v)*t)]));
   for(let part=0;part<span;part++){
    const p=mix(a,b,part/span),q=mix(a,b,(part+1)/span),
     u=(p.skin[0]+q.skin[0])*.5,y=(p.skin[1]+q.skin[1])*.5;
    const depth=t=>backCore+(frontCore-backCore)*t/8;
    for(let row=0;row<8;row++){
     const paint=wrapColor(u,y,depth(row+.5));
     wall(p.skin,q.skin,depth(row+1),depth(row),paint,k<0,[p.face,q.face,q.face,p.face]);
    }
    roundedEdge(p,q,(face,band)=>{
     const ang=(band+.5)*Math.PI/6;
     const z=(face>0?frontCore:backCore)+face*edgeSize*Math.sin(ang);
     return wrapColor(u,y,z);
    },k);
   }
  }
  for(let j=0;j+1<I.length;j++){
   const a=I[j],b=I[j+1];
   wall(a.skin,b.skin,frontCore,.052,outline,k>0);
   wall(a.skin,b.skin,.052,-.108,shadow,k>0);
   wall(a.skin,b.skin,-.108,backCore,board,k>0);
   roundedEdge(a,b,(face,band)=>band===2?board:shadow,k,true);
  }
  const O0=O.at(-1),I0=I.at(-1);
  wall(O0.skin,I0.skin,frontCore,backCore,shadow,k<0);
  for(const face of [1,-1])for(let band=0;band<3;band++){
   const A=band*Math.PI/6,B=(band+1)*Math.PI/6;
   tris([edgePoint(O0,face,A),edgePoint(I0,face,A),edgePoint(I0,face,B),edgePoint(O0,face,B)],shadow,Boolean((k<0)^(face>0)));
  }
 }
 // Taper the depth around the fixed mid-plane, on both faces together.
 // Only the static timber so far is shaped; the hinge and door are later.
 for(let i=0;i<p.length;i+=3){
  const y=outer.base-p[i+1]/.053,{depth}=jambProfile(y);
  p[i+2]=snap(panelCenter+(p[i+2]-panelCenter)*(1+2*depth/(frameFront-frameBack)));
 }
 const frameWoodEnd=p.length;
 // A low sill ends at floor level. Both hinge pins share the same
 // vertical axis; each fixed pair of knuckles traps a moving middle one.
 function box(x,X,y,Y,z,Z,tone){
  const pts=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]];
  for(const face of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7]])
   tris(face.map(k=>pts[k]),tone);
 }
 const hingeY=[.285,.795],J=doorJoint;
 function pin(y,Y,r,tone,xx=J.x,zz=J.z){
  const center=h=>[xx,h,zz],point=(h,k)=>[xx+r*Math.cos(k*Math.PI/6),h,zz+r*Math.sin(k*Math.PI/6)];
  for(let j=0;j<12;j++){
   const a=point(y,j),b=point(y,j+1),c=point(Y,j),d=point(Y,j+1);
   tris([a,c,d,b],tone);tris([center(y),a,b],tone);tris([center(Y),d,c],tone);
  }
 }
 box(-.475,.475,-.032,0,-.14,.136,shadow);
 const hingeBox=(a,b,y,Y,z,Z,tone)=>box(a,b,y,Y,z+panelOffset,Z+panelOffset,tone);
 for(const h of hingeY){
  // Mount on the jamb return, rather than floating at the old front face.
  hingeBox(-.475,-.465,h-.051,h+.051,.075,.176,outline);
  hingeBox(-.474,-.462,h-.042,h+.042,.112,.169,outline);
  pin(h-.051,h-.021,.018,outline);pin(h+.021,h+.051,.018,outline);
  pin(h+.051,h+.056,.013,board);pin(h-.056,h-.051,.013,shadow);
  pin(h-.022,h+.022,.008,shadow);
 }
 // Fixed latch keeper on the inside jamb; positioned in line with
 // the front latch and its interior handle on the moving door.
 box(.467,.482,.231,.330,-.103,-.064,outline);
 box(.462,.474,.262,.303,-.104,-.082,shadow);
 const movingStart=p.length;
 const srcY=y=>y<18?15+(y-leafTop)*(3/(18-leafTop)):18+(y-18)*(29.2-18)/(leaf.base-18);
 // Center the sprite's actual heart pixels (not the crop width) on
 // the shared jamb/arch centerline. Project the original column edges as
 // well as the samples, so a shifted half-pixel can't skew the pattern.
 const heart=[];
 for(let v=18;v<22;v++)for(let u=15;u<23;u++)if(stamp(u,v).join(',')===outline.join(','))heart.push(u+.5);
 assert(heart.length>0);
 const sourceCenter=(Math.min(...heart)+Math.max(...heart))/2;
 const srcX=u=>sourceCenter+(u-cx)*(7.6/leaf.rx);
 const projectColumn=u=>cx+(u-sourceCenter)*leaf.rx/7.6;
 assert(Math.abs(projectColumn(sourceCenter)-cx)<1e-9);
 assert(Math.abs(x(leaf,leaf.base,-1)+x(leaf,leaf.base,1)-2*cx)<1e-9);
 assert(Math.abs(x(into,leaf.base,1)-x(leaf,leaf.base,1)-J.gap/.052)<1e-9);
 assert(Math.abs(x(leaf,leaf.base,-1)-x(into,leaf.base,-1)-J.gap/.052)<1e-9);
 function leafFront(u,y){
  const v=srcY(y),s=srcX(u),[r,g,b]=stamp(Math.floor(s),Math.floor(v));
  if(s>15&&s<23&&v>17&&v<23&&r===b&&g-r===8)return J.leafFace-.018;
  if(s>20&&s<25&&v>23&&v<28)return J.leafFace+.024;
  return J.leafFace;
 }
 const paint=(u,v)=>color(u,Math.floor(srcY(v+.5)),board);
 matchedFaces((at,reverse)=>frontRange(leafTop,leaf.base,bounds(leaf),at,paint,reverse,projectColumn),
  leafFront,(u,v)=>J.leafBack-(leafFront(u,v)-J.leafFace));
 const panelFaceEnd=p.length;
 for(const k of [-1,1]){
  const L=path(leaf,k);
  for(let j=0;j+1<L.length;j++)wall(L[j],L[j+1],J.leafFace,J.leafBack,shadow,k>0);
 }
 wall([x(leaf,leaf.base,-1),leaf.base],[x(leaf,leaf.base,1),leaf.base],J.leafFace,J.leafBack,shadow);
 const panelWoodEnd=p.length;
 // Keep the inside lever compact so it sits over the sprite latch
 // rather than hiding the matched plank pattern.
 hingeBox(.224,.266,.249,.301,.028,.039,outline);
 hingeBox(.238,.263,.257,.281,.012,.032,shadow);
 hingeBox(.208,.256,.258,.278,.000,.017,outline);
 hingeBox(.209,.250,.267,.275,-.002,0,arch);
 const leafEnd=p.length;
 for(const h of hingeY){
  hingeBox(-.462,-.342,h-.015,h+.015,.101,.169,outline);
  pin(h-.019,h+.019,.018,shadow);
 }
 // Check physical clearance of the door panel from the outer front trim
 // through the outward sweep, and its floor gap across both hinge poses.
 for(let i=movingStart;i<leafEnd;i+=3){
  assert(p[i+1]>=J.gap-1e-6,'panel clears threshold');
  const Y=outer.base-p[i+1]/.053;
  const limit=into.rx*.052*Math.sqrt(Math.max(0,1-(Math.max(0,into.shoulder-Y)/into.rise)**2));
  for(let k=0;k<=18;k++){
   const a=k*Math.PI/36,X=p[i]-J.x,Z=p[i+2]-J.z;
   const px=J.x+X*Math.cos(a)-Z*Math.sin(a),pz=J.z+X*Math.sin(a)+Z*Math.cos(a);
   assert(pz>J.trimFace+.015||Math.abs(px)<=limit+.0002,JSON.stringify({err:'swing clears frame',px,pz,limit,Y,a,xyz:p.slice(i,i+3),J}));
  }
 }
 return {p,c,n:meshNormals(p),movingStart,frameWoodEnd,panelWoodEnd,panelFaceEnd,trimFaceEnd,wrap};
}
const spriteDoor=ovalDoor();
const sanctuaryCrop=[1855,1039,1911,1111];
const sanctuaryPixels=JSON.parse(execFileSync('python',['-c',
 'from PIL import Image; import sys,json; print(json.dumps(list(Image.open(sys.argv[1]).convert("RGB").crop(tuple(map(int,sys.argv[2:]))).getdata())))',
 site+'world/overworld-light.png',...sanctuaryCrop],{encoding:'utf8'}));
const sanctuaryPalette=Object.fromEntries(Object.entries({
 stone:[189,140,165],rose:[132,90,107],light:[231,198,214],shade:[132,90,107],seam:[41,41,41],
 lead:[132,90,107],glass:[90,99,148],glassLight:[132,148,198],oak:[140,115,66],oakLight:[173,148,99],
 oakDark:[99,82,49],iron:[41,41,41],gold:[156,156,66],
}).map(([key,rgb])=>{
 const sampled=sanctuaryPixels.find(p=>p.every((v,i)=>v===rgb[i]));
 assert(sampled,'Sanctuary color must come from the source: '+key);return [key,sampled];
}));
const sanctuary=sanctuaryModel(sanctuaryPalette);sanctuary.n=meshNormals(sanctuary.p);
const palaceCrop=[1814,1568,1866,1600];
const palacePixels=JSON.parse(execFileSync('python',['-c',
 'from PIL import Image; import sys,json; print(json.dumps(list(Image.open(sys.argv[1]).convert("RGB").crop(tuple(map(int,sys.argv[2:]))).getdata())))',
 site+'world/overworld-light.png',...palaceCrop],{encoding:'utf8'}));
const palacePalette=Object.fromEntries(Object.entries({
 ivory:[231,214,198],limestone:[165,156,123],olive:[123,115,90],edge:[57,49,41],forest:[49,115,49],highlight:[255,255,247]
}).map(([key,rgb])=>{
 const sampled=palacePixels.find(p=>p.every((v,i)=>v===rgb[i]));
 assert(sampled,'Palace color must come from the source: '+key);return [key,sampled];
}));
const palace=palaceModel(palacePalette);palace.n=meshNormals(palace.p);
const watergateCrop=[1872,3758,1968,3910];
function sourcePalette(name,img,colors,crop=[]){
 const values=JSON.parse(execFileSync('python',['-c',
  'from PIL import Image;import sys,json; a=Image.open(sys.argv[1]).convert("RGB"); a=a.crop(tuple(map(int,sys.argv[2:]))) if len(sys.argv)>2 else a; print(json.dumps(list(set(a.getdata()))))',
  img,...crop],{encoding:'utf8'}));
 return Object.fromEntries(Object.entries(colors).map(([key,rgb])=>{
  const found=values.find(p=>p.every((v,i)=>v===rgb[i]));
  assert(found,name+' color is absent from the native sample: '+key);
  return [key,found];
 }));
}
const watergatePalette=sourcePalette('Watergate',site+'world/overworld-light.png',{
 mint:[123,189,148],light:[181,239,189],gleam:[214,247,214],green:[82,132,115],shadow:[41,49,41],
 water:[57,99,173],shore:[74,156,74],
},watergateCrop);
const sluicePalette=sourcePalette('Sluice',site+'asset-studio/watergate-sluice-sprite.png',{
 iron:[57,49,90],mid:[82,74,123],bright:[165,156,198],red:[74,33,33],dark:[24,24,41],
 water:[49,74,90],stone:[74,99,115],
});
const watergateTrace=JSON.parse(execFileSync('python',[src+'watergate-trace.py',site+'world/overworld-light.png'],{encoding:'utf8'}));
const watergate=watergateModel(watergatePalette,{trace:watergateTrace});watergate.n=meshNormals(watergate.p);
const beforeCrown=watergateModel(watergatePalette,{trace:watergateTrace,crownRim:false});beforeCrown.n=meshNormals(beforeCrown.p);
const formerWatergate=watergateModel(watergatePalette,{full:false});formerWatergate.n=meshNormals(formerWatergate.p);
const unweathered=watergateModel(watergatePalette,{worn:false});unweathered.n=meshNormals(unweathered.p);
const flatWatergate=watergateModel(watergatePalette,{ledge:false});flatWatergate.n=meshNormals(flatWatergate.p);
const looseRoof=watergateModel(watergatePalette,{joined:false});looseRoof.n=meshNormals(looseRoof.p);
const beforeRails=watergateModel(watergatePalette,{rails:false});beforeRails.n=meshNormals(beforeRails.p);

const sluice=sluiceModel(sluicePalette);sluice.n=meshNormals(sluice.p);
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
 door:{name:'Cottage door',ref:'Original west cottage doorstep, frame and door',palette:doorPalette,hinge:doorJoint,note:'The realistic finish keeps the original motif and warm palette, with smoothly traced paint, satin wood grain and dark iron hardware. The frame pattern wraps continuously from the front across the crown to the back.',crop:doorCrop,at:[frameCenter,33.5],angle:spriteTilt,base:doorBase(),trial:spriteDoor},
 tree:{name:'Rooted oak',ref:'Original Castle West oak stamp',note:'The existing eight roots stay put. This crown study rounds out the canopy shoulder. The sprite shows three front root groups; the rear roots are an interpretation.',crop:[tx-3,tz-2,tx+67,tz+84],at:[35,63],angle:52,base:tree,trial:treeTrial},
};
B.sanctuary={name:'Sanctuary doors',ref:'Original Sanctuary façade · area 19, entrance 2',palette:Object.values(sanctuaryPalette),
 crop:sanctuaryCrop,at:[28.5,69],angle:44,hinge:{degrees:82},onlyStudy:true,base:sanctuary,trial:sanctuary,
 note:'Rose masonry, a gilded crest, five blue fanlight panes and paired inset timber doors use the original sprite colors. Both leaves swing on separate mirrored hinges. Their thickness, hinges and back detail are 3D reconstructions.'};
B.palace={name:'Hyrule Castle door',ref:'Identical sprite at the West, Central, East and Tower entrances',palette:Object.values(palacePalette),
 crop:palaceCrop,at:[26,32],angle:35,hinge:{degrees:84},onlyStudy:true,base:palace,trial:palace,
 note:'The native animation leaves a remnant at each side before the doorway clears. This study interprets it as two inward-opening green leaves, with the raised pale heraldic ribs and carved stone surround kept in 3D.'};
B.watergate={name:'Watergate exterior',ref:'Light World area 59 · original Watergate entrance (78)',palette:Object.values(watergatePalette),
 crop:watergateCrop,at:[47.5,80.5],angle:58,onlyStudy:true,hasBefore:true,base:formerWatergate,trial:watergate,fitProof:'watergate-proportion-check.png',detailProof:'watergate-detail-check.png',lengthProof:'watergate-length-check.png',weatherProof:'watergate-weather-check.png',roofProof:'watergate-roof-check.png',seamProof:'watergate-roof-seam.png',railProof:'watergate-stairs-rail.png',traceProof:'watergate-sprite-trace.png',
 evidence:'watergate-native-states.png',
 note:'The exterior opening is always open. This fit pins the roof, medallions, hood, threshold and approach to their sprite positions. The full southern approach now includes the last carved paver, the two parapet ends and the stairs down to the ground. The rounded roof railing rises around the unchanged carved panel. The rim and roof are one continuous stone shell seated directly into the walls. Four solid approach steps sit on a buried footing, with dressed treads, full mortar beds, and two upright stone pillars supporting the level walkway rails. Their count and projected placement follow the sprite; three upper treads remain at the doorway. The approach coping, flatter mouth and six roof reliefs are traced from the original sprite. The rear wrap is an interpretation, not visible in the original view. The entire structure and causeway sit on a single raised, weathered-stone platform. Operate the separate Interior sluice study to see what moves.'};
B.sluice={name:'Interior sluice',ref:'Room 267 · native Water Gate Large object',palette:Object.values(sluicePalette),
 sourceImage:'watergate-sluice-sprite.png',crop:[0,0,96,48],at:[48,43],angle:55,hinge:{motion:'slide',distance:1.10},onlyStudy:true,base:sluice,trial:sluice,
 evidence:'watergate-native-states.png',
 note:'The four native tile updates clear the center in pairs. Both relief plates slide into masonry pockets in this 3D reconstruction. The real room switch and outdoor water event aren’t connected to the gameplay build yet.'};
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
// Draw the straight portion of the jamb and the closed slab to scale.
// Depth runs left-to-right so the matching setbacks are easy to compare.
const H=doorJoint,W=620,x=v=>100+(H.trimFace-v)/(H.trimFace-H.trimBack)*420;
const dim=(a,b,y)=>`<path d="M${a} ${y}H${b} M${a} ${y-6}v12 M${b} ${y-6}v12" stroke="#c5bd9c" fill="none"/>`;
const gap=(H.trimFace-H.leafFace).toFixed(4);
const depthDiagram=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 300" role="img" aria-labelledby="title desc">
<title id="title">Door centered front to back</title><desc id="desc">Section through the jamb and closed door. Both setbacks measure ${gap} model units.</desc>
<rect width="620" height="300" rx="14" fill="#17251f"/>
<g font-family="system-ui,sans-serif" fill="#fff3d7" text-anchor="middle">
<text x="310" y="37" font-size="25">Door centered through the frame</text>
<text x="310" y="62" font-size="15">Cross-section above the jamb taper</text>
<text x="100" y="100" font-size="17">Outside</text><text x="520" y="100" font-size="17">Inside</text>
<rect x="100" y="117" width="420" height="50" rx="4" fill="#735a42"/>
<text x="310" y="148" font-size="17">Jamb</text>
<rect x="${x(H.leafFace)}" y="167" width="${x(H.leafBack)-x(H.leafFace)}" height="52" rx="3" fill="#bd9c6b"/>
<text x="310" y="200" fill="#222c23" font-size="15">Door</text>
${dim(x(H.trimFace),x(H.leafFace),240)}${dim(x(H.leafBack),x(H.trimBack),240)}
<text x="${(x(H.trimFace)+x(H.leafFace))/2}" y="268" font-size="16">${gap} units</text>
<text x="${(x(H.trimBack)+x(H.leafBack))/2}" y="268" font-size="16">${gap} units</text>
</g></svg>`;
fs.writeFileSync(out+'door-depth.svg',depthDiagram);
fs.writeFileSync(out+'studio.json',JSON.stringify(index));
fs.writeFileSync(out+'gallery.html',fs.readFileSync(src+'gallery.html','utf8').replace('<!-- GENERATED STUDIO CARDS -->',gallery(index)));
if(!process.env.STUDIO_PROOF_ONLY||process.env.STUDIO_PROOF_ONLY.split(',').includes('watergate'))fs.writeFileSync(out+'watergate-comparison.tmp.json',JSON.stringify({unweathered,flat:flatWatergate,looseRoof,beforeRails,beforeCrown}));
for(const f of ['index.html','viewer.mjs','door-families.html'])fs.copyFileSync(src+f,out+f);
execFileSync('python',[src+'wood.py',out],{stdio:'inherit'});
try{execFileSync('python',[src+'proof.py',out,site+'world/overworld-light.png'],{stdio:'inherit'});}finally{fs.rmSync(out+'watergate-comparison.tmp.json',{force:true});}
console.log(Object.entries(B).map(([k,a])=>[k,a.dim,a.trialDim]));
