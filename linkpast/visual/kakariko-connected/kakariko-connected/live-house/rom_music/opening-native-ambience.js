// Native port 1 commands: 03 indoors, 01 in the pre-rescue outdoors.
// Keep one instance per command; never restart on viewport/door ticks.
function makeRomStorm(ctx,loadBytes){
 const url={indoor:'opening-indoor-rain.opus',outdoor:'opening-rain.opus',
  thunder:'opening-thunder.opus',message:'opening-message.opus',glyph:'opening-glyph.opus'};
 const cache=new Map(),loops=new Map();
 const out=ctx.createGain(),local=ctx.createGain(),weather=ctx.createGain();
 local.gain.value=.60;weather.gain.value=.63;
 out.connect(ctx.destination);local.connect(out);weather.connect(out);
 const get=k=>{
  if(!cache.has(k))cache.set(k,loadBytes(url[k]).then(b=>ctx.decodeAudioData(b)).catch(()=>{cache.delete(k);return null;}));
  return cache.get(k);
 };
 let hot=false,wanted=null,serial=0,lastShot=-Infinity,glyph=null;
 const fade=(gain,v,t,d)=>{
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
  else{gain.cancelScheduledValues(t);gain.setValueAtTime(gain.value,t);}
  gain.linearRampToValueAtTime(v,t+d);
 };
 function retire(key,when){
  const old=loops.get(key);if(!old)return;loops.delete(key);
  fade(old.gain.gain,0,when,.18);
  try{old.src.stop(when+.20);}catch{}
 }
 function want(next){
  if(next===wanted)return;
  wanted=next;
  const id=++serial,now=ctx.currentTime;
  if(!next){for(const k of loops.keys())retire(k,now);return;}
  void get(next).then(buf=>{
   if(!buf||id!==serial||!hot||ctx.state!=='running')return;
   const t=ctx.currentTime+.012;
   // Keep previous rain audible until the replacement has decoded.
   for(const k of loops.keys())if(k!==next)retire(k,t);
   if(loops.has(next))return;
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.loop=true;src.buffer=buf;gain.gain.value=0;src.connect(gain);gain.connect(weather);
   src.onended=()=>{src.disconnect();gain.disconnect();};
   loops.set(next,{src,gain});src.start(t);fade(gain.gain,1,t,.18);
  });
 }
 return {
  preload(){return Promise.all(Object.keys(url).map(get));},
  update({active,inside,enabled}){
   const nextHot=!!(active&&enabled&&ctx.state==='running');
   if(nextHot!==hot)fade(out.gain,Number(nextHot),ctx.currentTime,.07);
   hot=nextHot;want(hot?(inside?'indoor':'outdoor'):null);
  },
  play(k,delay=0){
   if(!hot||!['thunder','message','glyph'].includes(k))return;
   const issued=ctx.currentTime;
   if(k==='glyph'){
    if(issued-lastShot<.012)return;
    lastShot=issued;
   }
   void get(k).then(buf=>{
    if(!buf||!hot||ctx.state!=='running'||ctx.currentTime-issued>(k==='glyph'?.16:.8))return;
    const a=ctx.createBufferSource();a.buffer=buf;a.connect(k==='thunder'?weather:local);
    a.onended=()=>{if(glyph===a)glyph=null;a.disconnect();};
    const t=Math.max(ctx.currentTime,issued+delay);
    // Original glyphs use one SPC port/channel: a new syllable replaces the previous.
    if(k==='glyph'){if(glyph)try{glyph.stop(t);}catch{}glyph=a;}
    a.start(t);
   });
  }
 };
}

function nativeOpeningWeather(clock){
 const phase=((clock%256)+256)%256,cycle=Math.floor((clock-36)/256);
 return {phase,cycle,strikeAge:clock-(cycle*256+36),
  flash:(phase>=3&&phase<5)||(phase>=36&&phase<44)||(phase>=88&&phase<90)};
}

function nativeOpeningHasRain(room){
 return !room||((room.portal?.floor??0)>=0&&room.id!==2&&room.id!==18);
}
