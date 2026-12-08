#!/usr/bin/env python3
"""Apply the Zelda hybrid theme to the existing compact UI checkpoint."""
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
def rep(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f"Expected one checkpoint anchor: {a[:105]!r}")
    s=s.replace(a,b,1)

rep('<link rel="stylesheet" href="./play-hud.css">','<link rel="stylesheet" href="./play-hud.css"><link rel="stylesheet" href="./zelda-hybrid-hud.css">')
rep(" const romPixel=(x,z)=>", """ const hybridPlay=compactPlay&&new URLSearchParams(location.search).get('ui')!=='compact';
 if(hybridPlay)document.body.dataset.hudTheme='hybrid';
 const romPixel=(x,z)=>""")
rep("if(!menuList.contains(b)&&b.textContent!=='Resume')b.hidden=true;\n }", """if(!menuList.contains(b)&&b.textContent!=='Resume')b.hidden=true;
  if(hybridPlay)mountAdventurePause(menuList);
 }""")
anchor=" const allowed=()=>!castleVitals.defeated"
rep(anchor, """ // These panels read the same save and story flags used by gameplay.
 function hybridStats(data,armed){
  const rupees=Math.max(0,Math.min(999,Math.floor(Number(data?.rupees)||0)));
  const bombs=Math.max(0,Math.floor(Number(data?.bombs)||0));
  const magic=Math.max(0,Math.min(128,Math.floor(Number(data?.magic)||0)));
  const heartPieces=Math.max(0,Math.min(3,Math.floor(Number(data?.heartPieces)||0)));
  return {rupees,bombs,magic,heartPieces,armed:!!armed,lamp:!!data?.lamp};
 }
 function hybridStockLabel(s){
  return String(s.rupees).padStart(3,'0');
 }
 function hybridCell(icon,name,value){
  const row=document.createElement('li');
  const mark=document.createElement('i');mark.className='hybrid-icon hybrid-'+icon;mark.setAttribute('aria-hidden','true');
  const title=document.createElement('span');title.textContent=name;
  const label=document.createElement('strong');label.textContent=value;
  row.append(mark,title,label);return row;
 }
 function mountAdventurePause(menuList){
  padMenu.classList.add('hybrid-pause');
  const resume=padMenu.querySelector('button');resume.classList.add('hybrid-resume');
  const tabs=document.createElement('div');tabs.className='hybrid-switch';
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Pause pages');
  const gear=document.createElement('section');gear.id='hybrid-gear';gear.setAttribute('aria-label','Equipment and supplies');
  const inventory=document.createElement('ul');gear.append(inventory);
  menuList.id='hybrid-view';menuList.setAttribute('aria-label','Original map and view options');
  const controlPage=document.createElement('section');controlPage.id='hybrid-help';
  const actions=[
   ['Move & look','Move with the left stick. Drag the scene to orbit the camera. C-up inspects from Link’s position.'],
   ['A · Action','Open, talk, lift or throw what the label offers. With no nearby action, move and tap A to roll.'],
   ['B · Sword','Draw, then swing. Moving the stick changes the swing. Hold B to charge, then release to spin.'],
   ['R · Shield','Hold to stand your ground and guard from the front.'],
   ['Z · Target','Tap to lock or unlock; double-tap to switch. With no target, tap to center behind Link.']
  ];
  for(const [name,detail] of actions){
   const line=document.createElement('p'),strong=document.createElement('strong');
   strong.textContent=name;line.append(strong,document.createTextNode(' '+detail));controlPage.append(line);
  }
  const pages=[gear,menuList,controlPage],options=['Equipment','Map & view','Controls'];
  const toggles=options.map((name,i)=>btn(name,name,()=>show(i)));
  function show(index){
   for(let i=0;i<pages.length;i++){
    pages[i].hidden=i!==index;toggles[i].setAttribute('aria-pressed',String(i===index));
   }
  }
  toggles.forEach((toggle,i)=>toggle.setAttribute('aria-controls',pages[i].id));
  tabs.append(...toggles);
  help.hidden=true;
  padMenu.insertBefore(tabs,menuList);
  padMenu.insertBefore(gear,menuList);
  padMenu.append(controlPage,resume);
  show(0);
  padMenu.addEventListener('game-pause',()=>{
   const state=hybridStats(lightSave.get().data,storyGearReady());
   const list=[
    hybridCell('sword','Fighter’s sword',state.armed?'Owned':'Not yet'),
    hybridCell('shield','Fighter’s shield',state.armed?'Owned':'Not yet'),
    hybridCell('lamp','Lamp',state.lamp?'Owned':'Not yet'),
    hybridCell('rupee','Rupees',hybridStockLabel(state))
   ];
   if(state.bombs>0)list.push(hybridCell('bomb','Bombs',String(state.bombs)));
   if(state.magic>0)list.push(hybridCell('magic','Magic',state.magic+' / 128'));
   if(state.heartPieces>0)list.push(hybridCell('heart','Pieces of Heart',state.heartPieces+' / 4'));
   inventory.replaceChildren(...list);
   show(0);
  });
 }
"""+anchor)
rep(" const wellHud=document.createElement('div');wellHud.id='well-save';", """ const rupeeCounter=document.createElement('output'),rupeeValue=document.createElement('b');
 if(hybridPlay){
  rupeeCounter.id='hyrule-rupees';rupeeCounter.setAttribute('role','status');
  const gem=document.createElement('i');gem.className='hybrid-icon hybrid-rupee';gem.setAttribute('aria-hidden','true');
  rupeeCounter.append(gem,rupeeValue);knifeHud.insertBefore(rupeeCounter,knifeRetry);
 }
 const wellHud=document.createElement('div');wellHud.id='well-save';""")
rep(" wellHud.hidden=!showWallet;\n if(showWallet){", """ if(hybridPlay){
  const digits=hybridStockLabel(hybridStats(saved.data,false));
  if(rupeeValue.textContent!==digits){
   rupeeValue.textContent=digits;rupeeCounter.setAttribute('aria-label',(saved.data.rupees||0)+' rupees');
  }
 }
 wellHud.hidden=hybridPlay?!(inWell&&wellNotice):!showWallet;
 if(hybridPlay){if(inWell&&wellNotice)setLabel(wellHud,wellNotice);}
 else if(showWallet){""")
# Use the contextual text already returned by select(); no new proximity rule.
rep("   setLabel(playHint,hint??'');playHint.hidden=!hint;","""   setLabel(playHint,hint??'');playHint.hidden=!hint;
   if(hybridPlay){
    if(pad.classList.contains('has-context')!==!!hint)pad.classList.toggle('has-context',!!hint);
    if(locked!==pad.classList.contains('has-lock'))pad.classList.toggle('has-lock',locked);
   }""")
p.write_text(s)
