"""Compose ROM chest/secret data, 3D objects, and the existing Zelda controller."""
from pathlib import Path
import json, subprocess, sys
from .dungeon_objects_rom import extract
HERE=Path(__file__).resolve().parent
AUDIO_EVENTS={'chest-open':'dungeon.chest','magic-pickup':'dungeon.magic.pickup',
              'pot-lift':'dungeon.pot.lift','pot-smash':'dungeon.pot.shatter','pot-throw':'dungeon.pot.throw','rupee-pickup':'dungeon.rupee.pickup'}
def install(site,rom):
    audio=Path(site)/'rom-audio'
    raw=audio/'interaction-effects.json'
    if not all((audio/(key+'.opus')).is_file() for key in AUDIO_EVENTS) or not raw.is_file():
        src=next(p for p in HERE.parents if (p/'src/dungeon.c').exists())
        subprocess.run([sys.executable,str(HERE.parent/'rom_music/extract-interaction.py'),
                        str(Path(rom).resolve()),str(src),str(audio.resolve())],check=True)
    data=json.loads(raw.read_text())
    manifest=audio/'dungeon-object-effects.json'
    manifest.write_text(json.dumps({k:data['cues'][v] for v,k in AUDIO_EVENTS.items()},separators=(',',':'))+'\n')

def apply(s,rom,site=None):
    if 'const ROM_DUNGEON_OBJECTS=' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:125],s.count(a))
        s=s.replace(a,b,1)
    game='const ROM_DUNGEON_OBJECTS='+json.dumps(extract(rom),separators=(',',':'))+';\n'
    one('const conn=(()=>{',game+(HERE/'dungeon-objects.js').read_text()+'\nconst conn=(()=>{')
    one(" let wellNotice='';"," let wellNotice='';\n"+(HERE/'dungeon-objects-runtime.js').read_text())
    # Zero fixtures in decorative hall rooms; native placement owns registration.
    one(" function emit(s,v,put,box){\n  const X=i=>s.ox+i*CELL", " function emit(s,v,put,box,objects=null){\n  const X=i=>s.ox+i*CELL")
    one("  const chestX=X(48),chestZ=NZ(44),chestY=.39;","  if(!objects){\n  const chestX=X(48),chestZ=NZ(44),chestY=.39;")
    one("  // ROM FAF pots, preserving the exact blocked footprints and their spacing.","  }\n  // ROM FAF pots, preserving the exact blocked footprints and their spacing.")
    one("  for(const {x,z,source:[,j]} of pots(s)){","  if(!objects)for(const {x,z,source:[,j]} of pots(s)){")
    one("   castleCellar85.emit(s,v,put,box);const result=",
        "   castleCellar85.emit(s,v,put,box,{dynamic:true});const result=")
    one("function makeWesternWell(facts){","function makeWesternWell(facts,cleared=()=>false){")
    one("  if(a===0||a===0x8e)return 1;","  if(a===0||a===0x8e||a>=0x70&&a<=0x7f&&cleared(i,j))return 1;")
    one("const westWell=makeWesternWell(WEST_WELL);","const westWell=makeWesternWell(WEST_WELL,(i,j)=>dungeonContext===47&&indoorPots(47).some(p=>dungeonPotsGone.has(potKey(p))&&i>=p.source[0]&&i<p.source[0]+2&&j>=p.source[1]&&j<p.source[1]+2));")
    one("function emitWesternWell(m,s,v,put,box,save){","function emitWesternWell(m,s,v,put,box,save,showPots=true){")
    one(" for(const [x,z] of m.facts.pots){"," if(showPots)for(const [x,z] of m.facts.pots){")
    one("emitWesternWell(westWell,s,v,put,box,lightSave);","emitWesternWell(westWell,s,v,put,box,lightSave,false);")
    one('function linkHomeFurniture(p){','function linkHomeFurniture(p,showChest=true){')
    one("  if(kind==='table'||kind==='chest')linkHomeFinishFurniture(kind,{","  if(kind==='table'||kind==='chest'&&showChest)linkHomeFinishFurniture(kind,{")
    one("  if(kind==='pot'){","  if(kind==='pot'&&showChest){")
    one("function linkHomeFloorBlocked(room,x,z,r){\n return linkHomePlan(room).sources.some(p=>",
        "function linkHomeFloorBlocked(room,x,z,r,skip=()=>false){\n return linkHomePlan(room).sources.some((p,i)=>!skip(p,i)&&")
    one("function makeCottageShells(buildings,native,ground,homeDoor=null,now=()=>performance.now()){",
        "function makeCottageShells(buildings,native,ground,homeDoor=null,now=()=>performance.now(),skip=()=>false){")
    one("linkHomeFloorBlocked(p,x,z,radius))","linkHomeFloorBlocked(p,x,z,radius,skip))")
    one("makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,wideLight.height,linkHomeDoor);",
        "makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,wideLight.height,linkHomeDoor,()=>performance.now(),housePotRemoved);")
    one('const {v}=linkHomeFurniture(p),b=gl.createBuffer();','const {v}=linkHomeFurniture(p,false),b=gl.createBuffer();')
    one("if(((hard(k,s.type==='room')||eastBlocked(s,k))&&!smithyProjectedFace",
        "if(((hard(k,s.type==='room')||eastBlocked(s,k))&&!dungeonPotWalkOverride(s,x+dx,z+dz,k)&&!smithyProjectedFace")
    one("if(s)leavePropArea();scene=s;","if(scene?.id!==s?.id)resetDungeonObjects();if(s)leavePropArea();scene=s;")
    one("reset:()=>{scene=null;trailWalk=null;","reset:()=>{resetDungeonObjects();scene=null;trailWalk=null;")
    one("lookOnly:()=>looking||!!tableau||!!homeOpening?.active","lookOnly:()=>dungeonLock()||looking||!!tableau||!!homeOpening?.active")
    one("const allowed=()=>cameraMode==='third'&&!homeOpening?.active&&!tableau&&!referenceOpen();",
        "const allowed=()=>cameraMode==='third'&&!homeOpening?.active&&!tableau&&!referenceOpen()&&!dungeonLock();")
    one("  const cottageAction=linkHomeDoorAction();if(cottageAction)return cottageAction;","  const treasure=dungeonObjectAction();if(treasure)return treasure;\n  const cottageAction=linkHomeDoorAction();if(cottageAction)return cottageAction;")
    a=s.index('     if(c&&!lightSave.open(c)&&[1,2,3].includes(c.index))')
    b=s.index('    }\n    let best=null;',a)
    s=s[:a]+"""     if(c&&!dungeonLoot.open(47,c.index)&&Math.cos(linkYaw)<-.57)
      return {label:'Open chest',call:()=>takeDungeonChest({...c,room:47,y:westWell.rim,front:c.z+.29,width:.78,depth:.55})};
"""+s[b:]
    one(" if(propHeld){interactProp();return false;}"," if(dungeonPendingPot)return false;\n if(dungeonHeld){throwDungeonPot();return false;}\n if(propHeld){interactProp();return false;}")
    one("  propCue(event,profile);","  dungeonActionCue(event,profile);propCue(event,profile);")
    one("  setLabel(bCaption,propHeld?'Throw'","  setLabel(bCaption,dungeonCarrying()?'Throw'")
    one("bBtn.setAttribute('aria-label',propHeld?'B: Throw'","bBtn.setAttribute('aria-label',dungeonCarrying()?'B: Throw'")
    one("touchActor?.guardReady||propHeld||propPending){","touchActor?.guardReady||dungeonCarrying()||dungeonPendingPot||propPending){")
    one("saved.data.rupees>0||(saved.data.bombs??0)>0;","saved.data.rupees>0||(saved.data.bombs??0)>0||saved.data.lamp||saved.data.magic||saved.data.heartPieces;")
    one("(inWell&&wellNotice?' · '+wellNotice:'');if(wellHud.textContent!==label)", "(saved.data.lamp?' · Lamp':'')+(saved.data.magic?' · Magic '+saved.data.magic+'/128':'')+(saved.data.heartPieces?' · Hearts '+saved.data.heartPieces+'/4':'')+(inWell&&wellNotice?' · '+wellNotice:'');if(wellHud.textContent!==label)")
    one("swordLift,lookOnly:","swordLift,drawDungeonObjects,lookOnly:")
    one("if(cameraMode==='third'&&!interior){\n  conn.renderPractice", "conn.drawDungeonObjects(gl,attr,bindMain,now);if(cameraMode==='third'&&!interior){\n  conn.renderPractice")
    one("   if(start==='castle-cellar-3d'||start==='castle-central-3d'){","""   if(start==='castle-cellar-treasure'){
    const p=PALACE_HOLE.portal,r=getScene('room',85,p),q=free(r,8.5,-.79);
    if(q&&set(r,q,0))return;
    throw Error('No clear cellar chest approach');
   }
   if(start==='castle-cellar-3d'||start==='castle-central-3d'){""")
    manifest=Path(site)/'rom-audio'/'dungeon-object-effects.json' if site else None
    if manifest and manifest.is_file():
        a=s.index('const GAME_EFFECTS=')+len('const GAME_EFFECTS=')
        old,j=json.JSONDecoder().raw_decode(s[a:]);old.update(json.loads(manifest.read_text()))
        s=s[:a]+json.dumps(old,separators=(',',':'))+s[a+j:]
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text(),sys.argv[2],p.parent))
