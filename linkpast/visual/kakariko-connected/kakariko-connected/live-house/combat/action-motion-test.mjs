import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(process.argv[2],'utf8');
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const script=cut('const SWORD_CATALOG=',' let rollingUntil=0,rollStart=0,');
let now=100,hold=false;
const actions=[],touchActor={
 get drawingSword(){return hold;},get swordDrawn(){return !hold;},swordBusy:false,swordCanLink:false,
 action(id){if(this.swordBusy&&!this.swordCanLink)return 0;this.swordBusy=true;this.swordCanLink=false;actions.push(id);return 1;},
};
const context={touchActor, performance:{now:()=>now},allowed:()=>true, walker:{y:0},joy:{x:0,z:0},cameraKeys:new Set(),
 cameraMotion:()=>({dx:0,dz:0}),yaw:0,linkYaw:0,rollingUntil:0,guardPointer:null,
 propPending:null,propHeld:null,msg(){},dirty:false};
const {swordTap,swordUpdate,cancelSwordInput,flightPosition,propBreakMotion}=
 vm.runInNewContext(script+'\n({swordTap,swordUpdate,cancelSwordInput,flightPosition,propBreakMotion})',context);
assert(swordTap(now));now+=48;assert(swordTap(now));now+=45;assert(swordTap(now));
assert.deepEqual(actions,['slashRight']);
now+=93;swordUpdate(now);assert.equal(actions.length,1);
touchActor.swordCanLink=true;swordUpdate(now);
now+=130;touchActor.swordCanLink=true;swordUpdate(now);
assert.deepEqual(actions,['slashRight','slashLeft','leftFinish']);
cancelSwordInput();hold=true;now+=80;
swordTap(now);assert.equal(actions.length,3);
hold=false;touchActor.swordBusy=false;now+=100;swordUpdate(now);
assert.equal(actions.at(-1),'slashRight');
swordTap(now);touchActor.swordBusy=false;now+=521;swordUpdate(now);
assert.equal(actions.length,4,'expired attack must not trigger on standing still');
const a={x:.5,y:1.1,z:.3},b={x:.8,y:-.5,z:1.5};
assert.equal(flightPosition(a,b,0,.3).y,a.y);
assert(Math.abs(flightPosition(a,b,1,.3).y-b.y)<1e-7);
assert(flightPosition(a,b,.5,.3).y>(a.y+b.y)/2);
assert.equal(propBreakMotion({...b,kind:'bush'},0,1,4).size,0);
for(const m of source.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
console.log('Emitted touch queue, 3 distinct attacks, expiry, draw buffer, ballistic endpoints, leaf effects and syntax passed.');
