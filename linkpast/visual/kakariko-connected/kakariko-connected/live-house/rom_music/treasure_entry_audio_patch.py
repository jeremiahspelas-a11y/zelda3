"""Install original item-receipt and dry pit SFX after dungeon/threshold patches."""
from pathlib import Path
import json, shutil

EXPECTED={
    'dungeon.treasure.receipt':('treasure-receipt.opus',3,0x0f),
    'dungeon.treasure.heartpiece':('treasure-heartpiece.opus',3,0x2d),
    'entrance.pit.fall':('entrance-pit-fall.opus',3,0x1f),
    'entrance.pit.land':('entrance-pit-land.opus',2,0x21),
}

def install(site,source):
    dest=Path(site)/'rom-audio'
    src=Path(source)
    data=json.loads((src/'treasure-entry-effects.json').read_text())
    assert data['romSha1']=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    assert {k:(v['file'],v['apuPort'],v['command']) for k,v in data['cues'].items()}==EXPECTED
    dest.mkdir(exist_ok=True)
    for (f,_,_) in EXPECTED.values():
        assert (src/f).read_bytes().startswith(b'OggS')
        shutil.copyfile(src/f,dest/f)
    shutil.copyfile(src/'treasure-entry-effects.json',dest/'treasure-entry-effects.json')
    return data

def apply(s,manifest):
    if 'const TREASURE_ENTRY_EFFECTS=' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:140],s.count(a))
        s=s.replace(a,b,1)
    assert {k:(v['file'],v['apuPort'],v['command']) for k,v in manifest['cues'].items()}==EXPECTED
    one("const NATIVE_THRESHOLD_EFFECTS=","const TREASURE_ENTRY_EFFECTS="+json.dumps(manifest['cues'],separators=(',',':'))+";\nconst NATIVE_THRESHOLD_EFFECTS=")
    one("{...GAME_EFFECTS,...NATIVE_THRESHOLD_EFFECTS},bytes)","{...GAME_EFFECTS,...NATIVE_THRESHOLD_EFFECTS,...TREASURE_ENTRY_EFFECTS},bytes)")
    one("  document.dispatchEvent(new CustomEvent('link-action-cue',{detail:'dungeon.chest'}));",
        """  if(r.received===0x17)dungeonCue('dungeon.treasure.heartpiece');
  else{
   dungeonCue('dungeon.chest');
   dungeonCue('dungeon.treasure.receipt',16/60);
  }""")
    one(" function dungeonCue(event){document.dispatchEvent(new CustomEvent('link-action-cue',{detail:event}));}",
        " function dungeonCue(event,delay=0){document.dispatchEvent(new CustomEvent('link-action-cue',{detail:delay?{name:event,delay}:event}));}")
    one(" document.addEventListener('link-action-cue',e=>effects?.play(e.detail));",
        " document.addEventListener('link-action-cue',e=>effects?.play(e.detail?.name??e.detail,e.detail?.delay??0));")
    one("""  play(name){
   if(!enabled||!Object.hasOwn(cues,name)||ctx.state!=='running')return false;
   const b=cached.get(name);
   if(!b){void load(name);return false;}
   const src=ctx.createBufferSource();src.buffer=b;src.connect(gain);src.onended=()=>src.disconnect();src.start();return true;
  },""",
        """  play(name,delay=0){
   if(!enabled||!Object.hasOwn(cues,name)||ctx.state!=='running')return false;
   const issued=ctx.currentTime,at=issued+Math.max(0,delay);
   const voice=()=>{
    const b=cached.get(name);
    if(!enabled||!b||ctx.state!=='running'||ctx.currentTime>at+.22)return false;
    const src=ctx.createBufferSource();src.buffer=b;src.connect(gain);src.onended=()=>src.disconnect();
    src.start(Math.max(ctx.currentTime,at));return true;
   };
   if(!cached.has(name)){void load(name).then(voice);return false;}
   return voice();
  },""")
    one("  walker={...walker,drop:flight};linkMoving=false;\n  linkYaw=Math.atan2(flight.vx,flight.vz);",
        "  dungeonCue('entrance.pit.fall');walker={...walker,drop:flight};linkMoving=false;\n  linkYaw=Math.atan2(flight.vx,flight.vz);")
    one("  if(!progress.flight){\n   linkMoving=false;touchActor?.land();",
        "  if(!progress.flight){\n   if(!f.edge)dungeonCue('entrance.pit.land');\n   linkMoving=false;touchActor?.land();")
    one("  walker={...walker,drop:{palace:true,", "  dungeonCue('entrance.pit.fall');walker={...walker,drop:{palace:true,")
    one("   set(s,f.landing,Math.PI/2);touchActor?.land();",
        "   if(set(s,f.landing,Math.PI/2))dungeonCue('entrance.pit.land');touchActor?.land();")
    one("  walker={...next,drop:f};linkMoving=false;rollingUntil=0;touchActor?.cancelAction();",
        "  if(!f.approach)dungeonCue('entrance.pit.fall');\n  walker={...next,drop:f};linkMoving=false;rollingUntil=0;touchActor?.cancelAction();")
    one("   if(approach&&X>l&&X<r&&Z>=t&&Z<b&&y>.115)approach=false;",
        "   if(approach&&X>l&&X<r&&Z>=t&&Z<b&&y>.115){approach=false;dungeonCue('entrance.pit.fall');}")
    one("if(elapsed>=f.duration){const ok=enter(p);if(!ok)walker={...walker,drop:null};touchActor?.land();return true;}",
        "if(elapsed>=f.duration){const ok=enter(p);if(ok)dungeonCue('entrance.pit.land');else walker={...walker,drop:null};touchActor?.land();return true;}")
    return s
