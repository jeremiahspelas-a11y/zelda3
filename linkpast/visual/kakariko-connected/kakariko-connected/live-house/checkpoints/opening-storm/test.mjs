import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const here=new URL('./',import.meta.url),site=process.argv[2]??new URL('../../dist/connected-village/',here);
const file=n=>typeof site==='string'?site+'/'+n:new URL(n,site);
const s=readFileSync(file('index.html'),'utf8'),script=readFileSync(file('opening-storm.js'),'utf8');
const cycleLess=script.replace(/ \/\/ One randomized outdoor storm event list[\s\S]*?(?= function makeSeeds)/,'')
  .replace('stormBeat,makeStormTimeline,makeSeeds','stormBeat,makeSeeds')
 .replaceAll('\n varying mediump float splashZ;\n uniform mediump vec2 porchClip;','')
 .replace('mix(34.,15.,porchClip.x)','34.')
 .replace('tip=e;splashZ=eye.z+d.z;','tip=e;')
 .replace('*mix(1.,smoothstep(porchClip.y,porchClip.y+.18,splashZ),porchClip.x)','')
 .replace(",'porchClip'",'').replace('beat,porch,reduced','beat,reduced')
 .replace('\n    gl.uniform2f(u.porchClip,Number.isFinite(porch)?1:0,porch??0);','');
assert.equal(cycleLess,readFileSync(new URL('opening-storm.js',here),'utf8'));
for(const m of s.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
const {stormBeat,makeSeeds,createRain}=vm.runInNewContext(script+'\nLightWorldStorm');
for(let i=0;i<6;i++){
 const start=36+i*256;
 assert(!stormBeat(start-1,true).thunder);
 assert.equal(stormBeat(start,true).delay,.24);
 const strike=stormBeat(start+2,true);
 assert(strike.thunder&&strike.strength===1&&strike.bolt===1);
 assert(!stormBeat(start+25,true).thunder);
 assert(!stormBeat(start+1,false).on);
 assert(!stormBeat(start+1,false).thunder);
 assert(stormBeat(start+3,true,true).strength===.12&&stormBeat(start+3,true,true).bolt===0);
}
const seeds=makeSeeds(), n=seeds.length/8;
assert.equal(n,1500);assert.deepEqual(seeds,makeSeeds());
for(let i=0;i<seeds.length;i+=8)
 assert(seeds[i]===seeds[i+4]&&seeds[i+1]===seeds[i+5]&&seeds[i+2]===seeds[i+6]&&seeds[i+3]===0&&seeds[i+7]===1);
const calls=[];
let gl=new Proxy({VERTEX_SHADER:1,FRAGMENT_SHADER:2,LINK_STATUS:3,BLEND:4,DEPTH_TEST:5,DEPTH_WRITEMASK:6,LINES:7,
 createProgram:()=>({}),createBuffer:()=>({}),getAttribLocation:()=>1,getUniformLocation:(_,n)=>n,
 getProgramParameter:()=>true,isEnabled:i=>i===5,getParameter:i=>i===6,
 drawArrays:(...a)=>calls.push(['draw',...a]),bufferData:(_,a)=>calls.push(['buffer',a.length]),
 depthMask:v=>calls.push(['depth',v]),disable:v=>calls.push(['disable',v])},{get:(o,k)=>o[k]??(()=>{})});
const draw=createRain(gl,(_,s)=>s,[[0],[1]],()=>calls.push(['restore']));
const state={basis:{right:[1,0,0],up:[0,1,0],back:[0,0,1]},eye:{x:0,y:1,z:0},fx:1,fy:1,now:1000,far:180,viewWidth:390};
assert.equal(draw({...state,beat:stormBeat(40,false)}),0);
assert.equal(draw({...state,beat:stormBeat(40,true,true),reduced:true}),0);
assert.equal(draw({...state,beat:stormBeat(40,true)}),1050);
assert.equal(draw({...state,viewWidth:1000,beat:stormBeat(50,true)}),1500);
assert.deepEqual(calls.filter(v=>v[0]==='draw'),[['draw',7,0,2100],['draw',7,0,3000]]);
assert.deepEqual(calls.slice(-3),[['depth',true],['disable',4],['restore']]);
assert.match(s,/!walker\.tunnel&&cameraMode!=='map'&&cameraMode!=='fly'/);
assert.match(s,/thunderFrame=openingStormBeat\.cycle;stormCue\('thunder',openingStormBeat\.delay\)/);
assert.match(s,/open.*storm\.js/);
assert.match(s,/vec2 low=.*\n.*vec2 high=/);
assert(!s.includes('@keyframes link-rain'));
console.log('Storm timing, no indoor or reduced-motion rain draws, GPU drop budget, GL state, and original audio wiring pass.');
