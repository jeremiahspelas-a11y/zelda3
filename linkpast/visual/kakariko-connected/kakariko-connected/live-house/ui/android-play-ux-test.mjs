import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';

const [htmlPath,cssPath]=process.argv.slice(2);
const html=readFileSync(htmlPath,'utf8'), css=readFileSync(cssPath,'utf8');
const js=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function bindPlayTap'));
new Script(js);
assert.match(html,/href="\.\/play-hud.css"/);
assert.match(js,/const compactPlay=handset&&.*get\('ui'\)!=='classic'/);
assert.match(js,/if\(directHouse\|\|compactPlay\)mini.hidden=true/);
assert.match(js,/const current=select\(\);\s*if\(current\)\{\s*current.call\(\);\s*return;/);
assert.match(js,/if\(conn.lookOnly\(\)\|\|cameraMode==='map'\|\|conn.referenceOpen\(\)\)/);
assert.match(js,/dungeonObjectAction\(\);if\(treasure\)return treasure;/);
assert.match(js,/mode:\s*'throw'/);
assert.match(js,/hp\/8\+' of '\+max\/8\+' hearts'/);
assert.match(js,/castleVitals.retry\(performance.now\(\)\)/);
assert.match(js,/function openFullAtlas\(world='light',outside=false\)\{if\(!outside&&openRoomMap\(\)\)return true/);
assert.match(css,/@media \(orientation:landscape\) and \(max-height:460px\)/);
for(const area of ['top','right','bottom','left'])assert.match(css,new RegExp('env\\(safe-area-inset-'+area+'\\)'));

const one=(from,to)=>js.slice(js.indexOf(from),js.indexOf(to,js.indexOf(from)));
const listen=new Map(), click=[],capture=[];
const button={
  onclick:e=>click.push(e.type),
  addEventListener:(name,fn)=>listen.set(name,fn),
  setPointerCapture:id=>capture.push(id),
  getBoundingClientRect:()=>({left:10,top:15,right:70,bottom:65})
};
runInNewContext(one(' function bindPlayTap(', ' function setLabel(')+'\nbindPlayTap(which);',{which:button});
function event(type,id,x=35,y=32,button=0) {
  return {type,button,pointerId:id,clientX:x,clientY:y,preventDefault(){}};
}
const emit=(type,id,x,y,btn)=>listen.get(type)(event(type,id,x,y,btn));
emit('pointerdown',22);emit('pointerup',1);assert.deepEqual(click,[]);
emit('pointerup',22);button.onclick({type:'synthetic pointer click',detail:1});
assert.deepEqual(click,['pointerup']);
emit('pointerdown',23);emit('pointerup',23,102,28);
emit('pointerdown',24);emit('pointercancel',24);emit('pointerup',24);
emit('pointerdown',25);emit('lostpointercapture',25);emit('pointerup',25);
assert.deepEqual(click,['pointerup']);
button.onclick({type:'keyboard',detail:0});
assert.deepEqual(click,['pointerup','keyboard']);
assert.deepEqual(capture,[22,23,24,25]);

const aCaption={textContent:''},playHint={hidden:true,textContent:''};
const ctx={
  aCaption,playHint,handset:true,compactPlay:true,hybridPlay:false,
  performance:{now:()=>1},guardKey:false,guardPointer:null,shieldFeedback:null,
  shieldStatus:el(),rCaption:el(),cameraMode:'third',keyboardGuardUntil:0,
  trainingVisible:()=>false,trainingHud:{},pad:{hidden:false,classList:{toggle(){}}},
  looking:false,linkMoving:false,joy:{x:0,z:0},focus:{label:'Lift bush'},
  touchActor:{canStow:false,swordDrawn:false},swordFocused:()=>false,dungeonCarrying:()=>false,
  swordChargeAt:null,knifeTargeting:{target:null},scene:{id:85},
  bCaption:{},zCaption:{},cCaption:{},storyGearReady:()=>false,
  homeOpening:{active:false},tableau:false,walker:{},dungeonLock:()=>false,
  castleVitals:{defeated:false},referenceOpen:()=>false,
  aBtn:el(),bBtn:el(),rBtn:el(),zBtn:el(),cBtn:el(),setLabel:(e,v)=>{e.textContent=v;}
};
function el(){const attrs=new Map();return {dataset:{},setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k)};}
const step=runInNewContext(one(' function controllerAction(', ' function bindPlayTap(')+'\nsyncPad;',ctx);
step();assert.equal(aCaption.textContent,'Lift');assert.equal(playHint.textContent,'Lift bush');assert.equal(playHint.hidden,false);
assert.equal(ctx.bBtn.hidden,true);assert.equal(ctx.rBtn.hidden,true);
ctx.focus={label:'Open chest'};step();assert.equal(aCaption.textContent,'Open');assert.equal(playHint.textContent,'Open chest');
ctx.referenceOpen=()=>true;step();assert.equal(playHint.hidden,true);
ctx.referenceOpen=()=>false;ctx.cameraMode='fps';ctx.looking=true;step();assert.equal(ctx.cCaption.textContent,'Back');
assert.equal(ctx.aBtn.hidden,true);
ctx.cameraMode='fly';step();assert.equal(ctx.pad.hidden,true);
console.log('Passed: full inline script parses, compact/legacy gate, context and gear, Z input, map, hearts, layout and pause guard.');
