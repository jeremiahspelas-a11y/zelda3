// Keep effects off the music bus: muting or changing the score never restarts them.
function makeRomEffects(ctx,cues,loadBytes){
 const cached=new Map(),pending=new Map(),gain=ctx.createGain();gain.gain.value=.62;gain.connect(ctx.destination);
 let enabled=true;
 function load(name){
  if(cached.has(name))return Promise.resolve(cached.get(name));
  if(pending.has(name))return pending.get(name);
  const p=Promise.resolve().then(()=>loadBytes(cues[name].file)).then(b=>ctx.decodeAudioData(b)).then(a=>cached.set(name,a)).catch(()=>{}).finally(()=>pending.delete(name));
  pending.set(name,p);return p;
 }
 return {
  preload(){return Promise.all(Object.keys(cues).map(load));},
  enabled(){return enabled;},
  setEnabled(next){enabled=next;gain.gain.value=enabled?.62:0;},
  play(name){
   if(!enabled||!Object.hasOwn(cues,name)||ctx.state!=='running')return false;
   const b=cached.get(name);
   if(!b){void load(name);return false;}
   const src=ctx.createBufferSource();src.buffer=b;src.connect(gain);src.onended=()=>src.disconnect();src.start();return true;
  },
 };
}
