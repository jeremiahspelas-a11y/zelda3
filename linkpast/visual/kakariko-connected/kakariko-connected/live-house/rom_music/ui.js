(()=>{
 const bar=document.getElementById('bar');if(!bar)return;
 const toggle=document.createElement('button');toggle.className='conn-main';toggle.id='kakariko-music';toggle.type='button';toggle.setAttribute('aria-label','Toggle music');bar.append(toggle);
 const browse=document.createElement('button');browse.className='conn-main';browse.id='kakariko-soundtrack';browse.type='button';browse.textContent='Soundtrack';bar.append(browse);
 const d=document.createElement('dialog');d.className='conn-guide';d.setAttribute('aria-label','Original SNES soundtrack');
 const heading=document.createElement('h2');heading.textContent='Original SNES soundtrack';
 const note=document.createElement('p');note.textContent='Music from A Link to the Past. In game, tracks follow the ROM’s location rules. Pick a cue here to hear it anywhere. Effects use the original SNES swing and block, with Ocarina sword and shield handling.';
 const selector=document.createElement('select');selector.setAttribute('aria-label','ROM music track');selector.style.cssText='max-width:100%;min-height:46px;font:inherit;padding:6px';
 const ctl=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;};
 const plain=document.createElement('p');plain.setAttribute('role','status');
 d.append(heading,note,selector,plain,ctl('Play track',()=>{
   if(selector.value){manual=Number(selector.value);markCue(true);void start();}
 }),ctl('Back to map music',()=>{manual=null;markCue(true);void start();d.close();}),ctl('Close',()=>d.close()));
 document.body.append(d);
 const cueById=new Map(SNES_MUSIC.tracks.map(t=>[t.id,t]));
 for(const t of SNES_MUSIC.tracks){if(!t.file)continue;const op=document.createElement('option');op.value=String(t.id);op.textContent=String(t.id).padStart(2,'0')+' · '+t.name;selector.append(op);}
 selector.value='7';
 let player=null,effects=null,audio=null,fxEnabled=true,manual=null,armed=true,busy=false,pendingKey='',pendingSince=0;
 try{armed=localStorage.getItem('kakariko-rom-music')!=='muted';fxEnabled=localStorage.getItem('kakariko-rom-fx')!=='muted';}catch{}
 const fxButton=ctl('',()=>{
  fxEnabled=!fxEnabled;effects?.setEnabled(fxEnabled);updateFx();
  try{localStorage.setItem('kakariko-rom-fx',fxEnabled?'on':'muted');}catch{}
 });
 function updateFx(){fxButton.textContent=fxEnabled?'Effects on':'Effects muted';fxButton.setAttribute('aria-pressed',String(fxEnabled));}
 fxButton.setAttribute('aria-label','Toggle game sound effects');updateFx();d.insertBefore(fxButton,d.lastChild);
 const bytes=async file=>{const r=await fetch('./rom-audio/'+file);if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();};
 async function audioReady(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return false;
  if(!audio){audio=new Audio();effects=makeRomEffects(audio,GAME_EFFECTS,bytes);effects.setEnabled(fxEnabled);void effects.preload();}
  if(audio.state!=='running')await audio.resume();
  return true;
 }
 document.addEventListener('link-action-cue',e=>effects?.play(e.detail));
 const label=(s=player?.status())=>{
  const name=cueById.get(s?.played||s?.wanted)?.name??'Game ambience';
  const title=s?.error||((s?.loading?'Loading ':'')+name);
  const text=s?.enabled?'Music on':armed?'Music off':'Music muted';
  if(toggle.textContent!==text){toggle.textContent=text;toggle.setAttribute('aria-pressed',String(!!s?.enabled));}
  if(toggle.title!==title)toggle.title=title;
  if(plain.textContent!==title)plain.textContent=title;
 };
 function markCue(force=false){
  const {area,door}=conn.musicLocation();
  const wanted=manual===null?romRouteCue(SNES_MUSIC,area,door):{id:manual,level:1};
  const key=wanted.id+':'+wanted.level,now=performance.now();
  if(pendingKey!==key){pendingKey=key;pendingSince=now;}
  if(force||now-pendingSince>130)player?.choose(wanted.id,wanted.level,force&&manual!==null);
 }
 async function start(){
  if(busy||player?.status().enabled)return;
  busy=true;armed=true;
  try{
   if(!await audioReady()){toggle.disabled=true;return;}
   if(!player)player=makeRomPlayer(audio,SNES_MUSIC.tracks,bytes,label);
   markCue(true);
   if(await player.play()){try{localStorage.setItem('kakariko-rom-music','on');}catch{}}
  }catch{plain.textContent='Tap Music again to start sound.';}
  finally{busy=false;label();}
 }
 toggle.onclick=()=>{
  if(player?.status().enabled){
   if(player.status().error){const wanted=player.status().wanted;player.choose(wanted,1,true);return;}
   armed=false;player.mute();try{localStorage.setItem('kakariko-rom-music','muted');}catch{}label();
  }else void start();
 };
 browse.onclick=()=>{clearCameraInput();d.showModal();};
 function unlock(e){
  if(!e.isTrusted||e.repeat||e.button>0)return;
  if(armed&&!busy&&!player?.status().enabled&&!toggle.contains(e.target))void start();
  else if(audio?.state!=='running')void audioReady().catch(()=>{});
 }
 window.addEventListener('pointerup',unlock,true);window.addEventListener('keydown',unlock,true);
 const timer=setInterval(()=>markCue(),200);
 window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(timer);if(player)player.dispose();else void audio?.close();}});
 label();
})();
