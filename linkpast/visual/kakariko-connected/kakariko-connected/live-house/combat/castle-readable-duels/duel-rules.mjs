// Castle presentation layer: keep the native mobility and health data, but
// stage the 3D weapon attack and give each attack a readable recovery.
export const DUEL_CLIP='Attack', DUEL_PATH=Object.freeze({start:1.000,end:1.120,steps:12,recovery:2.06});
export const DUEL_STYLE=Object.freeze({
 knife:{wind:370,active:92,rest:490,startReach:.90,wait:290},
 sword:{wind:530,active:108,rest:570,startReach:1.15,wait:360},
});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const yawDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function duelClipTime(stage,n){
 if(stage==='tell')return mix(.12,DUEL_PATH.start,n);
 if(stage==='swing')return mix(DUEL_PATH.start,DUEL_PATH.end,n);
 return mix(DUEL_PATH.end,DUEL_PATH.recovery,n);
}

// Path snapshots are taken at rig import from the fitted sword/knife socket.
export function duelBlade(path,progress){
 if(!path?.length)return null;
 const f=clamp(progress,0,1)*(path.length-1),lo=Math.floor(f),hi=Math.min(path.length-1,lo+1);
 return path[lo].map((v,k)=>mix(v,path[hi][k],f-lo));
}
export function duelDistanceToBlade(m,p,blade){
 if(!blade)return Infinity;
 const [x,z,u,v]=blade,dx=p.x-m.x,dz=p.z-m.z,c=Math.cos(m.yaw),s=Math.sin(m.yaw);
 const a=dx*c-dz*s-x,b=dx*s+dz*c-z,d=u-x,e=v-z;
 const t=clamp((a*d+b*e)/(d*d+e*e||1),0,1);
 return Math.hypot(a-d*t,b-e*t);
}

export function makeCastleDuels(){
 let current=null,last=null,elapsed=0,previous=null,gap=0;
 let result=null;
 function expire(){
  if(current){current.duel=null;current.duelCooldown=elapsed+current.duelStyle.wait;}
  current=null;gap=elapsed+165;
 }
 return {
  get current(){return current;},
  get result(){return result;},
  pause(){last=null;previous=null;},
  clear(){expire();last=null;previous=null;result=null;gap=0;},
  step(now,p,mobs,ops){
   if(!Number.isFinite(now)||p.drop)return this.pause();
   const dt=last===null?0:clamp(now-last,0,50);
   last=now;const before=elapsed;elapsed+=dt;
   const old=previous??p;previous={x:p.x,y:p.y,z:p.z};
   const visible=m=>m.hp>0&&!m.stun&&!m.parry&&!m.duelParry&&Math.abs(p.y-m.y)<.43&&ops.clear(m,p);
   for(const m of mobs){m.duelAware=visible(m)&&distance(m,p)<2.15;}
   if(current&&(!mobs.includes(current)||!current.hp||current.stun||current.parry)){expire();return;}
   if(!current&&elapsed>=gap){
    const next=mobs.filter(m=>m.duelAware&&elapsed>=(m.duelCooldown??0)&&ops.path(m)&&
     distance(m,p)<=DUEL_STYLE[m.variant?'sword':'knife'].startReach)
     .sort((a,b)=>distance(a,p)-distance(b,p)||a.index-b.index)[0];
    if(next){
     current=next;next.duelStyle=DUEL_STYLE[next.variant?'sword':'knife'];
     next.duel={at:elapsed,stage:'tell',time:.12,hit:false,called:false,startYaw:next.yaw};
     result=null;ops.notice?.('tell',next);
    }
   }
   if(!current)return;
   const m=current,a=m.duel,style=m.duelStyle,t=elapsed-a.at;
   if(t<style.wind){
    if(t<=style.wind*.49&&visible(m)){
     const maxTurn=dt*.018;
     m.yaw+=clamp(yawDelta(m.yaw,face(m,p)),-maxTurn,maxTurn);
    }
    a.stage='tell';a.time=duelClipTime('tell',clamp(t/style.wind,0,1));return;
   }
   if(!a.called){a.called=true;ops.notice?.('swing',m);}
   const t0=clamp((before-a.at-style.wind)/style.active,0,1),t1=clamp((t-style.wind)/style.active,0,1);
   if(!a.hit&&before-a.at<style.wind+style.active&&t1>=t0&&visible(m)){
    const steps=Math.max(1,Math.ceil((t1-t0)*DUEL_PATH.steps));
    for(let i=0;i<=steps;i++){
     const u=i/steps,v=mix(t0,t1,u),q={x:mix(old.x,p.x,u),y:mix(old.y,p.y,u),z:mix(old.z,p.z,u)};
     // A broad capsule around the swept blade is more forgiving than pixel
     // precise contact, but floor changes and intervening walls always win.
     if(duelDistanceToBlade(m,q,duelBlade(ops.path(m),v))>.34||!ops.clear(m,q))continue;
     a.hit=true;const h=ops.hit(m,now);
     result=h==='dodge'?'dodged':h==='shield-blocked'?'blocked':Number.isFinite(h)?'hit':'miss';
     break;
    }
   }
   if(t<style.wind+style.active){a.stage='swing';a.time=duelClipTime('swing',t1);return;}
   if(t<style.wind+style.active+style.rest){
    if(a.stage!=='recover'){
     if(!a.hit)result='miss';
     ops.notice?.(result??'miss',m);
    }
    a.stage='recover';a.time=duelClipTime('recover',clamp((t-style.wind-style.active)/style.rest,0,1));return;
   }
   expire();
  }
 };
}
export function duelGuardParry(m,p,profile){
 if(!m.duelAware||m.duel||m.parry||m.stun||profile.radial||profile.key==='jumpCut')return false;
 const d=distance(m,p);
 return d<=1.7&&(d<.01||Math.cos(yawDelta(m.yaw,face(m,p)))>=.60);
}
export function duelDodgeInput(x,z,bodyYaw){
 if(Math.hypot(x,z)<.32)return null;
 const s=Math.sin(bodyYaw),c=Math.cos(bodyYaw),side=x*c-z*s,fwd=x*s+z*c;
 if(Math.abs(side)>Math.abs(fwd)*.83)return side<0?'dodgeLeft':'dodgeRight';
 return fwd<0?'dodgeBack':null;
}
const EVASION=Object.freeze({
 dodgeLeft:{air:240,distance:1.22,grace:[44,198],lift:.22},
 dodgeRight:{air:240,distance:1.22,grace:[44,198],lift:.22},
 dodgeBack:{air:560,distance:1.38,grace:[58,311],lift:.35},
});
export function makeDodge(kind,now,yaw,finishMs){
 const spec=EVASION[kind];if(!spec)return null;
 const angle=yaw+({dodgeLeft:-Math.PI/2,dodgeRight:Math.PI/2,dodgeBack:Math.PI}[kind]);
 return {kind,at:now,until:now+finishMs,air:spec.air,distance:spec.distance,lift:spec.lift,grace:spec.grace,angle,travel:0};
}
export function dodgeMotion(d,now){
 const a=clamp((now-d.at)/d.air,0,1),u=a*(2-a),distance=d.distance*Math.max(0,u-d.travel);
 d.travel=u;
 return {dx:Math.sin(d.angle)*distance,dz:Math.cos(d.angle)*distance};
}
export function dodgeLift(d,now){
 if(!d)return 0;
 const u=clamp((now-d.at)/d.air,0,1);
 return 4*u*(1-u)*d.lift;
}
export function dodgeProtected(d,now){
 const t=d?now-d.at:-1;
 return !!d&&t>=d.grace[0]&&t<=d.grace[1];
}

// Dodge can move more than a normal stride in a slow frame. March the same
// collision query in short pieces so a narrow arch/prop can stop it.
export function duelWalk(walk,start,dx,dz){
 let cur=start;
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
 for(let i=0;i<n;i++){
  cur=walk(cur,dx/n,dz/n);
  if(cur.reason||cur.drop||cur.castleCross||cur.palaceShaft||cur.smithyPortal)break;
 }
 return cur;
}
