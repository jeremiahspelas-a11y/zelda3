from pathlib import Path
import sys
f=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village/index.html')
s=f.read_text()
def edit(a,b):
 global s
 assert s.count(a)==1,(s.count(a),a[:110])
 s=s.replace(a,b,1)
edit('let openingStaging=null,openingFigure=null,manualFilmAt=0;',
     'let openingStaging=null,openingFigure=null,manualFilmAt=0,indoorThunderAt=1200+Math.random()*680,indoorThunderPlayed=false;')
edit("    stormPath=null;lastOpeningSoundStage='';stormCue('music-state');dirty=true;",
     "    stormPath=null;indoorThunderPlayed=false;lastOpeningSoundStage='';stormCue('music-state');dirty=true;")
edit("  document.body.style.setProperty('--opening-light',(.68+.13*pose.prop).toFixed(3));",
"""  // A distant roll through the walls, preceded by a gentle light pulse.
  const strike=stage==='establish'?elapsed-indoorThunderAt:-1;
  if(strike>=0&&strike<220&&!indoorThunderPlayed){indoorThunderPlayed=true;stormCue('thunder-distant',Math.max(.02,.31-strike/1000));}
  const indoorFlash=!gentlerStorm?.matches&&strike>=0&&strike<290
   ?.095*Math.min(1,strike/42,(290-strike)/218):0;
  document.body.style.setProperty('--opening-light',(.68+.13*pose.prop+indoorFlash).toFixed(3));""")
edit("""  play(k,delay=0){
   if(!hot||!['thunder','message','glyph'].includes(k))return;
   const issued=ctx.currentTime;""",
"""  play(k,delay=0){
   const distant=k==='thunder-distant';
   if(distant)k='thunder';
   if(!hot||!['thunder','message','glyph'].includes(k))return;
   const issued=ctx.currentTime;""")
edit("""    const a=ctx.createBufferSource();a.buffer=buf;a.connect(k==='thunder'?weather:local);
    a.onended=()=>{if(glyph===a)glyph=null;a.disconnect();};""",
"""    const a=ctx.createBufferSource();a.buffer=buf;
    let muff=null,roomLevel=null;
    if(distant){
     roomLevel=ctx.createGain();roomLevel.gain.value=.42;roomLevel.connect(weather);
     if(ctx.createBiquadFilter){muff=ctx.createBiquadFilter();muff.type='lowpass';muff.frequency.value=510;a.connect(muff);muff.connect(roomLevel);}
     else a.connect(roomLevel);
    }else a.connect(k==='thunder'?weather:local);
    a.onended=()=>{if(glyph===a)glyph=null;a.disconnect();muff?.disconnect();roomLevel?.disconnect();};""")
f.write_text(s)
