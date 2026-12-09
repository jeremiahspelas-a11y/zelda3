import assert from 'node:assert/strict';
import fs from 'node:fs';
import './grade.js';

const {profile,sample}=globalThis.ZeldaBedroomGrade;
for(const name of ['begin','establish','zelda'])assert.equal(profile(name).phase,'telepathy');
assert.equal(profile('wake',.5).phase,'waking');
for(const name of ['prepare','uncle','departure','ready','play'])assert.equal(profile(name).phase,'awake');
const palette=['begin','wake','uncle'].map((stage,i)=>profile(stage,i===1?.5:0));
const swatches=[[.19,.15,.09],[.42,.31,.23],[.66,.53,.35],[.77,.80,.90]];
const colors=swatches.map(color=>palette.map(p=>sample(color,p)));
for(const trio of colors){
 const [night,dawn,awake]=trio;
 assert.ok(night[2]>night[0]*2.3&&night[0]>night[1], 'Deep blue with violet detail');
 assert.ok(awake[0]>dawn[0]&&dawn[0]>night[0]);
 assert.notDeepEqual(awake,night);
}
assert.ok(colors[0][0][2]<colors[3][0][2], 'Detail retained in shadows and bedding');
assert.ok(profile('zelda',0,.095).flash<=1.086);
const html=fs.readFileSync('dist/connected-village/index.html','utf8');
assert.match(html,/setBedroomGrade\(inBedroom\?'play':null/);
assert.match(html,/if\(bedroomLight<=0\.\|\|world.x<bedroomRoom.x/);
assert.match(html,/renderRoomLighting\(\);gl_FragColor.rgb=shadeBedroom/);
assert.match(html,/rom-bedroom-grade.js\?v=rom-blue2/);
console.log(colors.map(row=>row.map(c=>c.map(v=>(v*255).toFixed(0)))));
console.log('ROM bedroom tone: original deep violet shadows, stage colour recovery, scoped draw, unchanged outside.');
