/* Original SNES captures; distinct cues crossfade without restarting same-cue rooms. */
function romRouteCue(manifest, area, entrance) {
 const outdoors=manifest.outdoors[area]??7;
 const indoor=entrance==null?255:manifest.entrances[entrance]??255;
 if(indoor===242)return {id:outdoors,level:.72};
 if(indoor===240||indoor===0)return {id:0,level:1};
 if(indoor>=1&&indoor<=34)return {id:indoor,level:1};
 return {id:outdoors,level:1};
}
function makeRomPlayer(ctx, tracks, loadBytes, update=()=>{}) {
 const master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 const cache=new Map(), inflight=new Map(), trackList=new Map(tracks.map(t=>[t.id,t]));
 let current=null, wanted=null, enabled=false, token=0, error='', loading=0, disposed=false;
 const state=()=>({enabled,played:current?.id??0,wanted:wanted?.id??0,loading,error,context:ctx.state});
 const ramp=(gain,v,t,d)=>{if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);else{gain.cancelScheduledValues(t);gain.setValueAtTime(gain.value,t);}gain.linearRampToValueAtTime(v,t+d);};
 const bufferFor=async id=>{
  if(cache.has(id)){const get=cache.get(id);cache.delete(id);cache.set(id,get);return get;}
  if(inflight.has(id))return inflight.get(id);
  const job=(async()=>{const b=await ctx.decodeAudioData(await loadBytes(trackList.get(id).file));cache.set(id,b);while(cache.size>3)cache.delete(cache.keys().next().value);return b;})();
  inflight.set(id,job);try{return await job;}finally{inflight.delete(id);}
 };
 const retire=(voice,t,d)=>{ramp(voice.gain.gain,0,t,d);try{voice.src.stop(t+d+.03);}catch{} };
 const act=async (force=false)=>{
  const choice=wanted;
  if(!choice||!enabled||disposed)return;
  if(!force&&current?.id===choice.id){if(loading){token++;loading=0;}ramp(current.gain.gain,choice.level,ctx.currentTime,.42);update(state());return;}
  if(!force&&loading===choice.id)return;
  const k=++token;error='';
  if(!choice.id){if(current)retire(current,ctx.currentTime,.65);current=null;loading=0;update(state());return;}
  if(!trackList.get(choice.id)?.file){error='This ROM cue is silent';update(state());return;}
  loading=choice.id;update(state());
  try{
   const b=await bufferFor(choice.id);
   if(k!==token||disposed||!enabled)return;
   const t=ctx.currentTime+.014,d=current?1.12:.10,track=trackList.get(choice.id);
   const src=ctx.createBufferSource(),gain=ctx.createGain();gain.gain.value=0;src.buffer=b;
   if(Number.isFinite(track.loopStart)&&track.loopEnd-track.loopStart>.3){
    src.loop=true;src.loopStart=track.loopStart;src.loopEnd=Math.min(b.duration,track.loopEnd);
   }
   src.connect(gain);gain.connect(master);ramp(gain.gain,wanted.level,t,d);
   const old=current;current={id:choice.id,src,gain};
   src.onended=()=>{src.disconnect();gain.disconnect();};
   src.start(t);
   if(old)retire(old,t,d);
  }catch(e){if(k===token)error='ROM music could not load; tap Music to retry';}
  finally{if(k===token){loading=0;update(state());}}
 };
 return {
  status:state,
  choose(id,level=1,force=false){
   if(!force&&wanted?.id===id&&wanted?.level===level)return;
   wanted={id,level};void act(force);
  },
  async play(){
   if(disposed)return false;
   await ctx.resume();
   if(disposed||ctx.state!=='running')return false;
   enabled=true;ramp(master.gain,.72,ctx.currentTime,.16);void act(false);update(state());return true;
  },
  mute(){enabled=false;token++;loading=0;ramp(master.gain,0,ctx.currentTime,.16);update(state());},
  dispose(){disposed=true;token++;if(current)retire(current,ctx.currentTime,.01);current=null;cache.clear();void ctx.close?.();}
 };
}
