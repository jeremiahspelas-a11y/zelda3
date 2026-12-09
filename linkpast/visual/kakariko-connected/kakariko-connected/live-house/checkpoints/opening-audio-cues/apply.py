"""Add the cartridge sound adapter on top of the existing Player Select checkpoint."""
from pathlib import Path
import shutil,sys

here=Path(__file__).resolve().parent
dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
menu=dist/'title-art/files'
shutil.copyfile(here/'menu-audio.js',menu/'menu-audio.js')

def change(s,old,new):
 assert s.count(old)==1,old[:100]
 return s.replace(old,new,1)

p=menu/'menu.js'
s=p.read_text()
if 'const soundFx=' not in s:
 s=change(s," function launch(id){location.assign(kit.gamePath(id));}",""" const sound=$('sound'),soundFx=$('sound-fx');
 let bank;
 const audioPath='/connected-village/rom-audio/';
 function soundState(d){
  const old=bank?.lastEffect();
  if(old)document.documentElement.dataset.lastMenuCue=old;
  sound.textContent=d.music?'Music on':'Music muted';
  soundFx.textContent=d.effects?'Effects on':'Effects muted';
  sound.setAttribute('aria-pressed',String(d.music));soundFx.setAttribute('aria-pressed',String(d.effects));
  document.documentElement.dataset.menuAudio=d.playing?'playing':d.ready?'ready':'waiting';
 }
 function initSound(){
  if(bank)return bank;
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return null;
  bank=globalThis.ZeldaMenuAudio.create(new Audio(),async file=>{
   const r=await fetch(audioPath+file);if(!r.ok)throw Error('Missing sound');return r.arrayBuffer();
  },soundState,store);
  soundState(bank.state());void bank.warm();
  return bank;
 }
 const cue=id=>{void initSound()?.play(id);};
 sound.onclick=()=>initSound()?.toggleMusic();
 soundFx.onclick=()=>initSound()?.toggleEffects();
 function unlock(e){
  if(!e.isTrusted||e.repeat||e.button>0||e.target===sound||e.target===soundFx)return;
  void initSound()?.enable();
 }
 window.addEventListener('pointerup',unlock,true);
 window.addEventListener('keydown',unlock,true);
 window.addEventListener('pagehide',e=>{if(!e.persisted)bank?.dispose();});
 function launch(id){
  const go=()=>location.assign(kit.gamePath(id));
  if(bank)bank.leave(go);else go();
 }
 $('legacy').addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!bank)return;
  e.preventDefault();bank.leave(()=>location.assign($('legacy').href));
 });""")
 s=change(s,"if(!now.ok){msg.textContent=now.reason;return;}","if(!now.ok){cue('blocked');msg.textContent=now.reason;return;}")
 s=change(s,"    wanted=i;name.value=", "    cue('confirm');wanted=i;name.value=")
 s=change(s,"if(name.value.length<6)name.value+=k;","if(name.value.length<6){name.value+=k;cue('letter');}else cue('blocked');")
 s=change(s,"back.onclick=()=>{name.value=name.value.slice(0,-1);};","back.onclick=()=>{if(name.value){name.value=name.value.slice(0,-1);cue('letter');}else cue('blocked');};")
 s=change(s,"if(name.value.length&&name.value.length<6)name.value+=' ';","if(name.value.length&&name.value.length<6){name.value+=' ';cue('letter');}else cue('blocked');")
 s=change(s," $('cancel').onclick=()=>panel.close();",""" $('cancel').onclick=()=>{cue('confirm');panel.close();};
 name.addEventListener('input',e=>{if(e.isTrusted&&!e.isComposing)cue('letter');});
 name.addEventListener('invalid',()=>cue('blocked'));
 // Play the cursor command only for intentional keyboard movement, never
 // when a dialog opens or the active row is restored programmatically.
 document.addEventListener('keydown',e=>{
  if(!e.isTrusted||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||e.target.matches('input,textarea,select'))return;
  const active=document.querySelector('dialog[open]')??files.parentElement;
  const buttons=[...active.querySelectorAll('button:not([disabled]):not([hidden])')].filter(b=>b.getClientRects().length);
  const i=buttons.indexOf(e.target);
  if(i<0||buttons.length<2)return;
  e.preventDefault();
  const d=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
  buttons[(i+d+buttons.length)%buttons.length].focus({preventScroll:true});cue('cursor');
 });""")
 s=change(s,"if(!result.ok){err.textContent=result.reason;return;}","if(!result.ok){cue('blocked');err.textContent=result.reason;return;}")
 s=change(s,"  const id=result.id,n=result.name;panel.close();","  cue('confirm');const id=result.id,n=result.name;panel.close();")
 start=s.index(" const music=$('music')")
 stop=s.index(' globalThis.setupFileManager',start)
 s=s[:start]+s[stop:]
 s=change(s,"globalThis.setupFileManager({kit,store,render,announce:", "globalThis.setupFileManager({kit,store,render,cue,announce:")
 s=change(s," render();\n})();"," render();\n document.documentElement.dataset.menuAudio='waiting';\n initSound();\n})();")
 p.write_text(s)
p=menu/'manage.js'
s=p.read_text()
if 'announce,cue' not in s:
 s=change(s,"{kit,store,render,announce}", "{kit,store,render,announce,cue=()=>{}}")
 s=change(s,"b.onclick=fn;choices.append(b);", "b.onclick=()=>{cue('confirm');fn();};choices.append(b);")
 s=change(s,"if(!result.ok){error.textContent=result.reason;return;}","if(!result.ok){cue('blocked');error.textContent=result.reason;return;}\n   cue(kind==='erase'?'erase':'confirm');")
 s=change(s,"  modal.showModal();","  cue(!filled.length||(kind==='copy'&&!empty().length)?'blocked':'confirm');\n  modal.showModal();")
 s=change(s,"cancel.onclick=()=>modal.close();","cancel.onclick=()=>{cue('confirm');modal.close();};")
 p.write_text(s)
p=menu/'index.html'
s=p.read_text()
if 'id="sound-fx"' not in s:
 s=change(s, '<button id="sound" type="button" aria-pressed="false">Music off</button>', '''<div class="sound-controls">
<button id="sound" type="button" aria-pressed="true">Music on</button>
<button id="sound-fx" type="button" aria-pressed="true">Effects on</button>
</div>''')
 s=change(s, '</style><main>', '''
 .sound-controls{display:flex;flex-wrap:wrap;gap:7px;justify-content:flex-end}
 .sound-controls button{font-size:.88rem;padding:6px 10px;white-space:nowrap}
 @media(max-width:375px){.toolbar{flex-wrap:wrap}.sound-controls{justify-content:flex-start}}
 </style><main>''')
 s=change(s, '<audio id="music" loop preload="none"><source src="/connected-village/rom-audio/track-11.opus" type="audio/ogg; codecs=opus"></audio>\n','')
 s=change(s, '<script src="manage.js"></script><script src="menu.js?v=manage1"></script>', '<script src="manage.js?v=rom-cues1"></script><script src="menu-audio.js?v=rom-cues1"></script><script src="menu.js?v=rom-cues1"></script>')
 p.write_text(s)
p=dist/'title-art/reveal/index.html'
s=p.read_text().replace('title-opening.mp4?v=side-sword22','title-opening.mp4?v=rom-cues1')
p.write_text(s)
