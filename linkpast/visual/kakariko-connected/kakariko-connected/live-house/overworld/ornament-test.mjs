import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root='kakariko-reference/private-site/dist/connected-village/';
const src=fs.readFileSync(root+'index.html','utf8');
const before=src.indexOf('const WIDE_LIGHT='),end=src.indexOf('const conn=(()=>{',before);
const t=fs.readFileSync(root+'world/light-field.bin');
const {meta,world,emit}=vm.runInNewContext(src.slice(before,end)+`
 ({meta:WIDE_LIGHT,world:makeWideLight(WIDE_LIGHT,bytes),emit:drawRegisteredOrnaments})
`,{bytes:new Uint8Array(t)});
const {records,cells}=meta.ornaments;
const count=(f)=>records.filter(p=>p.family===f).length;
assert.equal(count('pillar'),29);
assert.equal(count('mask'),13);
assert.equal(count('arch'),2);
assert.equal(count('grave'),14);
assert.equal(new Set(records.map(r=>r.rect.slice(0,2).join(','))).size,58);
assert.equal(cells.length,968);
assert.equal(new Set(cells).size,968);
const prior=meta.eastRoutes.pillars.items;
assert.deepEqual(Array.from(records.filter(r=>r.family==='pillar'&&r.screen===45),p=>p.feet[0].map((v,i)=>v/16-(i===0?32:128)).join(',')).sort(),
 Array.from(prior,xy=>xy.join(',')).sort());
const anchors=p=>p.feet.map(([u,v])=>[u/16-32,v/16-128]);
for(const p of records){
 const [u,v,w,h]=p.rect;
 const [i,j]=[u/8,v/8];
 assert(i%64+w/8<=64&&j%64+h/8<=64&&p.screen===Math.floor(j/64)*8+Math.floor(i/64),'owner chunk drift');
 for(const [a,b] of p.feet)assert(a>u&&a<u+w&&b>v&&b<v+h&&world.staticSolid(a/16-32,b/16-128),'foot must be within native blocker');
 const faces=[];
 emit([p],world.height,(q,n,col,mat)=>faces.push({q,n,col,mat}));
 assert(faces.length>30&&faces.every(f=>f.q.flat().every(Number.isFinite)&&f.n.every(Number.isFinite)&&f.mat===45));
 assert(faces.some(f=>f.n[1]>.5),'top extends the sprite into full 3D');
 if(p.family==='grave'){for(let i=0;i<4;i++)assert(!world.staticSolid((u+8*i+4)/16-32,(v+28)/16-128),'headstone may not extend into its path');}
 if(p.family!=='arch')continue;
 const left=(u+32)/16-32,right=(u+64)/16-32;
 const ground=Math.max(...anchors(p).map(([x,z])=>world.height(x,z)));
 const middle=(left+right)/2;
 for(let pz=v+24;pz<=v+56;pz+=4){
  const Z=pz/16-128;
  assert(!world.staticSolid(middle,Z),'native arch aisle must stay open');
 }
 assert(faces.filter(f=>Math.min(...f.q.map(q=>q[0]))<middle&&Math.max(...f.q.map(q=>q[0]))>middle)
   .every(f=>f.q.every(q=>q[1]>=ground+2.30)),'no ornament geometry may span the arch below the lintel');
}
assert(src.includes("'Show sprite-aligned asset footprints'")&&src.includes("if(mapFits&&mapMode==='light')"));
assert(!src.includes('drawRuinPillars(extra.pillars,'));
// Verify the actual World map paint path, not just the marker data.
const mapPaint=src.slice(src.indexOf(' function makeMapMarks(){'),src.indexOf(' async function setFull('));
const node=tag=>({tag,attr:{},style:{},textContent:'',setAttribute(k,v){this.attr[k]=v;}});
const svg={nodes:[],replaceChildren(){this.nodes=[];},append(e){this.nodes.push(e);}};
const state={svg,status:node('status'),pick:null,edit:node('a'),fits:node('button'),foot:node('small'),collision:node('button'),visit:node('a')};
const make=vm.runInNewContext(mapPaint+
 `
(mode)=>{mapMode=mode;makeMapMarks();}`,{
  document:{createElementNS:(_,tag)=>node(tag)},svgNS:'svg',fullMeta:{light:{screens:[]},dark:{screens:[]}},
  WIDE_LIGHT:meta,SPRITE_BUILDINGS:[{id:'building'}],spriteBuildingAnchor:()=>({x:108,front:48.875}),
  mapUI:state,mapMode:'light',mapFits:true,mapCollision:false,mapLinks:false,mapHydro:false,indoors:()=>true,wideLight:null,
  mapOptions:{light:'Light World',dark:'Dark World'}
 });
make('light');
assert.equal(svg.nodes.filter(n=>n.tag==='circle').length,60,'two arches have two actual support feet each');
assert.equal(svg.nodes.filter(n=>n.tag==='rect').length,1);
assert.equal(state.fits.attr['aria-pressed'],'true');
assert.match(state.foot.textContent,/headstones/);
make('dark');
assert.equal(svg.nodes.length,0);assert(state.fits.hidden);
console.log('58 registered stone assets (52 new), 968 distinct native footprint cells, 9 screens, existing bridge pillars reused and both arch routes clear.');
