let swordPointer=null,swordKey=false,swordFocusPointer=null,swordFocusKey=false,swordPressAt=null;
let swordChargeAt=null,swordChargeFrom=0,swordQueued=null,swordLast='',swordLastAt=-Infinity,swordJump=null;
const swordFocused=()=>allowed()&&(swordFocusPointer!==null||swordFocusKey);
const swordHeadingHeld=()=>swordFocused()||touchActor?.swordBusy||!!swordJump;
function swordStickIntent(){
 const k=(...names)=>names.some(n=>cameraKeys.has(n))?1:0;
 const m=cameraMotion(joy.x+k('d','arrowright')-k('a','arrowleft'),
  joy.z+k('s','arrowdown')-k('w','arrowup'),yaw,1,1);
 return swordIntent(m.dx,m.dz,linkYaw,swordFocused());
}
function swordTap(now=performance.now()){
 if(!allowed()||!touchActor||walker.drop||rollingUntil>now||guardPointer!==null||propPending)return false;
 if(propHeld){interactProp();return false;}
 if(!touchActor.swordDrawn){
  if(touchActor.action('draw')){dirty=true;msg('Drawing sword');}
  return false;
 }
 const next=swordChain(swordStickIntent(),swordLast,now-swordLastAt);
 if(touchActor.action(next)){swordLast=next;swordLastAt=now;msg(swordHitSpec(next).label);dirty=true;}
 else if(touchActor.swordBusy&&!swordJump)swordQueued={key:next,until:now+480};
 return true;
}
function swordDown(){
 if(swordPressAt!==null)return;
 const now=performance.now();
 if(swordTap(now)){swordPressAt=now;swordChargeAt=null;swordChargeFrom=0;}
}
function swordRelease(commit){
 const now=performance.now();
 if(swordChargeAt!==null){
  const ready=commit&&allowed()&&!walker.drop&&!propHeld&&!propPending&&now-swordChargeAt>=SWORD_CHARGE_MS;
  const started=touchActor?.finishCharge(ready);
  if(ready&&started){swordLast='spinCut';swordLastAt=now;msg('Charged spin');}
  dirty=true;
 }
 swordPressAt=null;swordChargeAt=null;swordChargeFrom=0;
}
function cancelSwordInput(){
 swordRelease(false);swordPointer=null;swordKey=false;swordFocusPointer=null;swordFocusKey=false;
 swordQueued=null;swordJump=null;swordLast='';swordLastAt=-Infinity;
}
function swordUpdate(now){
 if(!allowed()||walker.drop||guardPointer!==null||touchActor?.guardReady||propHeld||propPending){
  if(swordPressAt!==null)swordRelease(false);swordQueued=null;swordJump=null;return;
 }
 if(swordQueued){
  const q=swordQueued;
  if(q.until<now)swordQueued=null;
  else if((!touchActor?.swordBusy||touchActor.swordCanLink)&&touchActor?.action(q.key)){
   swordQueued=null;swordLast=q.key;swordLastAt=now;dirty=true;msg(swordHitSpec(q.key).label);
  }
 }
 if(swordPressAt!==null&&swordChargeAt===null&&now-swordPressAt>250&&!touchActor?.swordBusy&&touchActor?.chargeSword()){
  swordChargeAt=now;swordChargeFrom=now;dirty=true;msg('Charging spin · keep holding B');
 }
 if(swordChargeAt!==null&&swordChargeFrom&&now-swordChargeAt>=SWORD_CHARGE_MS){
  swordChargeFrom=0;dirty=true;msg('Spin ready · release B');
 }
}
function swordJumpAttack(){
 if(!swordFocused()||!touchActor?.swordDrawn||walker.drop||rollingUntil||propHeld||propPending||swordPressAt!==null)return false;
 if(!touchActor.action('jumpCut'))return false;
 swordJump={at:performance.now(),yaw:linkYaw};
 swordLast='jumpCut';swordLastAt=swordJump.at;dirty=true;msg('Jump slash');return true;
}
function swordLunge(now,dt){
 if(!swordJump)return null;
 const t=(now-swordJump.at)/440;
 if(walker.drop||t<0||t>=1){swordJump=null;return null;}
 const pace=(1-t)*2.2;
 return {dx:Math.sin(swordJump.yaw)*pace*dt,dz:Math.cos(swordJump.yaw)*pace*dt};
}
function swordLift(now){
 if(!swordJump)return 0;
 const t=Math.max(0,Math.min(1,(now-swordJump.at)/440));
 return .29*Math.sin(Math.PI*t);
}
