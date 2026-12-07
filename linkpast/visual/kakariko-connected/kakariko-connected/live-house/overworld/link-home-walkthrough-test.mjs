import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2]+'/index.html','utf8');
const extract=(a,b)=>{const i=html.indexOf(a),end=html.indexOf(b,i);assert(i>=0&&end>i);return html.slice(i,end);};
const buttons=new Map(), el=id=>buttons.get(id)??buttons.set(id,{style:{},setAttribute(k,v){this[k]=v;},append(child){buttons.set(child.id,child);}}).get(id);
const room={x:108,door:48,front:48.08,model:{id:'link-home'}};
const state={gl:true,cameraMode:'third',walker:{x:108,z:48.73,y:1.1},eye:{x:114,z:54,y:4},pitch:.4,yaw:.35,
  dirty:false,interior:false,walkMode:false,cutMode:false,show:false,
  document:{createElement:()=>({setAttribute(k,v){this[k]=v;}})},$:el,
  clearCameraInput(){},visualHeight:p=>p.y,activeFollow:()=>({pitch:.2}),
  updateGroundCamera(){state.eye={x:state.walker.x,y:state.walker.y+.966,z:state.walker.z};},
  shellInside:()=>state.walker.z<48&&state.walker.z>43?room:null,shell:room,findLinkHome:()=>room};
const code=extract('function setCameraMode(', "\n$('cameraMode').onclick")+extract(' let roofCutaway=false,roofPitch=null;', ' const linkHomeDoor=')+
 '\nfunction refresh(){refreshLinkRoof();}\nrefresh();';
vm.runInNewContext(code,state);
const camera=el('link-home-walkthrough'), roof=el('link-roof-view');
const original=state.walker;
assert(!camera.hidden&&roof.hidden);
camera.onclick();
assert(state.walker===original&&state.yaw===.35&&state.cameraMode==='fps');
assert.equal(state.eye.x,original.x);assert.equal(state.eye.z,original.z);
assert.equal(camera.textContent,'Third person');
state.walker={x:108,z:47.65,y:1.1}; const inside=state.walker;
state.refresh();
assert(roof.hidden&&!camera.hidden);
camera.onclick();
assert(state.walker===inside&&state.yaw===.35&&state.cameraMode==='third');
assert(!roof.hidden&&roof.textContent==='Cutaway');
roof.onclick();assert.equal(roof.textContent,'Show roof');
camera.onclick();assert(roof.hidden&&state.cameraMode==='fps');
assert(html.includes("cameraMode,roofCutaway&&cameraMode==='third'"));
state.walker={x:114,z:56,y:1};state.refresh();
assert(camera.hidden&&roof.hidden);
assert(html.includes("query.get('view')==='first-person'"));
console.log({positionPreserved:true,headingPreserved:true,automaticFirstPersonRoof:true,optionalThirdPersonCutaway:true,cottageDeepLink:true});
