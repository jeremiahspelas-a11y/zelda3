import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir=process.argv[2],html=fs.readFileSync(dir+'/index.html','utf8');
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j)};
const g=vm.runInNewContext(cut('const WIDE_LIGHT=','const conn=(()=>{')+`
 const w=makeWideLight(WIDE_LIGHT,bytes),pair=castleFrontConnector(w.castleLower,w.height);
 const hall={id:97,ox:-16,oz:-16};
 ({w,pair,castleThresholdMesh,thresholdView,castleThresholdEye,castleThresholdStep,
   room:(x,z)=>castleJoinedFloor(hall,x,z,()=>false,.145)})
`,{bytes:new Uint8Array(fs.readFileSync(dir+'/world/light-field.bin'))});
const {w,pair,castleThresholdMesh,thresholdView,castleThresholdEye,castleThresholdStep}=g,a=pair.outside,b=pair.inside;
assert(a.x===96&&a.z<-15.85&&w.castleFrontEntrance(a.x,a.z));
assert(b.x===0&&b.z===16&&g.room(0,15.837));
assert(w.canStand(a.x,a.z+.16,.145));
for(const v of [.013,.026,.047,.095]){
 for(const inward of [true,false]){
  const u=inward?a:b,d=inward?-1:1;
  let p={x:u.x+.23,y:u.y,z:u.z-d*.31};let next;
  for(let i=0;i<35;i++){
   next=castleThresholdStep(pair,!inward,p,0,d*v);
   if(next&&!next.local)break;
   p=next??{...p,z:p.z+d*v};
  }
  assert(next&&!next.blocked&&!next.local);
  const dest=inward?b:a;assert(Math.abs(next.x-dest.x-.23)<1.e-8&&Math.abs(next.z-dest.z)<=v+1.e-8);
 }
}
assert(castleThresholdStep(pair,false,{...a,x:a.x+.43,z:a.z+.19},0,-.045).blocked);
assert(castleThresholdStep(pair,true,{...b,x:b.x-.43,z:b.z-.19},0,.045).blocked);
const fr={perspective:true,origin:[a.x+.2,a.y+1.07,a.z+2]};
const inside=thresholdView(fr,a,b);assert.deepEqual(inside.origin.map((x,i)=>Math.round((x-[b.x,b.y,b.z][i])*100)),[20,107,200]);
assert(thresholdView(inside,b,a).origin.every((v,i)=>Math.abs(v-fr.origin[i])<1e-9));
const A=castleThresholdMesh(a),B=castleThresholdMesh(b);
assert(A.length===720&&A.every((v,i)=>Math.abs(v-B[i]-([a.x-b.x,a.y-b.y,a.z-b.z][i%10]??0))<.00002));
assert(castleThresholdEye(pair,false,a,{...a,z:a.z+.026}).z>=a.z+.074);
assert.match(html,/gl\.stencilFunc\(gl\.EQUAL,1,255\)/);
assert.match(html,/\(world\.z-portalClip\.y\)\*portalClip\.x<-.009\)discard/);
assert.match(html,/resetDungeonObjects\(\);if\(room\)leavePropArea/);
console.log('Verified paired ROM planes, walk through in both directions at four step lengths, jamb blockers, projection origin and same-size stencil.');
