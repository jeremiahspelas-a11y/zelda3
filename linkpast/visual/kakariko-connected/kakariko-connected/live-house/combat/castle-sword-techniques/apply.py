"""Apply to the readable-duels checkpoint, not a new runtime."""
import sys
from pathlib import Path
base=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
p=Path(__file__).parent

def change(s,edits,label):
 for old,new in edits:
  if s.count(old)!=1:raise ValueError(f'{label}: {s.count(old)} occurrences of {old[:98]!r}')
  s=s.replace(old,new)
 return s

def patch(path,edits):
 f=base/path
 f.write_text(change(f.read_text(),edits,path))

rpath=base/'duel-rules.mjs'; orig=rpath.read_text()
rules=[
 (""" sword:{wind:530,active:108,rest:570,startReach:1.15,wait:360},""",
 """ sword:{wind:530,active:165,rest:570,startReach:1.17,wait:365,tipRadius:.25},
 thrust:{wind:420,active:122,rest:460,startReach:1.39,wait:340,tipRadius:.17,minSwing:.28},"""),
 ('const clamp=(x,a,b)', '''export const SWORD_TECHNIQUES=Object.freeze({
 sweep:{style:'sword',clip:'Double_Combo_Attack',start:.16,contact:.51,end:.76,finish:1.03},
 thrust:{style:'thrust',clip:'Combat_Stance',start:.35,contact:.52,end:.72,finish:.95},
});
export function selectSwordTechnique(m,p,prev,dt){
 const d=Math.hypot(m.x-p.x,m.z-p.z);
 const dx=p.x-(prev?.x??p.x),dz=p.z-(prev?.z??p.z);
 const lateral=Math.abs(dx*Math.cos(m.yaw)-dz*Math.sin(m.yaw))/Math.max(.008,dt/1000);
 if(d>DUEL_STYLE.sword.startReach)return 'thrust';
 if(lateral>.88&&m.duelLast!=='sweep')return 'sweep';
 return m.duelLast==='sweep'?'thrust':'sweep';
}
export function swordTechniqueTime(kind,stage,n){
 const m=SWORD_TECHNIQUES[kind];
 if(!m)return duelClipTime(stage,n);
 return stage==='tell'?mix(m.start,m.contact,n):stage==='swing'?mix(m.contact,m.end,n):mix(m.end,m.finish,n);
}
const clamp=(x,a,b)'''),
 ("""    const next=mobs.filter(m=>m.duelAware&&elapsed>=(m.duelCooldown??0)&&ops.path(m)&&
     distance(m,p)<=DUEL_STYLE[m.variant?'sword':'knife'].startReach)
     .sort((a,b)=>distance(a,p)-distance(b,p)||a.index-b.index)[0];
    if(next){
     current=next;next.duelStyle=DUEL_STYLE[next.variant?'sword':'knife'];
     next.duel={at:elapsed,stage:'tell',time:.12,hit:false,called:false,startYaw:next.yaw};
     result=null;ops.notice?.('tell',next);
    }""",
 """    const winner=mobs.filter(m=>m.duelAware&&elapsed>=(m.duelCooldown??0))
     .map(m=>{
      const kind=m.variant?selectSwordTechnique(m,p,old,dt):'knife';
      return {m,kind,style:DUEL_STYLE[SWORD_TECHNIQUES[kind]?.style??'knife']};
     }).filter(({m,kind,style})=>distance(m,p)<=style.startReach&&ops.path(m,kind))
     .sort((a,b)=>distance(a.m,p)-distance(b.m,p)||a.m.index-b.m.index)[0];
    if(winner){
     const {m,kind,style}=winner;current=m;m.duelStyle=style;m.duelLast=kind;
     m.duel={at:elapsed,stage:'tell',progress:0,time:swordTechniqueTime(kind,'tell',0),kind,hit:false,called:false};
     result=null;ops.notice?.('tell',m);
    }"""),
 ("   const m=current,a=m.duel,style=m.duelStyle,t=elapsed-a.at;",
  """   const m=current,a=m.duel,style=m.duelStyle,t=elapsed-a.at;
   const track=(stage,n)=>{a.stage=stage;a.progress=clamp(n,0,1);a.time=swordTechniqueTime(a.kind,stage,a.progress);};"""),
 ("    a.stage='tell';a.time=duelClipTime('tell',clamp(t/style.wind,0,1));return;",
  "    track('tell',t/style.wind);return;"),
 ("     if(duelDistanceToBlade", "     if(v<(style.minSwing??0))continue;\n     if(duelDistanceToBlade"),
 ("duelBlade(ops.path(m),v))>.34", "duelBlade(ops.path(m,a.kind),v))>(style.tipRadius??.34)"),
 ("if(t<style.wind+style.active){a.stage='swing';a.time=duelClipTime('swing',t1);return;}",
  "if(t<style.wind+style.active){track('swing',t1);return;}"),
 ("    a.stage='recover';a.time=duelClipTime('recover',clamp((t-style.wind-style.active)/style.rest,0,1));return;",
  "    track('recover',(t-style.wind-style.active)/style.rest);return;"),
]
new=change(orig,rules,'duel-rules.mjs')
rpath.write_text(new)
(base/'guard-technique.mjs').write_text((p/'guard-technique.mjs').read_text())

patch('index.html',[
 (orig.replace('export ',''),new.replace('export ','')),
 ("soldierActor?.blade(m.variant):knifeActor?.attackPath","soldierActor?.blade(m.variant,kind):knifeActor?.attackPath"),
 ("    path:m=>m.variant?", "    path:(m,kind)=>m.variant?"),
 ("actor.mjs?pack=readable-duel1", "actor.mjs?pack=sword-techniques1"),
 ("  const tag=m.duel?.stage==='tell'?[1,.40,.16]:[1,.78,.24];","""  const step=m.duel?.stage==='tell'&&m.duel;
  const tag=step?[1,.40,.16]:[1,.78,.24];
  // Quiet shape cue in addition to the real pose: one narrow point for
  // a thrust, a wider point for a sweep; no text over the weapon hand.
  if(step?.kind==='thrust'){
   q[0]=p(-.058,.084);q[2]=p(.058,.084);q[3]=q[0];q[4]=q[2];q[5]=p(0,.178);
  }else if(step?.kind==='sweep'){
   q[0]=p(-.216,.077);q[2]=p(.216,.077);q[3]=q[0];q[4]=q[2];
  }"""),
])

patch('castle-soldier/actor.mjs',[
 ("import {DUEL_CLIP,DUEL_PATH} from '../duel-rules.mjs';","""import {DUEL_CLIP,DUEL_PATH,SWORD_TECHNIQUES,swordTechniqueTime} from '../duel-rules.mjs';
import {fitSentinelTechnique} from '../guard-technique.mjs';"""),
 ("""  const [key,speed]=KNIFE_POSES[mode];""","""  const move=mode==='duel'&&SWORD_TECHNIQUES[spot.duel.kind];
  const [key,speed]=move?[move.clip,1]:KNIFE_POSES[mode];"""),
 ("  if(mode!==s.mode){", "  if(mode!==s.mode||key!==s.key){"),
 ("else if(clip===DUEL_CLIP&&mode==='duel')", "else if(clip===key&&mode==='duel')"),
 ("""  return {mode,clips,lean,fall};""","""  const technique=move?{...spot.duel,weight:s.mix[key]??0}:null;
  if(technique?.stage==='tell')technique.weight*=knifeEase(technique.progress/.27);
  if(technique?.stage==='recover')technique.weight*=1-Math.max(0,(technique.progress-.64)/.36);
  return {mode,clips,lean,fall,technique};"""),
 (" const right=bone('RightHand'),left=bone('LeftHand');",""" const right=bone('RightHand'),left=bone('LeftHand');
 const upper=bone('RightArm'),rightFore=bone('RightForeArm'),spine=bone('Spine');
 const joints=[spine,upper,rightFore,right], beforeFit=joints.map(()=>new T.Quaternion());
 let solverScale=1,lastFitted=false,swordSide=-1;"""),
 (" function pose(t,watching,studioClip){"," function pose(t,watching,studioClip,technique){\n  if(lastFitted)joints.forEach((j,i)=>j.quaternion.copy(beforeFit[i]));\n  lastFitted=false;"),
 ("  // The grip is inside the loaded model's palm,","""  if(technique?.weight>.001){joints.forEach((j,i)=>beforeFit[i].copy(j.quaternion));lastFitted=true;}
  const axis=lastFitted?fitSentinelTechnique(T,root,hip,upper,rightFore,right,thumb,pinky,spine,technique,solverScale,swordSide):null;
  // The grip is inside the loaded model's palm,"""),
 ("  n.set(-.16,0,1).addScaledVector(v,-v.dot(c.set(-.16,0,1))).normalize();","""  if(axis)v.lerp(axis,technique.weight).normalize();
  // Project a surface axis onto the plane of the blade. Up is stable even
  // with the point horizontal; the original relaxed pose stays unchanged.
  if(axis){c.set(0,1,0);n.copy(c).addScaledVector(v,-v.dot(c)).normalize();}
  else n.set(-.16,0,1).addScaledVector(v,-v.dot(c.set(-.16,0,1))).normalize();"""),
 (" return {root,skin,hip,center,pose,sword,shield,scale:1.92/(bounds.max.y-bounds.min.y),",
  " solverScale=1.92/(bounds.max.y-bounds.min.y);\n swordSide=Math.sign(upper.getWorldPosition(a).x-center.x)||-1;\n return {root,skin,hip,center,pose,sword,shield,scale:solverScale,"),
 (" const motion=makeKnifeMotionDirector(rig.durations);",""" const attackPaths={};
 for(const [kind,move] of Object.entries(SWORD_TECHNIQUES)){
  if(!rig.durations[move.clip])throw Error('Missing sword guard pose: '+move.clip);
  const path=[];
  for(let n=0;n<=DUEL_PATH.steps;n++){
   const progress=n/DUEL_PATH.steps,t=swordTechniqueTime(kind,'swing',progress);
   rig.pose(0,false,[{name:move.clip,time:t,weight:1}],{kind,stage:'swing',progress,weight:1});
   rig.hip.getWorldPosition(hips);
   bladeBase.set(0,edge[0],0).applyMatrix4(rig.sword.matrixWorld).sub(hips).multiplyScalar(rig.scale);
   bladeTip.set(0,edge[1],0).applyMatrix4(rig.sword.matrixWorld).sub(hips).multiplyScalar(rig.scale);
   path.push([bladeBase.x,bladeBase.z,bladeTip.x,bladeTip.z]);
  }
  attackPaths[kind]=path;
 }
 const motion=makeKnifeMotionDirector(rig.durations);"""),
 ("  rig,bodyTriangles,triangles:total/3,attackPath,","  rig,bodyTriangles,triangles:total/3,attackPath,attackPaths,"),
 ("   const key=[tick,poseKey,motionPlan.mode,spot.x,spot.y,spot.z,spot.yaw].join(':');","""   const attackKey=spot.duel?[spot.duel.kind,spot.duel.stage,Math.floor(spot.duel.progress*20)].join(':'):'';
   const key=[tick,poseKey,motionPlan.mode,attackKey,spot.x,spot.y,spot.z,spot.yaw].join(':');"""),
 ("if(sample?.tick!==tick||sample.mode!==motionPlan.mode){", "if(sample?.tick!==tick||sample.mode!==motionPlan.mode||sample.attackKey!==attackKey){"),
 ("     rig.pose(tick/20,false,motionPlan.clips);","     rig.pose(tick/20,false,motionPlan.clips,motionPlan.technique);"),
 ("sample={tick,bottom,buffers,mode:motionPlan.mode};","sample={tick,bottom,buffers,mode:motionPlan.mode,attackKey};"),
 ("  blade(variant){return actors.get(variant)?.attackPath;},","  blade(variant,kind='sweep'){return actors.get(variant)?.attackPaths?.[kind];},"),
])
