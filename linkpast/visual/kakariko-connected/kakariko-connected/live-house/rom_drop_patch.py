"""Wire owner-ROM secret/drop opcodes into native interactions."""
from pathlib import Path
import json
from rom_secret_extract import extract

def apply(s,rom):
    if 'const ROM_DROP_SPEC=' in s:return s
    p=Path(__file__).resolve().parent
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:95],s.count(a))
        s=s.replace(a,b,1)
    source='const ROM_DROP_SPEC='+json.dumps(extract(Path(rom)),separators=(',',':'))+';\n'
    source+=(p/'rom_drop_rules.js').read_text()+'\n'+(p/'rom_drop_play.js').read_text()
    one(' const nativeProps=[];',source+'\n const nativeProps=[];')
    one("  if(focus){const name=focus.label;if(act()){msg(name);return;}}",
        "  if(focus){const name=focus.label;if(name==='Throw'||name.startsWith('Lift')){interactProp();return;}if(act()){msg(name);return;}}")
    one("  if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now()||guardPointer!==null||propHeld||propPending)return;",
        "  if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now()||guardPointer!==null||propPending)return;\n  if(propHeld){interactProp();return;}")
    one("  setLabel(bCaption,touchActor?.swordDrawn?'Swing':'Draw');",
        "  setLabel(bCaption,propHeld?'Throw':touchActor?.swordDrawn?'Swing':'Draw');")
    one("bBtn.setAttribute('aria-label',touchActor?.swordDrawn?'B: Swing sword':'B: Draw sword');",
        "bBtn.setAttribute('aria-label',propHeld?'B: Throw':touchActor?.swordDrawn?'B: Swing sword':'B: Draw sword');")
    one("  const o=nearbyProp('lift');if(!o)return false;",
        "  const o=nearbyProp('lift');if(!o)return false;\n  if(specialRomReveal(o)){msg('This stone covers a native entrance that isn’t playable yet');return true;}")
    one("   if(!eraseProp(o))return;propPieces=", "   if(specialRomReveal(o)||!eraseProp(o))return;spawnOriginalDrop(o,now);propPieces=")
    one("   propHeld=o;touchActor?.setCarrying(true);", "   spawnOriginalDrop(o,now);propHeld=o;touchActor?.setCarrying(true);")
    one(' function renderProps(gl,attr,restore,now){',' function renderProps(gl,attr,restore,now){\n  drawOriginalDrops(gl,attr,restore,now);')
    one('  const old=wideBuffers.get(id);if(old&&gl)gl.deleteBuffer(old[0]);wideBuffers.delete(id);',
        '  const old=wideBuffers.get(id);if(old&&gl)gl.deleteBuffer(old[0]);wideBuffers.delete(id);\n  if(gl&&stitchedAtlas&&wideLight?.segments[id])ensureWideMesh(gl,wideLight.segments[id]);')
    one("const showWallet=inWell||saved.data.rupees>0;",
        "const showWallet=inWell||saved.data.rupees>0||(saved.data.bombs??0)>0;")
    one("saved.data.rupees+' rupees'+(inWell&&wellNotice", "saved.data.rupees+' rupees'+(saved.data.bombs?' · '+saved.data.bombs+' bombs':'')+(inWell&&wellNotice")
    return s
