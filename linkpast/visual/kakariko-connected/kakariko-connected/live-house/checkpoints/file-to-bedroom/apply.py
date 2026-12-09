"""Apply the file launch repair without touching saved-state rules."""
from pathlib import Path
import shutil,sys

here=Path(__file__).resolve().parent
dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
files=dist/'title-art/files'
shutil.copyfile(here/'handoff.js',files/'handoff.js')

def change(s,old,new):
 assert s.count(old)==1,old[:120]
 return s.replace(old,new,1)

p=files/'menu-audio.js'
s=p.read_text()
if 'const leaveAfter=' not in s:
 s=change(s,'    void play(\'confirm\',{exit:true});leaving=true;musicGain(0,.18);change();\n    transition=setTimeout(()=>{transition=null;navigate();},190);',"""    void play('confirm',{exit:true});leaving=true;musicGain(0,.28);change();
    // Leaving destroys this document's audio context. Allow the original
    // 464 ms cue to finish instead of clipping it at the music fade.
    const leaveAfter=effects?510:290;
    transition=setTimeout(()=>{transition=null;navigate();},leaveAfter);""")
 s=change(s,'   dispose(){',"""   returnToMenu(){
    leaving=false;if(theme)musicGain(music?.57:0);else void startTheme();change();
   },
   dispose(){""")
 p.write_text(s)
p=files/'menu.js';s=p.read_text()
if 'function depart(' not in s:
 s=change(s," function launch(id){\n  const go=()=>location.assign(kit.gamePath(id));\n  if(bank)bank.leave(go);else go();\n }",
 """ const veil=$('file-departure');
 function depart(path){
  if(document.documentElement.dataset.fileDeparture)return;
  // Keep confirmation immediate; cover navigation with the same black as the room.
  document.documentElement.dataset.fileDeparture='1';
  veil.hidden=false;requestAnimationFrame(()=>{veil.classList.add('visible');});
  const go=()=>location.assign(path);
  if(bank)bank.leave(go);else setTimeout(go,155);
 }
 window.addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  delete document.documentElement.dataset.fileDeparture;
  veil.hidden=true;veil.classList.remove('visible');bank?.returnToMenu();
 });
 function launch(id){depart(kit.gamePath(id));}""")
 s=change(s,"  e.preventDefault();bank.leave(()=>location.assign($('legacy').href));","  e.preventDefault();depart($('legacy').href);")
 p.write_text(s)
p=files/'index.html';s=p.read_text()
if 'id="file-departure"' not in s:
 s=change(s,' </style><main>',""" #file-departure{position:fixed;inset:0;z-index:100;opacity:0;background:#000;pointer-events:none;transition:opacity .16s}
 #file-departure.visible{opacity:1;pointer-events:auto}
 html[data-file-departure] main{pointer-events:none}
 @media(prefers-reduced-motion:reduce){#file-departure{transition:none}}
 </style><main>""")
 s=change(s,'<script src="slots.js','<div id="file-departure" aria-hidden="true" hidden></div>\n<script src="slots.js')
 s=s.replace('menu-audio.js?v=rom-cues1','menu-audio.js?v=bed-iris1').replace('menu.js?v=rom-cues1','menu.js?v=bed-iris1')
 p.write_text(s)
p=dist/'connected-village/index.html';s=p.read_text()
if 'id=\'rom-file-iris' not in s and 'window.ZeldaFileHandoff?.wipe' not in s:
 s=change(s,'</style><style>#world-culling-stats','''</style><style>
 #rom-file-iris{position:fixed;inset:0;width:100vw;height:100dvh;display:block;z-index:1000;pointer-events:none}
 html[data-rom-opening][data-rom-boot="loading"] #rom-world-loading{background:#000}
 html[data-rom-opening][data-rom-boot="loading"] #rom-world-loading .story-wait{opacity:0;animation:bedroom-slow-start .14s 1.25s forwards}
 @keyframes bedroom-slow-start{to{opacity:1}}
 </style><style>#world-culling-stats''')
 s=change(s,'  window.romWorldFinish?.(true);stormCue(\'start\');\n }\n function renderOpeningQuilt',
 '''  // The actual overhead frame and actor are resident. Keep the original
  // style of spotlight centered on the projected modern Link, not a baked screen point.
  const point={x:openingPose.x,y:openingPose.y+.17,z:openingPose.z};
  const b=basis(yaw,conn.roofDrawPitch(pitch)),f=filmLens??1.42;
  const iris=window.ZeldaFileHandoff;
  iris?.wipe(iris.center(point,eye,b,f,cv.clientWidth/Math.max(1,cv.clientHeight)));
  window.romWorldFinish?.(true);stormCue('start');
 }
 function renderOpeningQuilt''')
 marker='<script src="/title-art/files/slots.js?v=manage1"></script>'
 s=change(s,marker,'<script src="/title-art/files/handoff.js?v=bed-iris1"></script>'+marker)
 p.write_text(s)
