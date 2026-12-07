"""Idempotent postcompile bush/strength lesson patch for Kakariko."""
from pathlib import Path

HERE = Path(__file__).parent

def replace_one(s, old, new):
    if s.count(old) != 1:
        raise ValueError((old[:90], s.count(old)))
    return s.replace(old, new, 1)

def apply(s):
    if 'function nearbyProp(mode)' in s:
        return s
    changes = [
        (' let rollingUntil=0,rollStart=0,', (HERE/'prop_interaction.js').read_text()+'\n let rollingUntil=0,rollStart=0,'),
        (" const cellarBushRemoved=(x,z)=>", """ const removedNativePropCells=new Set();
 const nativeLiftCodes={bush:0x50,dryBush:0x51,small:0x52,darkSmall:0x53,large:0x55,darkLarge:0x56};
 function propCellProof(rec){
  const [kind,u,v,w,k]=rec;
  if(nativeLiftCodes[kind]!==k||![16,32].includes(w)||u%8||v%8)return null;
  const left=u/8,top=v/8,owner=Math.floor(top/64)*8+Math.floor(left/64);
  if(old.has(owner)||!propCatalog?.screens[owner]?.includes(rec))return null;
  const keys=[];
  for(let j=top;j<top+w/8;j++)for(let i=left;i<left+w/8;i++){
   const key=j*N+i;
   if((j>>6)*8+(i>>6)!==owner||cell(i,j)!==k||(cellarBush?.cells??[]).includes(key)||eastPocket?.owns(i,j)||vestCell(i,j)||ramparts?.isPaving?.(i,j)||ramparts?.isSupport(i,j)||roses?.has(i,j))return null;
   keys.push(key);
  }
  return keys;
 }
 const canClearProp=rec=>{const keys=propCellProof(rec);return !!keys&&!keys.some(k=>removedNativePropCells.has(k));};
 const propRemoved=rec=>{const keys=propCellProof(rec);return !!keys&&keys.every(k=>removedNativePropCells.has(k));};
 const clearProp=rec=>{const keys=propCellProof(rec);if(!keys||keys.some(k=>removedNativePropCells.has(k)))return false;for(const k of keys)removedNativePropCells.add(k);return true;};
 const restoreProp=rec=>{const keys=propCellProof(rec);if(keys)for(const k of keys)removedNativePropCells.delete(k);};
 const cellarBushRemoved=(x,z)=>"""),
        ("if(clearedCellar.has(j*N+i)||castleFront?.allows(x,z))return false;", "if(clearedCellar.has(j*N+i)||removedNativePropCells.has(j*N+i)||castleFront?.allows(x,z))return false;"),
        ("cellarBushNear,clearCellarBush,cellarBushRemoved,", "cellarBushNear,clearCellarBush,cellarBushRemoved,canClearProp,clearProp,restoreProp,propRemoved,"),
        ("     if(kind==='bush'&&propStudy)continue;", "     if(kind==='bush'&&propStudy||wideLight.propRemoved(rec))continue;"),
        (" function readyExplore(place){", """ function readyExplore(place){
  if(['prop-practice','prop-glove','prop-mitt'].includes(place))return startPropLesson(['prop-practice','prop-glove','prop-mitt'].indexOf(place));"""),
        (" function cancelPad(){", " function cancelPad(){\n  cancelProp();"),
        (" function linkEvent(event){", " function linkEvent(event){\n  propCue(event);"),
        (" function select(){", """ function select(){
  if(propOutdoors()&&propHeld)return {label:'Throw',call:interactProp};
  if(propHeld&&!propOutdoors())leavePropArea();"""),
        ("  return candidates.sort((a,b)=>a.d-b.d)[0]??null;", """  const lift=nearbyProp('lift');
  if(lift)candidates.push({d:Math.hypot(lift.x-walker.x,lift.z-walker.z),label:lift.kind==='bush'?'Lift bush':lift.kind==='stone'?'Lift light stone':'Lift heavy stone',call:interactProp});
  return candidates.sort((a,b)=>a.d-b.d)[0]??null;"""),
        ("  setLabel(aCaption,focusLabel?'Use':moving?", "  setLabel(aCaption,focusLabel==='Throw'?'Throw':focusLabel?.startsWith('Lift')?'Lift':focusLabel?'Use':moving?"),
        ("  if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now()||guardPointer!==null)return;", "  if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now()||guardPointer!==null||propHeld||propPending)return;"),
        (" function walk(p,dx,dz){", " function walk(p,dx,dz){\n  if(cannotStepProp(p,dx,dz))return {...p,reason:'A liftable blocks the path'};"),
        ("  scene=s;trailWalk=null;nativeHouse.stopAssist();", "  if(s)leavePropArea();scene=s;trailWalk=null;nativeHouse.stopAssist();"),
        ("  ocarinaReadout.textContent=info.clip.replace", "  conn.renderProps(gl,attr,bindMain,now);\n  ocarinaReadout.textContent=info.clip.replace"),
        ("tickPractice,renderPractice,linkEvent,lookOnly:", "tickPractice,renderPractice,renderProps,linkEvent,lookOnly:"),
    ]
    for old, new in changes:
        s = replace_one(s, old, new)
    marker = "btn('End drill','End sword and shield practice',()=>{padMenu.close();exitPractice();}),"
    menu = "btn('Lift practice','Practice lifting with bare hands',()=>{padMenu.close();startPropLesson(0);}),btn('Test Power Glove','Practice with the Power Glove',()=>{padMenu.close();startPropLesson(1);}),btn('Test Titan’s Mitt','Practice with Titan’s Mitt',()=>{padMenu.close();startPropLesson(2);}),btn('End lift practice','End lift practice',()=>{padMenu.close();stopPropLesson();}),"
    outdoor = "btn('World: bare hands','Set world test loadout to bare hands',()=>{padMenu.close();selectPropLevel(0);}),btn('World: Power Glove','Set world test loadout to Power Glove',()=>{padMenu.close();selectPropLevel(1);}),btn('World: Titan’s Mitt','Set world test loadout to Titan’s Mitt',()=>{padMenu.close();selectPropLevel(2);}),"
    return replace_one(s, marker, marker+menu+outdoor)

def apply_actor(s):
    if 'get holdPoint()' in s:
        return s
    for old, new in [
        ("const actions={", "const actions={\n propLift:[oot+'normal_carryB_free'],propThrow:[oot+'normal_throw_free'],"),
        ("const ready={idle:", """const carryName=oot+'normal_carryB_wait';
const ready={idle:"""),
        (" const textures=new Map();", """ const textures=new Map();
 const hands=skinned[0].skeleton.bones.filter(b=>/HandLimb$/.test(b.name));
 const holdL=new T.Vector3(),holdR=new T.Vector3();
 if(hands.length!==2||!names.has(carryName))throw Error('Carry animations or hand joints missing');
 // Keep source carry posture above the waist while reusing the original leg cycle.
 function carryWithLegs(key,lowerName){
  const lower=names.get(lowerName),upper=names.get(carryName);
  const isLower=t=>/(?:Root|Waist|LowerControl|Thigh|Shin|Foot)Limb/.test(t.name);
  const tracks=lower.tracks.filter(isLower).map(t=>t.clone());
  for(const inTrack of upper.tracks.filter(t=>!isLower(t))){
   const track=inTrack.clone();track.scale(lower.duration/upper.duration);tracks.push(track);
  }
  const clip=new T.AnimationClip(key,lower.duration,tracks);names.set(key,clip);
 }
 const carry={idle:carryName,walk:'_carry_walk',run:'_carry_run'};
 carryWithLegs(carry.walk,clips.walk);carryWithLegs(carry.run,clips.run);
 let carrying=false,holdPoint=null;"""),
        ("[clips.run,clips.walk,ready.run,ready.walk].includes(n)", "[clips.run,clips.walk,ready.run,ready.walk,carry.run,carry.walk].includes(n)"),
        ("key==='swing'&&i===0?{at:.132,event:'sword.contact'}:null;", "key==='swing'&&i===0?{at:.132,event:'sword.contact'}:key==='propLift'?{at:.50,event:'prop.lift'}:key==='propThrow'?{at:.30,event:'prop.throw'}:null;"),
        ("  get swordDrawn(){", "  get holdPoint(){return holdPoint;},\n  setCarrying(on){carrying=!!on;},\n  get swordDrawn(){"),
        ("if(held||sequence||!actions[key]||", "if(held||sequence||!actions[key]||carrying&&key!=='propThrow'||"),
        ("if(!['draw','stow','roll'].includes(mode))begin(on?'raise':'lower');", "if(!carrying&&!['draw','stow','roll','propLift','propThrow'].includes(mode))begin(on?'raise':'lower');"),
        ("if(on===held)return;held=on;", "if(on&&carrying||on===held)return;held=on;"),
        ("locomotion=grip.drawn?ready:clips;", "locomotion=carrying?carry:grip.drawn?ready:clips;"),
        ("   const shift=FLOOR-floor*S;", """   const shift=FLOOR-floor*S;
   if(carrying){
    hands[0].getWorldPosition(holdL);hands[1].getWorldPosition(holdR);
    holdL.add(holdR).multiplyScalar(.5);
    const xx=(holdL.x-cx)*S,zz=(holdL.z-cz)*S;
    holdPoint={x:x+xx*cy+zz*sy,y:y+holdL.y*S+shift+.03,z:z+zz*cy-xx*sy};
   }else holdPoint=null;"""),
    ]:
        s = replace_one(s, old, new)
    return s
