import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(process.argv[2],'utf8');
function cut(a,b){const i=html.indexOf(a);assert(i>=0,a);const j=html.indexOf(b,i+a.length);assert(j>i,b);return html.slice(i,j);}
const k=vm.runInNewContext(cut('function palaceLiftBrake(', 'const shaftEase=')+'\npalaceLiftBrake()');
k.arm(1000);assert(k.blocked);
for(let i=1000;i<2500;i+=10)k.step(i,true);
assert(k.blocked,'held direction cannot start a drop, even long after the lift');
k.step(2500,false);assert(!k.blocked,'a released stick can begin a separate step');
k.arm(3000);k.step(3020,false);assert(k.blocked,'keep lift recovery even if the user is stationary');
k.step(3260,true);assert(!k.blocked);
const scope=cut(' const shaftSkySectors=new Set(', ' let tableau=null,');
const log=[];
const gl=new Proxy({getContextAttributes:()=>({stencil:true}),getUniformLocation:(_,key)=>key,
 getUniform:(_,key)=>key==='shadowEnabled'?.67:0,createBuffer:()=>({}),
 uniform1f:(name,v)=>log.push([name,v]),
 STENCIL_TEST:1
},{get:(obj,k)=>obj[k]??(()=>{})});
const mesh=put=>put([[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[0,1,0],[1,1,1],11);
const ready={room:{id:85},socket:{local:p=>p,outdoor:p=>p,top:()=>4.55,center:{x:0,z:0},shell:mesh,cap:mesh,aperture:mesh,mouthBox:[[-1,4,-1],[1,5,1]]}};
const raw={wideLight:{},scene:null,cameraMode:'third',isPalaceShaftOpen:()=>true,indoors:()=>raw.scene?.id===85,
 PALACE_HOLE:{x:0,z:0,screen:28},gl,cellarSocket:()=>ready,view:{origin:[0,1,0],perspective:true},
 cullingFrame:v=>({view:v}),drawWideLight:(_gl,_p,_a,_r,_frame,_base,sectors)=>log.push(['wide',...(sectors??[])]),
 palaceShaftFrame:null,linkHomeDrawBuffer:()=>log.push(['mesh']),drawChunk:()=>log.push(['room']),
 drawCastleCellarCeiling:()=>log.push(['ceiling']),weatherPreset:2,worldBoxVisible:()=>true,log};
const paint=()=>vm.runInNewContext(scope+'\ndrawPalaceShaftAssembly(gl,{},[],()=>{},view,100,80,eye=>log.push([\'sky\',eye.y]));',{...raw});
paint();assert(log.some(x=>x[0]==='room')&&log.some(x=>x[0]==='ceiling'));
assert.deepEqual(log.filter(x=>x[0]==='shadowEnabled').at(-1),['shadowEnabled',.67]);
raw.scene={id:85};paint();
assert(log.some(x=>x[0]==='sky'));
assert.deepEqual(log.find(x=>x[0]==='wide'),['wide',28,27]);
assert.deepEqual(log.filter(x=>x[0]==='shadowEnabled').at(-1),['shadowEnabled',.67]);
// Ground state changes first; carry is a separate rendered instance, and
// the ROM static-mesh owner skips gone props in the very same game frame.
const erase=cut(' function eraseProp(o,queuedOwners=null){',' function propCue(');
const lift=cut("  if(event==='prop.lift'&&propPending?.mode==='lift'){","  if(event==='prop.throw'&&propPending?.mode==='throw'");
assert(erase.indexOf('wideLight.clearProp(o.rec)')<erase.indexOf('shaftLiftBrake.arm'));
assert(erase.includes('invalidatePropOwner(o.screen)'));
assert(lift.indexOf('eraseProp(o)')<lift.indexOf('propHeld=o'));
assert.match(html,/if\(kind==='bush'&&propStudy\|\|wideLight\.propRemoved\(rec\)\)continue/);
assert.match(html,/if\(shaftLiftBrake\.blocked\)return \{\.\.\.p,reason:''\}/);
assert.equal((html.match(/sm&&shadowsOn\?1:0/g)||[]).length,1,'only the main renderer can reference its shadow map object');
console.log('Verified gameplay render after lift, single carry authority, same uniform restore, and separate movement before falling.');
