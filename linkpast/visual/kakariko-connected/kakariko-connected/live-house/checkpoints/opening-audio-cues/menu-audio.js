/* SNES events used with modern Player Select graphics. No raw ROM runs in this page. */
(() => {
 const files={cursor:'menu-cursor.opus',letter:'menu-letter.opus',confirm:'menu-confirm.opus',
  blocked:'menu-blocked.opus',erase:'menu-erase.opus',theme:'track-11.opus'};
 const pref={music:'kakariko-rom-music',effects:'kakariko-rom-fx'};
 function create(ctx,bytes,changed=()=>{},storage,now=performance.now.bind(performance)){
  const cache=new Map(),bus=ctx.createGain(),fx=ctx.createGain();
  bus.gain.value=0;fx.gain.value=.76;
  bus.connect(ctx.destination);fx.connect(ctx.destination);
  let music=true,effects=true,theme=null,working=false,leaving=false,lastFx=null,transition=null;
  try{music=storage?.getItem(pref.music)!=='muted';effects=storage?.getItem(pref.effects)!=='muted';}catch{}
  const state=()=>({music,effects,playing:!!theme&&ctx.state==='running'&&music,ready:ctx.state==='running',leaving});
  const change=()=>changed(state());
  const set=(key,value)=>{try{storage?.setItem(pref[key],value?'on':'muted');}catch{}};
  const load=id=>{
   if(!cache.has(id))cache.set(id,Promise.resolve().then(()=>bytes(files[id])).then(a=>ctx.decodeAudioData(a)).catch(()=>{cache.delete(id);return null;}));
   return cache.get(id);
  };
  function musicGain(value,seconds=.13){
   const t=ctx.currentTime;
   if(bus.gain.cancelAndHoldAtTime)bus.gain.cancelAndHoldAtTime(t);
   else{bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);}
   bus.gain.linearRampToValueAtTime(value,t+seconds);
  }
  async function startTheme(){
   if(!music||leaving||theme||working||ctx.state!=='running')return;
   working=true;
   try{
    const b=await load('theme');
    if(!b||!music||leaving||theme||ctx.state!=='running')return;
    theme=ctx.createBufferSource();theme.buffer=b;theme.loop=true;
    theme.loopStart=.02271875;theme.loopEnd=Math.min(b.duration,23.8531875);
    theme.connect(bus);musicGain(.57,.25);theme.start();
   }finally{working=false;change();}
  }
  function enable(){
   if(leaving)return Promise.resolve(false);
   if(ctx.state==='running'){void startTheme();return Promise.resolve(true);}
   // Call resume directly from a trusted interaction; never wait on a network operation first.
   return ctx.resume().then(()=>{void startTheme();change();return ctx.state==='running';}).catch(()=>false);
  }
  async function play(id,{exit=false}={}){
   if(!Object.hasOwn(files,id)||id==='theme'||!effects||(leaving&&!exit))return false;
   const issued=now();
   const woke=enable();
   const b=await load(id);
   if(!await woke||!b||!effects||(leaving&&!exit)||now()-issued>290)return false;
   const src=ctx.createBufferSource();src.buffer=b;src.connect(fx);
   // Both native one-shot ports are monophonic. A new sound replaces the
   // active sound on its own port without interrupting the other.
   const port=id==='cursor'||id==='erase'?3:2;
   const old=active.get(port);if(old)try{old.stop();}catch{}
   active.set(port,src);lastFx=id;change();
   src.onended=()=>{if(active.get(port)===src)active.delete(port);src.disconnect();};
   src.start();return true;
  }
  const active=new Map();
  ctx.addEventListener?.('statechange',()=>{void startTheme();change();});
  return {
   state, lastEffect:()=>lastFx,
   warm:()=>Promise.all(Object.keys(files).map(load)),
   enable,
   play,
   toggleMusic(){
    music=!music;set('music',music);
    if(theme)musicGain(music?.57:0);
    if(music)void enable();
    change();
   },
   toggleEffects(){
    effects=!effects;set('effects',effects);
    fx.gain.value=effects?.76:0;if(effects)void enable();change();
   },
   leave(navigate){
    if(transition!==null||leaving)return;
    const wait=ctx.state==='running'&&(music||effects);
    if(!wait){leaving=true;navigate();return;}
    void play('confirm',{exit:true});leaving=true;musicGain(0,.18);change();
    transition=setTimeout(()=>{transition=null;navigate();},190);
   },
   dispose(){
    if(transition!==null)clearTimeout(transition);transition=null;leaving=true;
    void ctx.close?.();
   }
  };
 }
 globalThis.ZeldaMenuAudio={create,files,pref};
})();
