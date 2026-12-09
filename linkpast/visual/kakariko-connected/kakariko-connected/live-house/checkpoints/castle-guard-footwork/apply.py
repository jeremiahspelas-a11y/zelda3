from pathlib import Path
import sys,shutil,math,random,wave,struct
base=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
src=Path(__file__).parent
def edit(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:150])
    return s.replace(a,b)
def patch(name,fn):
    p=base/name
    p.write_text(fn(p.read_text()))
def soldier(s):
    s=edit(s,"m.duelAware?(m.duelAdvance?'rush':'stance')", "m.feet?.mode==='strafe'?'strafe':m.feet?.mode==='retreat'?'retreat':m.feet?.mode==='approach'?'patrol':m.footwork?.phase==='warn'?'alert':m.footwork?(m.duelAdvance?'rush':'stance'):m.duelAware?'stance'")
    s=edit(s,"   if(m.duel)continue;","   if(m.duel){globalThis.CastleGuardTactics?.lock(m);continue;}")
    a=s.index("   if(cb.staged&&m.duelAware&&same){")
    b=s.index("   m.duelAdvance=false;\n   if(m.phase",a)
    s=s[:a]+"""   const tactics=globalThis.CastleGuardTactics;
   if(cb.staged&&tactics&&tactics.step(m,p,'sword',(dx,dz)=>slide(m,m.x+dx,m.z+dz,p),cb.guardCue??cb.cue,
      (a,b)=>castleSoldierLine(a,b,floor))){m.dir=facing(m,p);if(m.feet)m.anim+=m.duelAdvance?2:1;continue;}
   if(!cb.staged)tactics?.clear(m);
"""+s[b:]
    return s
def duel(s):
    s=edit(s,"m.duelAware&&elapsed>=(m.duelCooldown??0)", "m.duelAware&&m.tacticsReady!==false&&elapsed>=(m.duelCooldown??0)")
    return edit(s,"!m.duelAware||m.duel||m.parry||m.stun", "!m.duelAware||m.tacticsParry===false||m.duel||m.parry||m.stun")
def html(s):
    s=edit(s,'<script src="./opening-storm.js"></script>','<script src="./opening-storm.js"></script><script src="./guard-tactics.js?v=1"></script>')
    s=duel(s)
    a=s.index('const castleSoldierSystem=')
    b=s.index('const {castleSoldierSpawns,makeCastleSoldiers,castleSoldierMotion}=castleSoldierSystem;',a)
    s=s[:a]+soldier(s[a:b])+s[b:]
    s=edit(s,"m.duelAware?(m.duelAdvance?'rush':'stance')", "m.feet?.mode==='strafe'?'strafe':m.feet?.mode==='retreat'?'retreat':m.feet?.mode==='approach'?'patrol':m.footwork?.phase==='warn'?'alert':m.footwork?(m.duelAdvance?'rush':'stance'):m.duelAware?'stance'")
    a=s.index("  if(m.duel||m.duelParry>0)return;")
    b=s.index("  m.duelAdvance=false;\n  if(m.phase",a)
    s=s[:a]+"""  if(m.duel||m.duelParry>0){globalThis.CastleGuardTactics?.lock(m);return;}
  const tactics=globalThis.CastleGuardTactics;
  if(staged&&tactics&&tactics.step(m,p,'knife',(dx,dz)=>!slide(m,dx,dz,p),guardCue,(a,b)=>knifeLine(a,b,free)))return;
  if(!staged)tactics?.clear(m);
"""+s[b:]
    s=edit(s," function gait(m,p){", " function gait(m,p,staged,guardCue){")
    s=edit(s," function tick(now,p,damage,cue,staged=false){", " function tick(now,p,damage,cue,staged=false,guardCue=cue){")
    s=edit(s,"gait(m,to);","gait(m,to,staged,guardCue);")
    s=edit(s,"if(knifeActor)knifeState.tick(now,walker,null,dungeonCue,true);","if(knifeActor)knifeState.tick(now,walker,null,dungeonCue,true,dungeonGuardCue);")
    s=edit(s,"{cue:dungeonCue,active:true,staged:true}", "{cue:dungeonCue,guardCue:dungeonGuardCue,active:true,staged:true}")
    s=edit(s,"if(what==='swing')dungeonCue('sword.swish');","if(what==='swing')dungeonGuardCue('sword.swish',m);")
    s=edit(s,"  const tag=step?[1,.40,.16]:[1,.78,.24];","  const charge=!step&&m.footwork?.phase==='warn';\n  const tag=step?[1,.40,.16]:charge?[.99,.63,.19]:[1,.78,.24];")
    s=edit(s,"m===knifeTargeting.target||m.duel?.stage==='tell'", "m===knifeTargeting.target||m.duel?.stage==='tell'||m.footwork?.phase==='warn'",2)
    s=edit(s,"knife-guard-actor.js?motion=readable-duel1","knife-guard-actor.js?motion=castle-footwork1")
    s=edit(s,"actor.mjs?pack=sword-techniques1","actor.mjs?pack=castle-footwork1")
    key=" function dungeonCue(event,delay=0){"
    s=edit(s,key,""" function dungeonGuardCue(name,m){
  if(!m)return dungeonCue(name);
  const dx=m.x-walker.x,dz=m.z-walker.z,dist=Math.hypot(dx,dz),v=basis(yaw,0).right;
  const pan=Math.max(-.83,Math.min(.83,(dx*v[0]+dz*v[2])/3.9));
  const close=Math.max(.13,1-dist/9);
  const level=close*(name==='enemy.guard.step'?.54:name==='enemy.guard.run-step'?.66:1);
  document.dispatchEvent(new CustomEvent('link-action-cue',{detail:{name,spatial:{pan,level}}}));
 }
"""+key)
    s=edit(s,"const CASTLE_SOLDIER_FX=", """const GUARD_FOOTSTEP_FX={'enemy.guard.step':{file:'guard-stone-step.wav'},'enemy.guard.run-step':{file:'guard-stone-run-step.wav'}};
const CASTLE_SOLDIER_FX=""")
    s=edit(s,"...KNIFE_ENCOUNTER_FX,...CASTLE_SOLDIER_FX", "...KNIFE_ENCOUNTER_FX,...GUARD_FOOTSTEP_FX,...CASTLE_SOLDIER_FX")
    a=s.index("function makeRomEffects(")
    b=s.index("\n(()=>{",a)
    sub=s[a:b]
    sub=edit(sub,"  play(name,delay=0){","  play(name,delay=0,spatial=null){")
    sub=edit(sub,"    const src=ctx.createBufferSource();src.buffer=b;src.connect(gain);src.onended=()=>src.disconnect();",
"""    const src=ctx.createBufferSource();src.buffer=b;
    let local=null,pan=null;
    if(spatial){
     local=ctx.createGain();local.gain.value=spatial.level??1;src.connect(local);
     if(ctx.createStereoPanner){pan=ctx.createStereoPanner();pan.pan.value=spatial.pan??0;local.connect(pan);pan.connect(gain);}
     else local.connect(gain);
    }else src.connect(gain);
    src.onended=()=>{src.disconnect();local?.disconnect();pan?.disconnect();};""")
    s=s[:a]+sub+s[b:]
    return edit(s,"effects?.play(e.detail?.name??e.detail,e.detail?.delay??0)", "effects?.play(e.detail?.name??e.detail,e.detail?.delay??0,e.detail?.spatial??null)")
def actor(s,sword):
    s=edit(s,"const KNIFE_POSES={","const KNIFE_POSES={\n strafe:['Combat_Stance',1], retreat:['Combat_Stance',1],")
    s=edit(s,"const KNIFE_BLEND={","const KNIFE_BLEND={strafe:.13,retreat:.12,")
    k="  return {mode,clips,lean,fall"+(",technique" if sword else "")+"};"
    s=edit(s,k,"""  const footMode=mode==='strafe'||mode==='retreat';
  const prior=s.feet??null,blend=Math.min(1,dt/(footMode?.065:.092));
  const w=(prior?.weight??0)+((footMode&&spot.feet?1:0)-(prior?.weight??0))*blend;
  s.feet=mode==='duel'||mode==='defeat'?null:footMode&&spot.feet?{...spot.feet,weight:w}:prior&&w>.015?{...prior,weight:w}:null;
"""+k.replace("lean,fall","lean,fall,feet:s.feet"))
    s=edit(s,"import * as T from 'three';","import * as T from 'three';\nimport {makeGuardGait} from '../guard-gait.mjs';")
    s=edit(s," const right=bone('RightHand'),left=bone('LeftHand');", """ const right=bone('RightHand'),left=bone('LeftHand');
 const gait=makeGuardGait(T,root,hip,bone);
 let gaitScale=1;""")
    sig="function pose(t,watching,studioClip"+(",technique" if sword else "")+"){"
    s=edit(s,sig,sig.replace("){",(",feet" if sword else ",_technique,feet")+"){")+"\n  gait.reset();")
    s=edit(s,"if(!Array.isArray(studioClip))mix.setTime(t);root.updateMatrixWorld(true);",
            "if(!Array.isArray(studioClip))mix.setTime(t);root.updateMatrixWorld(true);\n  gait.apply(feet,gaitScale);")
    if sword:
        s=edit(s,"solverScale=1.92/(bounds.max.y-bounds.min.y);","gaitScale=solverScale=1.92/(bounds.max.y-bounds.min.y);")
        s=edit(s,"rig.pose(tick/20,false,motionPlan.clips,motionPlan.technique);","rig.pose(tick/20,false,motionPlan.clips,motionPlan.technique,motionPlan.feet);")
    else:
        # Always use the rendered model's actual scale, not the authored root's units.
        a=s.index(" const bounds=new T.Box3()")
        b=s.index("\n}",a)
        chunk=s[a:b]
        pos=chunk.index("\n return {")
        chunk=chunk[:pos]+"\n gaitScale=1.92/(bounds.max.y-bounds.min.y);"+chunk[pos:]
        chunk=chunk.replace("scale:1.92/(bounds.max.y-bounds.min.y)","scale:gaitScale")
        s=s[:a]+chunk+s[b:]
        s=edit(s,"rig.pose(tick/20,false,motionPlan.clips);","rig.pose(tick/20,false,motionPlan.clips,null,motionPlan.feet);")
    return s
patch('index.html',html)
patch('duel-rules.mjs',duel)
patch('castle-soldier/engine.mjs',lambda s:"import '../guard-tactics.js';\n"+soldier(s))
patch('castle-soldier/actor.mjs',lambda s:actor(s,True))
patch('castle-knife-guard/knife-guard-actor.js',lambda s:actor(s,False))
for f in ['guard-tactics.js','guard-gait.mjs']:
    shutil.copyfile(src/f,base/f)
for name,length,gain in [('guard-stone-step',.126,.70),('guard-stone-run-step',.147,.92)]:
    rnd=random.Random(5491)
    rate=22050
    prev=0; out=[]
    for i in range(int(rate*length)):
        t=i/rate; white=rnd.uniform(-1,1); prev=.78*prev+.22*white
        rock=.44*prev*math.exp(-t*42)+.16*math.sin(2*math.pi*(135*t-t*t*140))*math.exp(-t*31)
        mail=.055*(math.sin(2*math.pi*1101*t)+.4*math.sin(2*math.pi*1679*t))*math.exp(-max(0,t-.014)*73) if t>.014 else 0
        a=min(1,t*1500)*min(1,max(0,(length-t)*95))
        out.append(round(32767*gain*a*(rock+mail)))
    with wave.open(str(base/'rom-audio'/(name+'.wav')),'wb') as w:
        w.setparams((1,2,rate,0,'NONE','not compressed'));w.writeframes(struct.pack('<'+'h'*len(out),*out))
