/* Adaptive score UI. The game starts silent until an actual browser gesture. */
(()=>{
 const audioName='kakariko-music', bar=document.getElementById('bar');
 if(!bar)return;
 const button=document.createElement('button');
 button.type='button';button.className='conn-main';button.id='kakariko-music';
 button.setAttribute('aria-label','Toggle music');bar.append(button);
 let score=null,zone='',armed=true,requested=false,attempt=0;
 const label=()=>{const on=score?.snapshot().playing===true,status=on?'Music on':(armed?'Music off':'Music muted');if(button.textContent!==status){button.textContent=status;button.setAttribute('aria-pressed',String(on));}};
 try{armed=localStorage.getItem(audioName)!=='muted';}catch{}
 const save=()=>{try{localStorage.setItem(audioName,armed?'on':'muted');}catch{}};
 const adapt=()=>{
  const {x,z}=walker,inside=conn.indoors()||!!nativeHouse.inside(walker);
  const next=kakarikoMusicZone(conn.musicArea(),inside,kakarikoAtLake(x,z,QUARRY));
  if(zone!==next){zone=next;score?.setZone(zone);button.title='Original adaptive score · '+zone;}
 };
 async function start(){
  if(requested)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){button.disabled=true;button.textContent='No audio';return;}
  const ticket=++attempt;requested=true;
  try{
   if(!score){score=createKakarikoScore(new Audio());if(zone)score.setZone(zone);}
   const ok=await score.play();
   if(ok&&ticket===attempt){armed=true;save();}
  }catch(e){console.warn('Music could not start',e);}
  finally{if(ticket===attempt){requested=false;label();}}
 }
 button.onclick=()=>{
  if(score?.snapshot().playing||requested){
   attempt++;requested=false;armed=false;score?.mute();save();label();return;
  }
  armed=true;start();
 };
 function unlock(e){
  if(!e.isTrusted||!armed||requested||score?.snapshot().playing||button.contains(e.target))return;
  // Tap-up is a transient user activation for touchscreen browsers.
  if(e.type==='keydown'&&e.repeat)return;
  if(e.type==='pointerup'&&e.button>0)return;
  start();
 }
 window.addEventListener('pointerup',unlock,true);
 window.addEventListener('keydown',unlock,true);
 window.addEventListener('pageshow',label);
 const regionTimer=setInterval(()=>{adapt();if(score)label();},330);
 window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(regionTimer);score?.dispose();}});
 window.kakarikoSoundtrack=()=>score?.snapshot()??{zone,playing:false,contextState:'locked'};
 adapt();label();
})();
