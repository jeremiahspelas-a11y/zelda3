import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const site='kakariko-reference/private-site/dist/connected-village/',rel=site+'asset-studio/';
const data=JSON.parse(fs.readFileSync(rel+'studio.json','utf8'));
const source=fs.readFileSync(rel+'viewer.mjs','utf8');
const game=fs.readFileSync(site+'index.html');
// The playable world can be released independently. A hard-coded
// historical HTML snapshot cannot gate future studio builds.
if(process.env.STUDIO_GAME_BASE){
 const old=execFileSync('git',['-C','kakariko-reference/private-site','show',
  process.env.STUDIO_GAME_BASE+':dist/connected-village/index.html'],{maxBuffer:12*1024*1024});
 assert(old.equals(game),'The studio-only release must not alter gameplay');
}
assert.equal(Object.keys(data).length,11);
assert(fs.statSync(rel+'studio.json').size<8000,'gallery metadata must stay small');
const G=id=>JSON.parse(fs.readFileSync(rel+id+'-geometry.json','utf8'));
const h=m=>m[1][1]-m[1][0],bush=data.bush;
assert(h(bush.trialDim)>h(bush.dim)+.30);
assert(bush.trialDim[1][0]===bush.dim[1][0]);
assert(bush.trialDim[1][1]>.78,'lifted crown');
assert(bush.trialDim[0][1]-bush.trialDim[0][0]>1.11,'wider shoulder');
const colors=G('bush').trial.c,original=new Set(bush.palette.map(rgb=>rgb.join(',')));
assert.equal(original.size,2);
const painted=new Set();
for(let i=0;i<colors.length;i+=3)painted.add(colors.slice(i,i+3).map(v=>Math.round(v*255)).join(','));
assert.deepEqual(painted,original,'only the two sprite leaf paints are used');
const sampled=JSON.parse(execFileSync('python',['-c','from PIL import Image; import json,sys; im=Image.open(sys.argv[1]).convert("RGB"); print(json.dumps(sorted({(r,g,b) for r,g,b in im.getdata() if g>r+35 and g>b+35})))',rel+'bush.png'],{encoding:'utf8'}));
assert.deepEqual(sampled.map(rgb=>rgb.join(',')).sort(),[...original].sort());
assert.equal(G('bush').trial.p.length, (2*12*64+42*2*11*10)*9,'closed crown core and 42 thick leaf blades');
assert(fs.statSync(rel+'bush-geometry.json').size<2_200_000,'lazy-loaded phone preview budget');
const fence=G('fence'),fenceData=data.fence;
const woodcolors=new Set();
for(let i=0;i<fence.trial.c.length;i+=3)woodcolors.add(fence.trial.c.slice(i,i+3).map(v=>Math.round(v*255)).join(','));
assert.deepEqual(woodcolors,new Set(fenceData.palette.map(c=>c.join(','))));
assert.equal(woodcolors.size,3);
const fenceSample=JSON.parse(execFileSync('python',['-c','from PIL import Image; import json,sys; im=Image.open(sys.argv[1]).convert("RGB"); a=im.crop((0,1,im.width,16)); print(json.dumps(sorted({(r,g,b) for r,g,b in a.getdata() if r>g+8 and g>b+12})))',rel+'fence.png'],{encoding:'utf8'}));
assert.deepEqual([...woodcolors].sort(),fenceSample.map(c=>c.join(',')).sort(),'post and beam use exact source wood colors');
assert(fenceData.trialDim[2][1]-fenceData.trialDim[2][0]>.35,'round stake diameter');
assert(Math.abs(fenceData.trialDim[1][1]-fenceData.dim[1][1])<.01,'not a taller fence');
const tops=[-1,0,1].map(x=>fence.trial.p.some((v,i)=>i%3===0&&v===x&&fence.trial.p[i+1]>.64&&fence.trial.p[i+2]===0&&fence.trial.n[i+1]===1));
assert(tops.every(Boolean),'each stake has a cut-log cap at its original center');
const door=G('door').trial,doorData=data.door,paint=new Set();
for(let i=0;i<door.c.length;i+=3)paint.add(door.c.slice(i,i+3).map(v=>Math.round(v*255)).join(','));
assert.deepEqual(paint,new Set(doorData.palette.map(c=>c.join(','))));
assert.equal(paint.size,5);
const doorSample=JSON.parse(execFileSync('python',['-c','from PIL import Image; import json,sys; a=Image.open(sys.argv[1]).convert("RGB"); print(json.dumps(sorted({(r,g,b) for r,g,b in a.getdata() if (r>g and g>b+11) or (r==b and g-r==8)})))',rel+'door.png'],{encoding:'utf8'}));
assert.deepEqual([...paint].sort(),doorSample.map(c=>c.join(',')).sort(),'exact door and trim palette sampled from the crop');
assert(doorData.trialDim[0][1]-doorData.trialDim[0][0]>1.55,'wide oval frame');
const topLight=doorData.palette.at(-1).join(','),topDepth=new Set();
let faceCrownHighlights=0;
for(let i=0;i<door.movingStart;i+=3){
 const rgb=door.c.slice(i,i+3).map(v=>Math.round(v*255)).join(',');
 if(rgb!==topLight||door.p[i+1]<1.15)continue;
 if(door.n[i+1]>.5)topDepth.add(door.p[i+2]);
 if(Math.abs(door.n[i+2])>.99)faceCrownHighlights++;
}
assert(topDepth.size>=2,'sprite top highlights occupy actual depth with upward normals');
assert.equal(faceCrownHighlights,0,'the top highlight no longer runs down the front or back face');
const feet=[new Set(),new Set()],crossRows=[new Map(),new Map()],sections=new Map();
for(let i=0;i<door.movingStart;i+=9){
 const xx=[0,3,6].map(k=>door.p[i+k]),yy=[1,4,7].map(k=>door.p[i+k]),zz=[2,5,8].map(k=>door.p[i+k]);
 const x=xx.reduce((a,b)=>a+b)/3,y=yy.reduce((a,b)=>a+b)/3,side=x<0?0:1;
 const [nx]=door.n.slice(i,i+3),ink=door.c.slice(i,i+3).join(',');
 if(Math.abs(x)>.67&&y<.24&&Math.abs(nx)>.92)feet[side].add(ink);
 if(Math.abs(x)>.67&&y>.40&&y<1.05&&Math.abs(nx)>.92){
  const key=Math.min(...yy).toFixed(4),p=crossRows[side].get(key)??new Set();
  p.add(ink);crossRows[side].set(key,p);
 }
 for(let k=0;k<3;k++)if(xx[k]>.64&&yy[k]>=0&&yy[k]<=1.05){
  const q=sections.get(yy[k])??{x:0,lo:Infinity,hi:-Infinity};
  q.x=Math.max(q.x,xx[k]);q.lo=Math.min(q.lo,zz[k]);q.hi=Math.max(q.hi,zz[k]);sections.set(yy[k],q);
 }
}
const nearest=h=>[...sections].sort((a,b)=>Math.abs(a[0]-h)-Math.abs(b[0]-h))[0][1];
const upper=nearest(.94),neck=nearest(.16),foot=nearest(.023),depth=q=>q.hi-q.lo;
assert(upper.x>neck.x+.075&&foot.x>neck.x+.024&&foot.x<upper.x,'thick shoulder, narrow neck, flared foot');
assert(depth(upper)>depth(neck)+.06&&depth(foot)>depth(neck)+.021,'front-back thickness also tapers and flares');
assert([upper,neck,foot].every(q=>Math.abs((q.hi+q.lo)-(doorData.hinge.trimFace+doorData.hinge.trimBack))<.001),'profile stays centered front to back');
assert(feet.every(c=>c.size===1),'no striping in the lower side finish');
assert(crossRows.every(m=>m.size>6&&[...m.values()].every(c=>c.size===1)&&new Set([...m.values()].flatMap(c=>[...c])).size>=2),
 'stripe color changes with height, not alone along the depth of either side');
const stripePair=[new Map(),new Map()],inkEdges=[0,0,0,0];
for(let i=0;i<door.movingStart;i+=9){
 const x=door.p[i],y=door.p[i+1],z=door.p[i+2],nx=door.n[i];
 const ink=door.c.slice(i,i+3).map(v=>Math.round(255*v)).join(',');
 if(Math.abs(x)>.65&&ink===doorData.palette[0].join(',')){
  const n=door.n.slice(i,i+3);
  assert(Math.abs(n[2])>.28&&Math.abs(n[2])<.94&&Math.hypot(n[0],n[1])>.28,
   'outer dark paint belongs only to the angled contour, not wood faces');
  inkEdges[(x<0?0:2)+(z<(doorData.hinge.trimFace+doorData.hinge.trimBack)/2?0:1)]++;
 }
 if(Math.abs(x)>.67&&y>.07&&y<1.06&&Math.abs(nx)>.92){
  const ys=[door.p[i+1],door.p[i+4],door.p[i+7]];
  const zs=[door.p[i+2],door.p[i+5],door.p[i+8]];
  const key=[Math.min(...ys),Math.min(...zs)].join(',');
  stripePair[x<0?0:1].set(key,ink);
 }
}
assert(inkEdges.every(n=>n>20),'contour wraps both jambs on the front and back');
assert(stripePair[0].size>40);
assert.deepEqual(stripePair[0],stripePair[1],'outer jamb stripes are bilateral');
assert(fs.existsSync(rel+'door-sprite-angle-review.png'));
assert(door.movingStart>0&&door.movingStart%9===0);
const fit=doorData.hinge;
const outside=fit.trimFace-fit.leafFace,inside=fit.leafBack-fit.trimBack;
assert(outside>.09&&Math.abs(outside-inside)<1e-9,'equal front and back setbacks');
assert(fs.readFileSync(rel+'door-depth.svg','utf8').includes('0.0975'));
const shy=door.p.slice(door.movingStart);
assert(shy.some((v,i)=>i%3===0&&v===.456&&shy[i+1]>.05&&shy[i+1]<.65&&shy[i+2]===.0065),'leaf to within .012 of the .468 jamb');
const leafY=door.p.slice(door.movingStart).filter((_,i)=>i%3===1);
assert.equal(Math.min(...leafY),.012,'closed leaf sits just above sill');
const heartX=[],dark=doorData.palette[0].join(',');
for(let i=door.movingStart;i<door.p.length;i+=9){
 const vs=[i,i+3,i+6];
 if(door.n[i+2]>.8&&vs.every(j=>Math.abs(door.p[j])<.25&&door.p[j+1]>.5&&door.p[j+1]<.841&&door.p[j+2]>-.019)
 &&door.c.slice(i,i+3).map(v=>Math.round(255*v)).join(',')===dark)heartX.push(...vs.map(j=>door.p[j]));
}
assert(heartX.length>0&&Math.abs(Math.min(...heartX)+Math.max(...heartX))<.0002,'visible heart centered on the frame');
for(const angle of ['sprite','front','side','top','orbit','inside'])assert(fs.existsSync(rel+'door-trial-open-'+angle+'.png'));
assert(fs.existsSync(rel+'door-trial-inside.png'));
assert(fs.existsSync(rel+'door-trial-cel-orbit.png'));
assert.notDeepEqual(fs.readFileSync(rel+'door-trial-orbit.png'),fs.readFileSync(rel+'door-trial-cel-orbit.png'));
assert(fs.existsSync(rel+'door-trial-cel-open-inside.png'));
assert(door.frameWoodEnd>0&&door.frameWoodEnd<door.movingStart&&door.panelWoodEnd>door.panelFaceEnd&&door.panelFaceEnd>door.movingStart&&door.panelWoodEnd<door.p.length);
assert(fs.statSync(rel+'door-wood-atlas.png').size<500_000,'compressed atlas fits phone budget');
for(const angle of ['sprite','front','side','top','orbit','inside'])for(const pose of ['','-open'])
 assert(fs.existsSync(rel+'door-trial-wood'+pose+'-'+angle+'.png'));
assert(door.trimFaceEnd>0&&door.trimFaceEnd<door.frameWoodEnd&&door.wrap.length>9000);
const wrapByCorner=new Map();
for(let i=0;i<door.wrap.length;i+=3){
 const [vertex,u,v]=door.wrap.slice(i,i+3),j=vertex*3;
 assert(j>=door.trimFaceEnd&&j<door.frameWoodEnd,'wrap applies only to frame perimeter');
 const key=u+','+v;
 const same=wrapByCorner.get(key)??[];
 same.push(door.p.slice(j,j+3));
 wrapByCorner.set(key,same);
}
let welded=0;
for(const [key,points] of wrapByCorner){
 const [u,v]=key.split(',').map(Number);
 const edge=points.filter(([x,y])=>Math.abs(x-u)<1e-6&&Math.abs(y-v)<1e-6);
 if(edge.some(p=>p[2]>.075)&&edge.some(p=>p[2]<-.100)){
  assert(Math.abs(Math.max(...edge.map(p=>p[2]))+Math.min(...edge.map(p=>p[2]))-(doorData.hinge.trimFace+doorData.hinge.trimBack))<.00003,'same stripe anchor at both bevel ends');
  welded++;
 }
}
assert(welded>=65,'shared paint coordinates across front and back of crown and jambs');
for(const pose of ['','-open'])assert(fs.existsSync(rel+'door-trial-wood'+pose+'-backtop.png'));
const sm=G('sanctuary').trial;
assert.deepEqual([...new Set(sm.surfaces)].sort(),[5,6,7,8,9]);
assert.equal(sm.surfaces.length,sm.p.length/3);
assert.equal(sm.parts.length,2);
assert.deepEqual(sm.parts.map(p=>[p.x,p.sign]),[[-.56,-1],[.56,1]]);
assert.equal(sm.parts[0].end,sm.parts[1].start);
assert(fs.readFileSync(rel+'door-families.html','utf8').includes('Eastern Palace portal'));
for(const part of sm.parts)for(let deg=0;deg<=82;deg++){
 const theta=deg*part.sign*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 for(let j=part.start;j<part.end;j+=3){
  const [x,y,z]=sm.p.slice(j,j+3),X=part.x+(x-part.x)*c-(z-part.z)*s,Z=part.z+(x-part.x)*s+(z-part.z)*c;
  assert(y>.018&&y<1.17&&X*part.sign>.006,'each door leaf clears the sill, fanlight and opposite leaf');
  if(Math.abs(Z)<.322)assert(Math.abs(X)<.69,'closed and opening leaf clears the stone jamb');
 }
}
for(const angle of ['sprite','front','side','top','orbit','inside','backtop'])for(const pose of ['','-open']){
 assert(fs.existsSync(rel+'sanctuary-trial-wood'+pose+'-'+angle+'.png'));
}
const pm=G('palace').trial;
assert.deepEqual([...new Set(pm.surfaces)].sort((a,b)=>a-b),[6,9,10,11]);
assert.equal(pm.surfaces.length,pm.p.length/3);
assert.deepEqual(pm.parts.map(p=>[p.x,p.sign]),[[-.828,-1],[.828,1]]);
assert.equal(pm.parts[0].end,pm.parts[1].start);
const palaceAnchors=JSON.parse(fs.readFileSync(rel+'palace-instances.json','utf8')).placements;
assert.deepEqual(palaceAnchors.map(a=>[a.entrance,a.room]),[[3,96],[4,97],[5,98],[36,224]]);
assert.deepEqual(palaceAnchors.map(a=>a.spriteAnchor),[[1840,1600],[2048,1808],[2256,1600],[2048,1648]]);
assert(palaceAnchors.every(a=>a.facing==='south'));
assert(fs.statSync(rel+'palace-native-opening.png').size>512);
for(const part of pm.parts)for(let deg=0;deg<=84;deg++){
 const theta=deg*part.sign*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 for(let j=part.start;j<part.end;j+=3){
  const [x,y,z]=pm.p.slice(j,j+3),X=part.x+(x-part.x)*c-(z-part.z)*s,Z=part.z+(x-part.x)*s+(z-part.z)*c;
  assert(y>.029&&X*part.sign>.006,'Castle leaves clear the sill and one another');
  if(Z<-.383||Z>.344)continue;
  const n=pm.clearance.findIndex(p=>p[1]>=y);
  assert(n>0,'going through the head of the stone arch is not allowed');
  const [a,b]=pm.clearance.slice(n-1,n+1),inner=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
  assert(Math.abs(X)+.003<inner,'Castle doors clear the actual curved stone arch at each step');
 }
}
for(const angle of ['sprite','front','side','top','orbit','inside','backtop'])for(const pose of ['','-open']){
 assert(fs.existsSync(rel+'palace-trial-wood'+pose+'-'+angle+'.png'));
}
const wref=JSON.parse(fs.readFileSync(rel+'watergate-reference.json','utf8'));
assert.deepEqual([wref.area,wref.entrance,wref.room,wref.interiorGateTile,wref.indoorFrames,wref.exteriorFixed],[59,78,267,[39,12],5,true]);
assert(wref.exteriorOverlayCells>=100);
const wm=G('watergate').trial,sm2=G('sluice').trial;
assert(!wm.parts&&!data.watergate.hinge,'the exterior remains a fixed opening');
assert(wm.surfaces.includes(12)&&fs.statSync(rel+'watergate-native-states.png').size>2000);
const prevWater=JSON.parse(execFileSync('git',['-C','kakariko-reference/private-site','show',
 'b22c14f0a5af6d2234cd0b86b31b6721c88aa6c0:dist/connected-village/asset-studio/watergate-geometry.json'],{maxBuffer:8*1024*1024})).trial;
const short=G('watergate').base;
for(const k of ['p','n','c'])assert.deepEqual(short[k],prevWater[k],'comparison keeps the previous finished mesh');
assert(wm.p.length>short.p.length&&wm.detailStart>short.detailStart,'extra approach is built from geometry, not scaling');
assert(Math.abs(data.watergate.dim[0][1]-data.watergate.trialDim[0][1])<1e-8,'width is unchanged');
assert(Math.abs(data.watergate.dim[0][0]-data.watergate.trialDim[0][0])<1e-8,'width is unchanged');
assert.equal(wm.fit.approachEndRow,3903.5);
assert(wm.fit.frontToBack/short.fit.frontToBack>1.20&&wm.fit.frontToBack/short.fit.frontToBack<1.27);
assert(fs.statSync(rel+'watergate-detail-check.png').size>10_000);
assert(fs.statSync(rel+'watergate-length-check.png').size>10_000);
const galleryHTML=fs.readFileSync(rel+'gallery.html','utf8');
const galleryCards=[...galleryHTML.matchAll(/<li class="card"><a href="\.\/\?asset=([^&]+)&amp;view=orbit"/g)].map(m=>m[1]);
assert.deepEqual(galleryCards.sort(),Object.keys(data).sort(),'gallery renders every 3D asset exactly once');
for(const m of galleryHTML.matchAll(/(?:href|src)="([^"#]+)"/g)){
 const relative=m[1].split('?')[0];
 if(!relative||relative==='./')continue;
 assert(fs.existsSync(rel+relative),'live gallery destination or preview exists: '+relative);
}
assert(wm.worn&&wm.surfaces.includes(13)&&!short.surfaces.includes(13));
assert(wm.p.length/9<25_000&&fs.statSync(rel+'watergate-geometry.json').size<6_600_000,'rounded geometry stays within phone budget');
assert(fs.statSync(rel+'watergate-weather-check.png').size>10_000);
const priorRounded=JSON.parse(execFileSync('git',['-C','kakariko-reference/private-site','show',
 '9a615763d768a2a5a35abd9dc4757139279ae6dc:dist/connected-village/asset-studio/watergate-geometry.json'],{maxBuffer:9*1024*1024})).trial;
assert.equal(wm.fit.deck,priorRounded.fit.deck);
assert(Math.abs(wm.fit.headroom-priorRounded.fit.headroom)<1e-8);
assert(wm.roof.centerHeight>priorRounded.roof.centerHeight+.30);
assert(wm.platform.top>wm.platform.base+.30&&wm.platform.width===wm.fit.deck,'raised full-width masonry platform');
assert(wm.platform.rear< -4.4&&wm.platform.front>3.7,'platform supports both the rear box and front approach');
assert(wm.surfaces.slice(wm.platform.start/3,wm.platform.end/3).every(k=>k===13),'platform uses the rounded weathered stone surface, not dirt');
assert.deepEqual(wm.stairs.upper.map(k=>k.row),[3834,3837,3841]);
assert.deepEqual(wm.stairs.lower.map(k=>k.row),[3888,3892,3896,3900]);
for(const t of [wm.stairs.upper,wm.stairs.lower])for(let k=1;k<t.length;k++){
 assert(t[k].top<t[k-1].top&&t[k].z0>t[k-1].z0,'each tread rises toward the opening');
 assert(t[k].z0<=t[k-1].z1,'adjacent stairs meet without an open gap');
}
const flight=wm.stairs.lower;
assert.equal(flight.length,4);
const sourceAngle=wm.fit.angle*Math.PI/180;
for(const [i,t] of flight.entries()){
 assert.equal(t.face,t.row+2);assert.equal(t.seam,t.row+3);
 assert.equal(t.x1-t.x0,26/16);
 assert(Math.abs(t.top-t.bottom-.130)<1e-8,'four equal physical rises');
 assert(t.z1-t.z0>.20&&Math.abs((t.z1-t.z0)-(flight[0].z1-flight[0].z0))<1e-8,'even, walkable tread depth');
 assert(Math.abs(wm.fit.origin[1]+wm.fit.ppu*(t.z1*Math.sin(sourceAngle)-t.top*Math.cos(sourceAngle))-t.face-.85)<1e-8,'nosing registers to the exact source band');
 if(i){assert.equal(t.z0,flight[i-1].z1);assert(Math.abs(t.top-flight[i-1].bottom)<1e-8);}
}
assert(Math.abs(flight[0].top-wm.platform.top-.002)<1e-8,'top tread leads directly onto the platform');
const stair=wm.stairs.masonry;
assert(Math.abs(flight.at(-1).bottom-stair.ground)<1e-8,'fourth riser reaches the apron');
assert.equal(stair.pillars.length,2);
assert.equal(stair.footing.y1,stair.ground);
assert.equal(stair.apron.y1,stair.ground);
assert(stair.footing.z0<wm.platform.front-.24&&stair.footing.z1>flight.at(-1).z1,'foundation is keyed beneath landing and extends under the bottom stair');
function verticalRange(part,x,z){
 const ys=[];
 for(let i=part.start;i<part.end;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=wm.p.slice(i,i+9);
  const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
  if(Math.abs(det)<1e-9)continue;
  const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det;
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)ys.push(u*ay+v*by+(1-u-v)*cy);
 }
 return [Math.min(...ys),Math.max(...ys)];
}
for(const [i,c] of stair.courses.entries()){
 // Probe the actual geometry under each foot plant, not just step metadata.
 for(const x of [-.60,0,.60])for(const blend of [.24,.53,.81]){
  const {z0,z1,top}=flight[i],z=z0*(1-blend)+z1*blend;
  const layers=[stair.footing,...stair.courses.slice(i+1).reverse().map(o=>[o.core,o.bedding,o.tread]),c.core,c.bedding,c.tread].flat();
  let height=stair.footing.y0;
  for(const layer of layers){
   const [min,max]=verticalRange(layer,x,z);
   assert(min<=height+.000001&&max>height-1e-8,'no air gap in the load path');
   height=max;
  }
  assert(Math.abs(height-top)<1e-8,'foot plant meets the actual flat stone tread');
 }
 assert(c.tread.z1-c.core.z1<=.01800001,'small rounded nosing, not a cantilevered slab');
}
const priorMasonry=JSON.parse(execFileSync('git',['-C','kakariko-reference/private-site','show',
 'ed7f79c15ad1dabb141362d722be5fd5b8ae416a:dist/connected-village/asset-studio/watergate-geometry.json'],{maxBuffer:9*1024*1024})).trial;
assert.deepEqual(flight,priorMasonry.stairs.lower,'all four confirmed steps are unchanged');
for(const [i,c] of stair.courses.entries())for(const k of ['core','bedding','tread']){
 const old=priorMasonry.stairs.masonry.courses[i][k], now=c[k];
 assert.deepEqual(wm.p.slice(now.start,now.end),priorMasonry.p.slice(old.start,old.end),'stone courses and tread geometry unchanged');
}
const levelRoute=wm.rail.route.filter(([x,y,z])=>x>0&&z>=wm.platform.front-.20);
assert(levelRoute.length>=2&&levelRoute.every(([,y])=>y===flight[0].top),'front coping is level into the walkway');
for(const {side,inner,outer,front,back,seat,...part} of stair.pillars){
 const x=side*(inner+outer)/2,z=(front+back)/2;
 const [a,b]=verticalRange(part,x,z);
 const [footBottom,footTop]=verticalRange(stair.footing,x,z);
 const [railBottom,railTop]=verticalRange(wm.rail,x,z);
 assert(footBottom<a&&a<footTop&&b>footTop,'each pillar bears on the same foundation');
 assert(railBottom<b&&Math.abs(b-seat)<1e-8&&railTop>b,'upright pillar seat intersects the underside of the straight rail');
 assert(inner>flight[0].x1&&front>flight.at(-1).z1&&back>flight[1].z1,'posts flank the front without narrowing the steps');
 const freeZ=(back+wm.platform.front)/2;
 assert.deepEqual(verticalRange(part,x,freeZ),[Infinity,-Infinity],'no ramp or wall between the pillar and platform');
}
const src=wm.sourceTrace;
assert.deepEqual(src.rims,[[1888,1903],[1937,1952]]);
assert.deepEqual(src.railBands,[3842,3850,3858,3866,3874]);
assert.equal(wm.rail.widthNative,15/16,'the actual coping matches the native width');
assert.deepEqual(src.mouth.map(([y,l,r])=>r-l),[16,18,20,22,22,22,22,22,22,22]);
assert(src.rosettes.length===6&&src.rosettes.every(([l,r])=>r-l===10));
assert(fs.statSync(rel+'watergate-sprite-trace.png').size>20_000);
const railEdges=new Map(),route=wm.rail.route;
assert(route[0][0]>1.4&&route.at(-1)[0]<-1.4&&route[0][2]>4.4);
for(let i=1;i<route.length/2;i++)assert(route[i][2]<route[i-1][2],'the right rail climbs and turns without folding back');
const mid=route.length/2;
assert(route[mid-1][0]>1.3&&route[mid][0]<-1.3&&route[mid][2]===route[mid-1][2]&&route[mid][2]<-4.3,'continuous stone return behind the box');
for(let i=wm.rail.start;i<wm.rail.end;i+=9){
 const t=[0,3,6].map(k=>wm.p.slice(i+k,i+k+3).join(','));
 assert.equal(new Set(t).size,3);
 for(let k=0;k<3;k++){const e=[t[k],t[(k+1)%3]].sort().join('|');railEdges.set(e,(railEdges.get(e)??0)+1);}
}
assert([...railEdges.values()].every(n=>n===2),'one closed rounded rail, not detached sections');
assert(fs.statSync(rel+'watergate-stairs-rail.png').size>10_000);
assert.equal(wm.roof.sections.length,20);
assert(wm.roof.sections.every(n=>n===36)&&wm.roof.ledgeAcross>.4);
const oldRim=JSON.parse(execFileSync('git',['-C','kakariko-reference/private-site','show',
 'd4e024af2cb85b765d91d45cd1e36be8a4586dc5:dist/connected-village/asset-studio/watergate-geometry.json'],{maxBuffer:9*1024*1024})).trial;
assert.equal(wm.roof.centerHeight,oldRim.roof.centerHeight,'never lower the center deck');
assert.equal(wm.roof.outerHeight,oldRim.roof.outerHeight,'existing base shelf is preserved');
assert(wm.roof.crown.aboveCarvings>.078,'rounded rail crest clears the highest original relief');
const {tablet,relief}=wm.roof.panel;
assert.deepEqual(wm.p.slice(tablet.start,tablet.end),oldRim.p.slice(oldRim.roof.shell.end,oldRim.roof.shell.end+tablet.end-tablet.start),'carved tablet base is untouched');
const oldReliefEnd=oldRim.roof.panel.relief.end;
assert.deepEqual(wm.p.slice(relief.start,relief.end),oldRim.p.slice(oldReliefEnd-(relief.end-relief.start),oldReliefEnd),'all roof carving vertices stay put');
assert.deepEqual(wm.stairs.lower,oldRim.stairs.lower);
assert.deepEqual(wm.rail.route,oldRim.rail.route,'the front pillars and walkway rail stay put');
const crownY=wm.roof.crown.crest;let topCount=0;
for(let i=wm.roof.shell.start;i<wm.roof.shell.end;i+=3)if(Math.abs(wm.p[i+1]-crownY)<.000001)topCount++;
assert(topCount>=144,'the raised crown is continuous around all four sides');
const {seat,wallTop,shell}=wm.roof;
assert(seat<wallTop&&wallTop-seat>.035,'the roof seats into the top stone course');
const edges=new Map(),vertices=new Set();
for(let i=shell.start;i<shell.end;i+=9){
 const t=[0,3,6].map(k=>wm.p.slice(i+k,i+k+3).join(','));
 assert.equal(new Set(t).size,3,'no degenerate roof-shell faces');
 for(let k=0;k<3;k++){
  vertices.add(t[k]);
  const key=[t[k],t[(k+1)%3]].sort().join('|');
  edges.set(key,(edges.get(key)??0)+1);
 }
}
assert([...edges.values()].every(hits=>hits===2),'closed roof shell: no boundary edges or detached trim');
assert.equal(vertices.size-edges.size+(shell.end-shell.start)/9,2,'one closed shell');
// The former air gap above the sidewalls is now blocked by both faces of
// the actual stone shell, independently of the camera and material.
for(const z of [-3.6,-2.7,-1.8,-.95]){
 const xhits=[];
 for(let i=shell.start;i<shell.end;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=wm.p.slice(i,i+9),y=wallTop+.11;
  const det=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);
  if(Math.abs(det)<1e-8)continue;
  const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/det;
  const v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/det;
  if(u>=0&&v>=0&&u+v<=1)xhits.push(ax*u+bx*v+cx*(1-u-v));
 }
 assert(xhits.some(x=>x>1.7)&&xhits.some(x=>x< -1.7),'no open roof-to-wall seam along either side');
}
assert(fs.statSync(rel+'watergate-roof-seam.png').size>10_000);
assert(fs.statSync(rel+'watergate-roof-check.png').size>10_000);
const grade=wm.siteGrade;
assert(grade.raisedBy>.09&&grade.raisedBy<.11,'a small rise relative to flanking terrain, not a new stair');
assert(grade.grade-grade.channel>.20&&grade.channel>grade.bed,'the channel is below dry grade and above the bed');
const wetSides=new Set(),drySides=new Set();
for(let i=grade.start;i<grade.end;i+=9){
 const part=wm.surfaces[i/3],ys=[wm.p[i+1],wm.p[i+4],wm.p[i+7]];
 if(part===12){
  for(const y of ys)assert(Math.abs(y-grade.channel)<.00011,'no raised water slab');
  wetSides.add(Math.sign(wm.p[i]));
 }
 if(part===9&&ys.every(y=>Math.abs(y-grade.grade)<.00011))drySides.add(Math.sign(wm.p[i]));
}
assert.deepEqual([...wetSides].sort(),[-1,1]);
assert(drySides.has(-1)&&drySides.has(1),'each side has modeled dry ground above water');
assert(wm.sourceTrace.banks[0].find(([r,x])=>x)[0]<wm.sourceTrace.banks[1].find(([r,x])=>x)[0],
 'east and west wet reaches are offset as in the sprite, not mirrored blue strips');
const W=wm.fit;
assert.equal(W.anchors.length,18);
assert.equal(W.deck,62/16,'roof clear width comes from the two source rim columns');
assert(Math.abs(W.headroom-1.53)<1e-8,'arch retains real clear height, independent of pixel depth');
for(const marker of prevWater.fit.anchors){
 const actual=W.anchors.find(a=>a.name===marker.name);
 assert.deepEqual(actual.pixel,marker.pixel,'same original sprite landmark: '+marker.name);
 if(marker.name==='foot of south stairs')assert.equal(actual.xyz[1],wm.stairs.masonry.ground,'ground marker reflects the modeled footing grade');
}
const tilt=W.angle*Math.PI/180;
for(const {name,xyz:[x,y,z],pixel:[u,v]} of W.anchors){
 assert(Math.hypot(W.origin[0]+W.ppu*x-u,W.origin[1]+W.ppu*(Math.sin(tilt)*z-Math.cos(tilt)*y)-v)<.0001,name+' folds back onto its source marker');
 if(name.startsWith('medallion')||name==='mouth apex'||name==='hood lip'){
  let nearest=100;
  for(let j=0;j<wm.p.length;j+=3)nearest=Math.min(nearest,Math.hypot(wm.p[j]-x,wm.p[j+1]-y,wm.p[j+2]-z));
  assert(nearest<.002,name+' projected marker is also an actual mesh vertex');
 }
}
assert(data.watergate.hasBefore&&fs.existsSync(rel+'watergate-proportion-check.png'));
assert.notDeepEqual(G('watergate').base.p,wm.p);
const room=wm.interior,rear=wm.rearClosure;
assert(room&&rear&&room.steps.length===6);
assert(room.upper.top===.33&&room.landing<-.60);
assert(room.steps[0].z1<room.upper.z1-.4,'enter the door before descending');
for(const [i,t] of room.steps.entries()){
 const prev=i?room.steps[i-1]:room.upper;
 assert.equal(t.z1,prev.z0);
 assert(Math.abs(prev.top-t.top-.16)<1e-8,'consistent descending riser size');
 const z=(t.z1+t.z0)/2;
 for(const x of [-.60,0,.60]){
  assert(Math.abs(verticalRange(t,x,z)[1]-t.top)<1e-8,'each step is solid real geometry');
  assert.deepEqual(verticalRange(wm.platform,x,z),[Infinity,-Infinity],'platform does not fill the interior stairwell');
 }
}
assert(Math.abs(room.steps.at(-1).top-room.landing)<1e-8);
for(const x of [-.60,0,.60])for(const y of [.46,.83,1.17]){
 let closed=false;
 for(let i=0;i<wm.p.length;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=wm.p.slice(i,i+9),d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(d)<1e-9)continue;
  const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d;
  if(u<0||v<0||u+v>1)continue;
  const Z=az*u+bz*v+cz*(1-u-v);
  assert(Z<=rear.inside+.0001,'the front entrance is open all the way to the low landing');
  if(i>=rear.start&&i<rear.end)closed=true;
 }
 assert(closed,'no second doorway or light leaking through the rear wall');
}
assert.equal(sm2.parts.length,2);assert.equal(data.sluice.hinge.motion,'slide');
for(const h of sm2.parts)for(let j=h.start;j<h.end;j+=3){
 const [x,y,z]=sm2.p.slice(j,j+3);
 assert(x*h.sign>0); // neither reaches across the center seam
 assert(y>.155&&y<1.536&&z>sm2.gap[0]&&z<sm2.gap[1],'plate always fits between the pocket walls');
 const stowed=x*h.sign+data.sluice.hinge.distance;
 assert(stowed>sm2.track[0]&&stowed<sm2.track[1],'whole plate stows past the channel edge');
}
for(const angle of ['sprite','front','side','top','orbit','inside','backtop']){
 assert(fs.existsSync(rel+'watergate-trial-wood-'+angle+'.png'));
 for(const pose of ['','-open'])assert(fs.existsSync(rel+'sluice-trial-wood'+pose+'-'+angle+'.png'));
}
const rearPaint=new Set();
for(let i=door.movingStart;i<door.p.length;i+=3)if(door.n[i+2]<-.75&&door.p[i+2]<=.0661)
 rearPaint.add(door.c.slice(i,i+3).map(v=>Math.round(255*v)).join(','));
assert(rearPaint.size>=4,'interior-facing paint includes boards, joinery and hardware');
for(const id in data){
 const spec=data[id],m=G(id);
 assert.equal(!!m.trial,spec.hasTrial);
 for(const v of Object.keys(m)){
  for(const k of ['p','n','c'])assert.equal(m[v].p.length,m[v][k].length);
  for(const angle of ['sprite','front','side','top','orbit'])assert(fs.existsSync(rel+id+'-'+v+'-'+angle+'.png'));
 }
}
const three=await import(new URL('../../../../'+site+'young/vendor/three.module.min.js',import.meta.url));
class Stub {
 constructor(id){this.id=id;this.dataset={};this.attrs={};this.clientWidth=350;this.clientHeight=310;this.complete=true;this.naturalWidth=32;this.naturalHeight=32;}
 setAttribute(a,b){this.attrs[a]=String(b);}
 setPointerCapture(){}
 append(e){buttons.push(e)}
 getContext(){return {setTransform(){},drawImage(){}};}
}
let buttons;
for(const ready of [true,false]){
 buttons=[]; const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,new Stub(k));return nodes.get(k);};
 get('height').value=100;get('opacity').value=0;
 const queried=[],snapshots=[],prefs=new Map(),frames=[];
 class Renderer{
  constructor(){if(!ready)throw Error('No WebGL');}
  setPixelRatio(){}setSize(){}
  render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld();snapshots.push({pose:camera.position.toArray(),height:scene.children.at(-1).scale.y,pivot:scene.children.at(-1).userData.pivot,parts:scene.children.at(-1).userData.parts,material:scene.children.at(-1).material});}
 }
 const context=vm.createContext({console,Image:class {set src(v){queueMicrotask(()=>this.onload?.());}},URLSearchParams,location:{search:'?asset=bush'},window:{devicePixelRatio:1,addEventListener(){},requestAnimationFrame(fn){frames.push(fn)}},
 document:{getElementById:get,createElement:()=>new Stub(),querySelectorAll:()=>buttons},
 localStorage:{getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)},
 fetch:async url=>{queried.push(url);return {ok:true,json:async()=>JSON.parse(fs.readFileSync(rel+url.slice(2),'utf8'))};}
 });
 const exports={...three,WebGLRenderer:Renderer};
 const mod=new vm.SourceTextModule(source,{context});
 await mod.link(()=>new vm.SyntheticModule(Object.keys(exports),function(){
  for(const [k,v] of Object.entries(exports))this.setExport(k,v);
 },{context}));
 await mod.evaluate();await new Promise(r=>setImmediate(r));
 assert.equal(buttons.length,11);
 assert.equal(get('height').max,200);
 assert.equal(get('trial').attrs['aria-pressed'],'true');
 if(ready)assert.deepEqual(queried,['./studio.json','./bush-geometry.json'],'do not load the whole catalog');
 else assert.equal(get('proof').src,'./bush-trial-sprite.png');
 await get('base').onclick();assert.equal(get('base').attrs['aria-pressed'],'true');
 get('side').onclick();assert.equal(get('side').attrs['aria-pressed'],'true');
 if(ready){
  const p=snapshots.at(-1).pose;
  assert(p[0]>14&&p[2]<.01);
  get('height').value=200;get('height').oninput();assert.equal(snapshots.at(-1).height,2);
  get('reset').onclick();assert.equal(snapshots.at(-1).height,1);
  get('opacity').value=45;get('opacity').oninput();assert.equal(get('ghost').hidden,false);
  get('view').onpointerdown({clientX:0,clientY:0,pointerId:1});
  get('view').onpointermove({clientX:30,clientY:20});
  assert.equal(get('sprite').attrs['aria-pressed'],'false');assert.equal(get('ghost').hidden,true);
 }else assert.equal(get('proof').src,'./bush-base-side.png');
 get('notes').value='Try a fuller skirt';get('notes').oninput();
 await buttons.find(b=>b.dataset.asset==='fence').onclick();
 assert.equal(get('source').src,'./fence.png');
 assert.equal(get('height').max,150);
 assert.equal(get('notes').value,'');
 await buttons.find(b=>b.dataset.asset==='bush').onclick();
 assert.equal(get('notes').value,'Try a fuller skirt');
 await buttons.find(b=>b.dataset.asset==='door').onclick();
 assert.equal(get('doorControls').hidden,false);
 assert.equal(get('doorFinish').attrs['aria-pressed'],'true');
 if(ready){
  assert.equal(snapshots.at(-1).material.type,'ShaderMaterial');
  assert.equal(snapshots.at(-1).material.name,'Kakariko door realistic wood');
  assert.equal(snapshots.at(-1).pivot.children[0].material,snapshots.at(-1).material);
 }else assert.equal(get('proof').src,'./door-trial-wood-sprite.png');
 get('doorFinish').onclick();
 if(ready)assert.equal(snapshots.at(-1).material.type,'MeshStandardMaterial');
 else assert.equal(get('proof').src,'./door-trial-sprite.png');
 get('doorFinish').onclick();
 assert.equal(get('swingDoor').attrs['aria-pressed'],'false');
 assert.equal(get('backtop').hidden,false);
 get('backtop').onclick();
 if(ready){
  const {pose}=snapshots.at(-1);assert(pose[1]>9&&pose[2]<-12);
 }else assert.equal(get('proof').src,'./door-trial-wood-backtop.png');
 get('inside').onclick();
 if(ready)assert(snapshots.at(-1).pose[2]<-14);
 get('swingDoor').onclick();
 assert.equal(get('swingDoor').attrs['aria-pressed'],'true');
 if(ready){
  const p=snapshots.at(-1).pivot;
  assert(p&&p.position.x===doorData.hinge.x&&p.position.z===doorData.hinge.z);
  for(const t of [100,310])frames.shift()(t);
  assert.equal(p.rotation.y,-Math.PI/4);
  frames.shift()(520);assert.equal(p.rotation.y,-Math.PI/2);
  get('swingDoor').onclick();
  for(const t of [600,1020])frames.shift()(t);
  assert(p.rotation.y===0);
 }else{
  assert.equal(get('proof').src,'./door-trial-wood-open-inside.png');
  get('swingDoor').onclick();assert.equal(get('proof').src,'./door-trial-wood-inside.png');
 }
 await get('base').onclick();assert.equal(get('doorControls').hidden,true);
 await buttons.find(b=>b.dataset.asset==='sanctuary').onclick();
 assert.equal(get('base').hidden,true);
 assert.equal(get('doorControls').hidden,false);
 assert.equal(get('doorFinish').hidden,true); // no cottage atlas needed
 get('backtop').onclick();get('swingDoor').onclick();
 if(ready){
  const {parts,material}=snapshots.at(-1);
  assert.equal(parts.length,2);
  assert.equal(material.type,'ShaderMaterial');
  for(const t of [1400,1820])frames.shift()(t);
  assert(parts.every((p,i)=>Math.abs(p.node.rotation.y-(i? -1:1)*82*Math.PI/180)<1e-9));
 }else assert.equal(get('proof').src,'./sanctuary-trial-wood-open-backtop.png');
 await buttons.find(b=>b.dataset.asset==='palace').onclick();
 get('backtop').onclick();get('swingDoor').onclick();
 if(ready){
  const {parts,material}=snapshots.at(-1);
  assert.equal(material.type,'ShaderMaterial');
  assert.equal(parts.length,2);
  for(const t of [2200,2620])frames.shift()(t);
  assert(parts.every((p,i)=>Math.abs(p.node.rotation.y-(i?-1:1)*84*Math.PI/180)<1e-9));
 }else assert.equal(get('proof').src,'./palace-trial-wood-open-backtop.png');
 await buttons.find(b=>b.dataset.asset==='watergate').onclick();
 assert.equal(get('doorControls').hidden,true);
 assert.equal(get('nativeEvidence').href,'./watergate-native-states.png');
 if(!ready)assert.equal(get('proof').src,'./watergate-trial-wood-sprite.png');
 assert.equal(get('fitProof').href,'./watergate-proportion-check.png');
 assert.equal(get('detailProof').href,'./watergate-detail-check.png');
 assert.equal(get('lengthProof').href,'./watergate-length-check.png');
 assert.equal(get('weatherProof').href,'./watergate-weather-check.png');
 assert.equal(get('roofProof').href,'./watergate-roof-check.png');
 assert.equal(get('seamProof').href,'./watergate-roof-seam.png');
 assert.equal(get('railProof').href,'./watergate-stairs-rail.png');
 assert.equal(get('traceProof').href,'./watergate-sprite-trace.png');
 assert.equal(get('inside').textContent,'Interior stairs (cutaway)');
 get('inside').onclick();
 if(!ready)assert.equal(get('proof').src,'./watergate-trial-wood-inside.png');
 get('backtop').onclick();
 if(!ready)assert.equal(get('proof').src,'./watergate-trial-wood-backtop.png');
 get('sprite').onclick();
 assert.equal(get('base').hidden,false);
 await get('base').onclick();if(!ready)assert.equal(get('proof').src,'./watergate-base-wood-sprite.png');
 await get('trial').onclick();
 await buttons.find(b=>b.dataset.asset==='sluice').onclick();
 assert.equal(get('source').src,'./watergate-sluice-sprite.png');
 assert.equal(get('swingDoor').textContent,'Open sluice');
 get('swingDoor').onclick();
 if(ready){
  const {parts}=snapshots.at(-1);
  assert.equal(parts.length,2);
  for(const t of [3000,3420])frames.shift()(t);
  assert.deepEqual(parts.map(p=>p.node.position.x),[-1.1,1.1]);
  assert(parts.every(p=>p.node.rotation.y===0));
 }else assert.equal(get('proof').src,'./sluice-trial-wood-open-sprite.png');
}
assert(fs.readFileSync(site+'index.html').equals(game),'viewer checks did not change game HTML');
console.log('Eleven assets; baseline vs trial, side view, height reset, overlay, orbit and notes passed. Static fallback and unchanged game verified.');
