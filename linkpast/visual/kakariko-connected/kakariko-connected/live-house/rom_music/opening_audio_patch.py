"""Correct the audio of the room-260 opening after the opening camera patches."""
from pathlib import Path
import json, subprocess, sys

HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function nativeOpeningWeather(' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:150],s.count(a))
        s=s.replace(a,b,1)
    i=s.index('function makeRomStorm(')
    j=s.index('const GAME_EFFECTS=',i)
    s=s[:i]+(HERE/'opening-native-ambience.js').read_text()+'\n'+s[j:]
    one("let rows=[''],row=0,i=0,letter=0,speed=0,nextTick=0,waiting=false,frames=0;",
        "let rows=[''],row=0,i=0,letter=0,speed=0,nextTick=0,waiting=false,frames=0,glyphAt=-1;")
    one("const append=s=>rows[row]+=s;",
        "const append=s=>{rows[row]+=s;if(/\\S/.test(s))glyphAt=nextTick;};")
    one("   frames=Math.floor(ms*60/1000);\n   let fuse=2000;",
        "   frames=Math.floor(ms*60/1000);\n   const priorGlyph=glyphAt;let fuse=2000;")
    one("   return {text:show(),waiting,done:i===tokens.length&&!waiting};",
        "   return {text:show(),waiting,done:i===tokens.length&&!waiting,glyph:!finishPage&&glyphAt!==priorGlyph};")
    one("let t=Math.max(0,now-at),base=sleepingLinkPose(layout,now),pose=base,label='',speaker='',body='';",
        "let t=Math.max(0,now-at),base=sleepingLinkPose(layout,now),pose=base,label='',speaker='',body='',glyph=false;")
    one("sample=text.read(t);body=sample.text;speaker=","sample=text.read(t);body=sample.text;glyph=sample.glyph;speaker=")
    one("return {stage,pose,speaker,body,label,elapsed:t};","return {stage,pose,speaker,body,label,glyph,elapsed:t};")
    one("function stormCue(name){document.dispatchEvent(new CustomEvent('rom-storm-cue',{detail:name}));}",
        "function stormCue(name,delay=0){document.dispatchEvent(new CustomEvent('rom-storm-cue',{detail:delay?{name,delay}:name}));}")
    one("if(action==='text')stormCue('message');","if(action==='text')stormCue('message',27/60);")
    one("return {active:!!stormStart,inside:!!shellInside()||indoors(),door:linkHomeDoor.state(performance.now())};",
        """const room=indoors()?scene:null;
  return {active:!!stormStart&&nativeOpeningHasRain(room),inside:!!shellInside()||!!room};""")
    one("openingMusic:()=>openingRain?(homeOpening?.active?homeOpening.cue:3):null,",
        "openingMusic:()=>openingRain?(homeOpening?.active?homeOpening.cue:indoors()?null:3):null,")
    one("const area=portal?owner(portal.wx,portal.wz):owner(walker.x,walker.z);",
        "const area=portal?(portal.area??owner(portal.wx,portal.wz)):(wideLight?.idAt(walker.x,walker.z)??owner(walker.x,walker.z));")
    i=s.index('  // Native weather triggers a thunder event')
    j=s.index('  if(!homeOpening.active){',i)
    s=s[:i]+"""  // Port 2 command 54 on native frame 36 of every 256, outdoors only.
  const clock=stormStart?Math.floor((t-stormStart)*.06):0;
  const sky=nativeOpeningWeather(clock);
  document.body.classList.toggle('link-opening-flash',!!(stormStart&&rainOn&&sky.flash));
  if(stormStart&&rainOn&&clock>=36&&sky.strikeAge<=12&&sky.cycle!==thunderFrame){
   thunderFrame=sky.cycle;stormCue('thunder');
  }
"""+s[j:]
    # This 3D adaptation has a moving door, but Uncle_AtHouse never sends a door SFX.
    assert s.count("linkHomeDoor.toggle(t);stormCue('door');")==3
    s=s.replace("linkHomeDoor.toggle(t);stormCue('door');","linkHomeDoor.toggle(t);")
    one("const {pose,stage,speaker,body,label,elapsed}=homeOpening.frame(t);",
        "const {pose,stage,speaker,body,label,glyph,elapsed}=homeOpening.frame(t);")
    one("""  if(c.line.textContent!==body){
   c.line.textContent=body;
   if(speaker&&body.trim()&&t-textChirpAt>64){textChirpAt=t;stormCue('glyph');}
  }""","""  if(c.line.textContent!==body)c.line.textContent=body;
  if(glyph)stormCue('glyph');""")
    one("stormStart=0,thunderFrame=-1,textChirpAt=-Infinity,openingPressAt=-Infinity;",
        "stormStart=0,thunderFrame=-1,openingPressAt=-Infinity,lastOpeningSoundStage='';")
    one("if(document.documentElement.dataset.romOpening){armed=true;fxEnabled=true;}","// Respect the owner's saved volume/mute choices in the opening too.")
    one("}else storm?.play(e.detail);","}else storm?.play(e.detail?.name??e.detail,e.detail?.delay??0);")
    one("if(force||now-pendingSince>130)player?.choose", "if(force||intro!==null||now-pendingSince>130)player?.choose")
    one("void effects.preload();storm=makeRomStorm(audio,bytes);void storm.preload();}",
        """void effects.preload();storm=makeRomStorm(audio,bytes);void storm.preload();
   if(document.documentElement.dataset.romOpening&&armed){
    player=makeRomPlayer(audio,SNES_MUSIC.tracks,bytes,label);void player.preload(3);
   }
  }""")
    one("  status:state,","  status:state,\n  preload:id=>bufferFor(id).catch(()=>null),")
    # Initial native cue starts on the same story update as Uncle's line.
    one("  if(glyph)stormCue('glyph');","  if(stage!==lastOpeningSoundStage){lastOpeningSoundStage=stage;if(stage==='uncle')stormCue('music-state');}\n  if(glyph)stormCue('glyph');")
    one(" }else storm?.play(e.detail?.name??e.detail,e.detail?.delay??0);",
        " }else if(e.detail==='music-state')markCue(false);else storm?.play(e.detail?.name??e.detail,e.detail?.delay??0);")
    return s


def install(site,rom):
    audio=Path(site)/'rom-audio'
    engine=next(p for p in HERE.parents if (p/'assets/text_compression.py').is_file())
    item=audio/'opening-indoor-rain.opus'
    manifest=audio/'opening-storm.json'
    stamp=json.loads(manifest.read_text()) if manifest.is_file() else {}
    if not item.is_file() or stamp.get('cues',{}).get('indoor-rain',{}).get('command')!=3:
        subprocess.run([sys.executable,str(HERE/'extract-storm.py'),str(Path(rom).resolve()),
                        str(engine),str(audio)],check=True)
    checked=json.loads(manifest.read_text())
    assert checked['romSha1']=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    assert {(v['apuPort'],v['command']) for v in checked['cues'].values()}=={
        (1,1),(1,3),(2,54),(3,36),(3,12),(3,21)}
    assert item.read_bytes().startswith(b'OggS')
