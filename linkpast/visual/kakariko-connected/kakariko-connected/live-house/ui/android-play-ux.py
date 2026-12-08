#!/usr/bin/env python3
"""Apply the Android play-HUD refinement to the existing combined WebGL game."""
from pathlib import Path
import sys

path = Path(sys.argv[1])
s = path.read_text()
def rep(before, after):
    global s
    count = s.count(before)
    if count != 1:
        raise SystemExit(f"Expected one checkpoint anchor, found {count}: {before[:90]}")
    s = s.replace(before, after, 1)

rep('</head>', '<link rel="stylesheet" href="./play-hud.css">\n</head>') if '</head>' in s else rep('<title>A Link to the Past · Light World</title>', '<title>A Link to the Past · Light World</title><link rel="stylesheet" href="./play-hud.css">')
rep(' const romPixel=(x,z)=>', """ const compactPlay=handset&&new URLSearchParams(location.search).get('ui')!=='classic';
 const romPixel=(x,z)=>""")
rep(" if(directHouse)mini.hidden=true;", " if(directHouse||compactPlay)mini.hidden=true;")
rep("  syncPad();\n  if(!handset)return;", """  syncPad();
  if(!handset)return;
  if(compactPlay){
   const mode=['third','fps'].includes(cameraMode)?'play':cameraMode==='fly'?'fly':'map';
   if(document.body.dataset.mobileUx!==mode)document.body.dataset.mobileUx=mode;
  }""")

rep(" if(directHouse){\n  help.textContent=", " if(directHouse&&!compactPlay){\n  help.textContent=")
rep(" const allowed=()=>!castleVitals.defeated", """ if(compactPlay){
  padMenu.classList.add('play-pause');
  ph.textContent='Paused';
  help.textContent='Left thumb to move. Drag the scene with your right thumb to look. A shows what you can do. B draws or swings. Hold R to guard. Tap Z to lock or unlock; double-tap to switch targets.';
  const menuList=document.createElement('div');menuList.className='play-pause-grid';
  padMenu.querySelector('button').textContent='Resume';
  const menuAction=(label,name,show,call)=>{
   const item=btn(label,name,()=>{if(!show())return;padMenu.close();call();});
   menuList.append(item);return {item,show};
  };
  const proxy=(id,fallback,aria)=>menuAction(fallback,aria,()=>{const e=$(id);return e&&!e.hidden;},()=>$(id)?.click());
  const more=[
   menuAction('Map','Open the original map',()=>!worldToggle.hidden,()=>worldToggle.click()),
   menuAction('Fly','Fly to scout the world',canScout,()=>toggleExploreMotion()),
   menuAction('Mini-map','Toggle the live mini-map',()=>true,()=>miniToggle.click()),
   menuAction('Terrain','Change the terrain view',()=>!tilesToggle.hidden&&!directHouse,()=>tilesToggle.click()),
   proxy('link-roof-view','House roof','Change the house roof view'),
   proxy('castle-roof-view','Castle roof','Change the castle roof view'),
   proxy('cottage-pixel','Pixel floor','Show or hide the original floor'),
   proxy('cottage-outline','Floor outlines','Show or hide the floor outlines'),
   proxy('conn-guide','Area guide','Open the area and connection guide')
  ];
  // The compact menu owns utility navigation, not the gameplay inputs.
  padMenu.append(menuList);
  padMenu.addEventListener('game-pause',()=>{
   for(const {item,show} of more)item.hidden=!show();
   for(const id of ['link-roof-view','castle-roof-view','cottage-pixel','cottage-outline']){
    const label=$('play-menu-'+id),e=$(id);if(label&&e)setLabel(label,e.textContent);
   }
   setLabel(more[0].item,worldToggle.textContent);
   setLabel(more[2].item,mini.hidden?'Show mini-map':'Hide mini-map');
   setLabel(more[3].item,tilesToggle.textContent);
  });
  for(const [i,id] of ['link-roof-view','castle-roof-view','cottage-pixel','cottage-outline'].entries())more[i+4].item.id='play-menu-'+id;
  // The older quick links and test loadouts stay available in classic UI only.
  for(const b of [...padMenu.querySelectorAll('button')])if(!menuList.contains(b)&&b.textContent!=='Resume')b.hidden=true;
 }
 const allowed=()=>!castleVitals.defeated""")
rep("  pad.classList.toggle('looking',looking);", """  pad.classList.toggle('looking',looking);
  if(compactPlay){
   const hint=cameraMode==='third'&&!homeOpening?.active&&!tableau&&!walker.drop&&!dungeonLock()&&!castleVitals.defeated&&!referenceOpen()?focusLabel:'';
   setLabel(playHint,hint??'');playHint.hidden=!hint;
   setLabel(cCaption,cameraMode==='fps'?'Back':'Look');
   if(cBtn.getAttribute('aria-label')!==(cameraMode==='fps'?'Return to Link':'Look around from Link’s position'))
    cBtn.setAttribute('aria-label',cameraMode==='fps'?'Return to Link':'Look around from Link’s position');
  }""")
rep("  if(!allowed()||pad.hidden)return false;\n  clearCameraInput();padMenu.dispatchEvent", """  if(pad.hidden||!(compactPlay?['third','fps'].includes(cameraMode)&&!homeOpening?.active&&!tableau&&!walker.drop&&!dungeonLock()&&!referenceOpen():allowed()))return false;
  clearCameraInput();padMenu.dispatchEvent""")
rep(" const [startBtn]=padded('Start','Start: Pause','oot-start','',()=>{", " const [startBtn]=padded(compactPlay?'Pause':'Start','Pause game','oot-start','',()=>{")
rep(""" // Use the single native click event. Calling the handler on pointerdown
 // as well would count a single phone tap as two during synthesized click.
 zBtn.style.touchAction='manipulation';""", """ // Pointer-up works while the other thumb still owns the stick. Ignore the
 // following synthesized click, but preserve keyboard / accessibility clicks.
 if(compactPlay)bindPlayTap(zBtn);
 else zBtn.style.touchAction='manipulation';""")
rep("""  if(!looking){
   stash={yaw,pitch};looking=true;setCameraMode('fps',true);pitch=0;msg('Drag to look · C↑ to return');""", """  if(compactPlay&&cameraMode==='fps'&&!looking){
   setCameraMode('third',true);msg('Back with Link');
  }else if(!looking){
   stash={yaw,pitch};looking=true;setCameraMode('fps',true);pitch=0;msg(compactPlay?'Drag to look · Back returns to Link':'Drag to look · C↑ to return');""")
rep(" pad.append(statusLine);", """ const playHint=document.createElement('span');playHint.id='play-focus-action';playHint.hidden=true;
 playHint.setAttribute('aria-hidden','true');pad.append(statusLine,playHint);""")
rep(" function setLabel(e,v){", """ function bindPlayTap(button){
  const nativeClick=button.onclick;
  let pointer=null;
  const clear=e=>{if(e.pointerId===pointer)pointer=null;};
  button.onClickForPlay=nativeClick;
  button.onclick=e=>{if(e.detail===0)nativeClick(e);};
  button.addEventListener('pointerdown',e=>{
   if(e.button!==0||pointer!==null)return;
   e.preventDefault();button.setPointerCapture(e.pointerId);pointer=e.pointerId;
  });
  button.addEventListener('pointerup',e=>{
   if(pointer!==e.pointerId)return;
   clear(e);
   const r=button.getBoundingClientRect(),x=e.clientX,y=e.clientY;
   if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)nativeClick(e);
  });
  for(const name of ['pointercancel','lostpointercapture'])button.addEventListener(name,clear);
 }
 function setLabel(e,v){""".replace("  button.onClickForPlay=nativeClick;\n",""))
# Apply styling only after the full existing stylesheet to preserve classic mode.
link='<link rel="stylesheet" href="./play-hud.css">'
if '</head>' not in s:
    s=s.replace(link,'',1)
    # HTML parser accepts the stylesheet immediately before the scene canvas.
    # The selectors use data-mobile-ux as additional specificity over legacy CSS.
    if '<body' in s:
        i=s.index('>',s.index('<body'))+1
    else:
        i=s.index('<canvas')
    s=s[:i]+link+s[i:]
path.write_text(s)
