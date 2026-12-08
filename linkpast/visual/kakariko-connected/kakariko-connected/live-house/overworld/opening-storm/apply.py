from pathlib import Path
import re, shutil, sys
site=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
index=site/'index.html'
s=index.read_text()
def edit(a,b,n=1):
    global s
    count=s.count(a)
    assert count==n,(count,a[:130])
    s=s.replace(a,b)
edit("body.link-opening-rain.link-opening-flash>canvas{filter:brightness(.80) saturate(.64)}\n@media(prefers-reduced-motion:reduce){body.link-opening-rain.link-opening-flash>canvas{filter:brightness(var(--opening-light,.51)) saturate(.68)}}\n","")
s,count=re.subn(r"body\.link-opening-rain:after\{[^\n]+\}\n@keyframes link-rain[^\n]+\n@media\(prefers-reduced-motion:reduce\)\{body\.link-opening-rain:after\{animation:none\}\}\n","",s)
assert count==1
edit("<title>A Link to the Past · Light World</title>","<title>A Link to the Past · Light World</title><script src=\"./opening-storm.js\"></script>")
edit(" let filmLens=null;\n let introRainAt=", " let filmLens=null,openingStormBeat=null;\n const gentlerStorm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');\n let introRainAt=")
edit("""  const sky=nativeOpeningWeather(clock);
  document.body.classList.toggle('link-opening-flash',!!(stormStart&&rainOn&&sky.flash));
  if(stormStart&&rainOn&&clock>=36&&sky.strikeAge<=12&&sky.cycle!==thunderFrame){
   thunderFrame=sky.cycle;stormCue('thunder');
  }""","""  const outside=!!stormStart&&rainOn&&!walker.tunnel&&cameraMode!=='map'&&cameraMode!=='fly';
  openingStormBeat=globalThis.LightWorldStorm?.stormBeat(clock,outside,!!gentlerStorm?.matches)??null;
  if(openingStormBeat?.thunder&&openingStormBeat.cycle!==thunderFrame){
   thunderFrame=openingStormBeat.cycle;stormCue('thunder',openingStormBeat.delay);
  }""")
edit("rainOn?'.51':'.74'", "rainOn?(.56+(openingStormBeat?.strength??0)*.23).toFixed(3):'.74'")
edit("    stormAudioState,openingPress,", "    stormAudioState,stormVisual:()=>openingStormBeat,stormReduced:()=>!!gentlerStorm?.matches,openingPress,")
edit(" let skyPass=null;", """ let openingRainPass=null;
 try{openingRainPass=globalThis.LightWorldStorm?.createRain(gl,compile,attr,bindMain)??null;}
 catch(e){window.terrainStatus.openingRainError=String(e.message||e);}
 window.terrainStatus.openingRainShader=!!openingRainPass;
 let skyPass=null;""")
edit("uniform float weather,clock;", "uniform float weather,clock,stormSky,stormLight,stormBolt,stormCycle;")
edit(" void main(){vec3 ray=normalize(-back+right*screen.x/lens.x+up*screen.y/lens.y);", """ float stormJagged(float y,float s){
   return sin(y*24.+s)*.013+sin(y*67.-s*2.)*.006+sin(y*145.+s)*.003;
 }
 float stormFilament(float x,float y,float seed){
   float bend=stormJagged(y,seed);
   float center=.22+(y-.3)*.17+bend;
   float mainLine=(1.-smoothstep(.002,.008,abs(x-center)))*smoothstep(.04,.11,y)*(1.-smoothstep(.40,.48,y));
   float forkX=center-(.28-y)*.42;
   float branch=(1.-smoothstep(.001,.005,abs(x-forkX)))*smoothstep(.10,.14,y)*(1.-smoothstep(.262,.285,y));
   return max(mainLine,branch*.57);
 }
 void main(){vec3 ray=normalize(-back+right*screen.x/lens.x+up*screen.y/lens.y);""")
edit(" if(weather>1.5)cloudCol*=.82;col=mix(col,cloudCol,coverage);}", """ if(weather>1.5)cloudCol*=.82;col=mix(col,cloudCol,coverage);}
 if(stormSky>.5){
   vec2 wind=vec2(clock*.094,clock*.037);
   vec2 low=(eye.xz+ray.xz*12./max(.07,ray.y+.22))*.080+wind;
   vec2 high=low*.57+vec2(-11.3,16.7)-wind*.29;
   float deck=cloudField(low),behind=cloudField(high);
   float cover=smoothstep(.20,.72,deck);
   vec3 dark=mix(vec3(.075,.095,.135),vec3(.21,.245,.31),behind);
   col=mix(vec3(.24,.28,.34),dark,clamp(cover*.84+height*.24,0.,1.));
   vec2 axis=normalize(vec2(.28+sin(stormCycle*2.1)*.31,-1.));
   float heading=dot(normalize(ray.xz+vec2(.0001)),axis);
   float x=dot(normalize(ray.xz+vec2(.0001)),vec2(axis.y,-axis.x));
   if(stormLight>.001){
    float lit=pow(max(0.,heading),12.)*exp(-abs(height-.33)*4.4);
    col+=stormLight*vec3(.31,.40,.65)*(.24+lit*(1.1-deck*.45));
   }
   if(stormBolt>.001&&heading>.83){
    float filament=stormFilament(x,height,stormCycle*3.1);
    col+=stormBolt*filament*vec3(.66,.73,.98);
   }
 }""")
edit("   gl.uniform1f(gl.getUniformLocation(sp,'weather'),weatherPreset);gl.uniform1f(gl.getUniformLocation(sp,'clock'),clock);", """   const beat=conn.stormVisual();
   for(const [name,value] of [['weather',beat?.on?0:weatherPreset],['clock',clock],['stormSky',beat?.on?1:0],
     ['stormLight',beat?.strength??0],['stormBolt',beat?.bolt??0],['stormCycle',beat?.cycle??0]])
    gl.uniform1f(gl.getUniformLocation(sp,name),value);""")
edit("const clock=now*.001,cottageCutaway=", """const stormFrame=conn.stormVisual(),stormDraw=!!stormFrame?.on;
 if(stormDraw&&now-lastCloudFrame>32){lastCloudFrame=now;dirty=true;}
 const clock=now*.001,cottageCutaway=""")
edit("uni('fogColor',fog);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);", """if(stormDraw)fog.splice(0,3,...[.32,.37,.45].map((c,i)=>c+(stormFrame.strength??0)*[.085,.10,.14][i]));
 uni('fogColor',fog);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);""")
edit("}window.lightingStatus={shadowMap:", """}
 if(stormDraw&&openingRainPass&&staticView.perspective&&!cottageCutaway){
  const b=basis(yaw,conn.roofDrawPitch(pitch)),f=conn.filmLens()??1/Math.tan(Math.PI/6);
  openingRainPass({basis:b,eye,fx:f/Math.max(1,aspect),fy:f*Math.min(1,aspect),now,far:worldFar,
    beat:stormFrame,reduced:conn.stormReduced(),viewWidth:w});
 }
 window.lightingStatus={shadowMap:""")
index.write_text(s)
shutil.copyfile(Path(__file__).with_name("opening-storm.js"),site/'opening-storm.js')
