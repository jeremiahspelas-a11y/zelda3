import fs from 'node:fs';import assert from 'node:assert/strict';
const root='kakariko-reference/private-site/dist/connected-village/world/';
const regional=JSON.parse(fs.readFileSync(root+'kakariko-combined.json','utf8'));
for(const [world,first,count,native] of [['light',0,200,14],['dark',64,185,3]]){
 const m=JSON.parse(fs.readFileSync(root+`overworld-${world}.json`,'utf8'));
 assert.equal(m.size,4096);assert.equal(m.tileSize,512);assert.equal(m.screens.length,64);
 for(const [i,s] of m.screens.entries()){
  assert.equal(s.id,first+i);assert.equal(s.x,i%8*512);assert.equal(s.y,Math.floor(i/8)*512);
  assert.ok(s.owner>=first&&s.owner<=first+63);assert.equal(s.playable, first===0&&regional.screens.some(r=>r.id===s.id&&r.status==='playable'));
 }
 for(const [which,dim] of [[m.full,4096],[m.overview,2048]]){
  const f=fs.readFileSync(root+which);assert.equal(f.readUInt32BE(16),dim);assert.equal(f.readUInt32BE(20),dim);
 }
 const hydro=m.surfaceSeams;
 assert.equal(hydro.joins.length,112);
 assert.equal(hydro.bridgedSeams,world==='light'?36:38);
 const unique=new Set();
 for(const [a,b,dry,bankA,bankB,both] of hydro.joins){
  unique.add(a+':'+b);
  assert.equal(dry+bankA+bankB+both,64);
  const totals=[0,0,0,0];
  for(const [A,B,x,y,u,v,k,body] of hydro.spans){
   if(A!==a||B!==b)continue;
   assert.ok(k>=1&&k<=3&&body>0&&body<=hydro.wetRegions);
   assert.ok([x,y,u,v].every(q=>q%8===0&&q>=0&&q<=4096));
   assert.ok(b-a===1?x===u&&v>y:y===v&&u>x);
   totals[k]+=(u-x+v-y)/8;
  }
  assert.deepEqual(totals.slice(1),[bankA,bankB,both]);
 }
 assert.equal(unique.size,112);
 assert.equal(m.edges.length,count);assert.equal(m.travel.length,native);
 for(const [a,b,x1,y1,x2,y2,k] of m.edges){
  assert.ok((b-a===1&&x1===x2&&y2-y1>=24)||(b-a===8&&y1===y2&&x2-x1>=24));
  assert.equal(k,m.screens[a-first].owner===m.screens[b-first].owner?'internal':'border');
  assert.ok([x1,y1,x2,y2].every(v=>v>=0&&v<=4096));
 }
 for(const t of m.travel)assert.ok(t.xy.every(v=>v>=0&&v<4096),JSON.stringify(t));
 if(first===0){
  assert.equal(m.matchedKakarikoCrops,regional.screens.length);
  for(const trail of regional.trails){
   const X=(trail.seam[0]+32)*16;const Y=(trail.seam[1]+128)*16;
   assert.ok(m.edges.some(([a,b,x,y,u,v])=>((a===trail.a&&b===trail.b)||(a===trail.b&&b===trail.a))&&X>=x&&X<=u&&Y>=y&&Y<=v),JSON.stringify(trail));
  }
 }
 console.log(world, 'verified 64 positions, image resolution, borders and travel records');
}
