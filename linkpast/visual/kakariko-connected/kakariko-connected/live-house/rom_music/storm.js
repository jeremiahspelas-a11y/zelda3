// Samples are captured from the original cartridge; room acoustics are
// adapted here so the same exterior source continues across the threshold.
function makeRomStorm(ctx,loadBytes){
 const url={rain:'opening-rain.opus',thunder:'opening-thunder.opus',message:'opening-message.opus',glyph:'opening-glyph.opus',door:'opening-door.opus'};
 const cache=new Map();
 const filter=ctx.createBiquadFilter(),gain=ctx.createGain(),local=ctx.createGain();
 filter.type='lowpass';filter.frequency.value=420;gain.gain.value=0;local.gain.value=.60;
 filter.connect(gain);gain.connect(ctx.destination);local.connect(ctx.destination);
 const get=k=>{
  if(!cache.has(k))cache.set(k,loadBytes(url[k]).then(b=>ctx.decodeAudioData(b)).catch(()=>null));
  return cache.get(k);
 };
 let rain=null,serial=0,hot=false;
 function shot(k,where){
  void get(k).then(buf=>{
   if(!buf||ctx.state!=='running'||!hot)return;
   const a=ctx.createBufferSource();a.buffer=buf;a.connect(where);a.onended=()=>a.disconnect();a.start();
  });
 }
 return {
  preload(){return Promise.all(Object.keys(url).map(get));},
  update({active,inside,door,enabled}){
   hot=!!(active&&enabled);
   if(!hot||ctx.state!=='running'){
    if(rain){rain.stop();rain.disconnect();rain=null;}
    serial++;return;
   }
   const now=ctx.currentTime;
   filter.frequency.setTargetAtTime(inside?440+door*1150:7200,now,.19);
   gain.gain.setTargetAtTime(inside?.17+door*.18:.63,now,.22);
   if(rain)return;
   const id=++serial;
   void get('rain').then(buf=>{
    if(!buf||id!==serial||!hot||rain||ctx.state!=='running')return;
    rain=ctx.createBufferSource();rain.loop=true;rain.buffer=buf;rain.connect(filter);rain.start();
   });
  },
  play(k){if(url[k])shot(k,k==='thunder'?filter:local);}
 };
}
