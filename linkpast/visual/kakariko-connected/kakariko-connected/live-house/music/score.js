// An original eight-bar acoustic-synth score. All stems share one transport.
function createKakarikoScore(ctx, timers=globalThis){
 const beat=60/92,bar=4*beat,lookahead=.34;
 const form=[
  [50,[62,66,69],[74,76,81,78]], // D
  [47,[62,66,69],[76,74,69,71]], // Bm7
  [43,[59,62,67],[74,79,76,74]], // G
  [45,[61,64,69],[73,76,74,69]], // A
  [52,[59,67,71],[71,76,79,78]], // Em
  [47,[62,66,71],[74,78,81,78]], // Bm
  [43,[62,67,71],[79,74,71,74]], // G
  [45,[62,64,69],[76,74,69,73]], // Asus → D
 ];
 const mix={
  village:[1,.84,0,0,0],lake:[1,0,.96,0,0],woods:[1,0,0,.84,0],
  fields:[1,.18,.20,.47,0],interior:[.68,0,0,0,.94]
 };
 const master=ctx.createGain(),filter=ctx.createBiquadFilter();
 master.gain.value=0;filter.type='lowpass';filter.frequency.value=3900;
 master.connect(filter);filter.connect(ctx.destination);
 const buses=Array.from({length:5},()=>{
  const node=ctx.createGain();node.gain.value=0;node.connect(master);
  return {node,from:0,to:0,since:0};
 });
 let muted=true, zone='village',step=0,epoch=null,timer=null,disposed=false,generation=0,goal=0;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const point=(b,t)=>b.to+(b.from-b.to)*Math.exp(-Math.max(0,t-b.since)/.43);
 function zoneTo(next){
  if(!(next in mix)||next===zone)return;
  zone=next;
  if(epoch!==null)applyMix();
 }
 function applyMix(){
  const t=ctx.currentTime;
  for(let i=0;i<buses.length;i++){
   const b=buses[i],p=b.node.gain;
   b.from=point(b,t);b.to=mix[zone][i];b.since=t;
   p.cancelScheduledValues(t);p.setValueAtTime(b.from,t);p.setTargetAtTime(b.to,t,.43);
  }
  const hz=filter.frequency;
  if(hz.cancelAndHoldAtTime)hz.cancelAndHoldAtTime(t);else hz.cancelScheduledValues(t);
  hz.setTargetAtTime(zone==='interior'?1580:3900,t,.40);
 }
 function volume(value){
  const t=ctx.currentTime,p=master.gain;
  if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else p.cancelScheduledValues(t);
  p.setTargetAtTime(value,t,.09);goal=value;
 }
 function note(bus,t,pitch,length,amp,type='sine',attack=.026){
  if(point(buses[bus],t)<.004&&buses[bus].to<.004)return;
  const osc=ctx.createOscillator(),gain=ctx.createGain(),end=t+length;
  osc.type=type;osc.frequency.value=440*2**((pitch-69)/12);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.linearRampToValueAtTime(amp,t+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,end);
  osc.connect(gain);gain.connect(buses[bus].node);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
  osc.start(t);osc.stop(end+.018);
 }
 function emit(t,n){
  const [bass,chord,air]=form[Math.floor(n/8)%form.length],p=n%8,b=beat;
  if(p===0)note(0,t,bass,b*3.93,.132,'triangle',.18);
  if(p===0||p===4)note(0,t,chord[p?2:0],b*1.84,.060,'sine',.12);
  if(p===1||p===3||p===6)note(1,t,air[p===1?0:p===3?1:3],b*(p===6?1.45:.8),.113,'triangle',.012);
  if(p===2||p===5)note(1,t,chord[p===2?1:2],b*.69,.049,'sine',.01);
  if([0,2,3,5,7].includes(p))note(2,t,p===5?air[2]:chord[[0,0,1,2,0,0,0,1][p]]+12,b*1.37,p===0?.088:.070,'sine',.013);
  if(p===0||p===5)note(3,t,air[p===0?0:3],b*(p===0?2.26:1.08),.098,'sine',.11);
  if(p===2||p===6)note(3,t,chord[p===2?1:2]+12,b*.66,.058,'triangle',.025);
  if(p===0||p===4)note(4,t,chord[p===0?0:2],b*1.8,.097,'sine',.052);
  if(p===3||p===7)note(4,t,chord[p===3?1:0]-12,b*.54,.069,'triangle',.038);
 }
 function pump(){
  if(disposed||ctx.state!=='running'||epoch===null)return;
  const now=ctx.currentTime;
  // On background/OS silence, skip missed notes instead of burst-playing them.
  if(epoch+step*beat/2<now-.012)step=Math.max(step,Math.ceil((now+.012-epoch)/(beat/2)));
  for(;epoch+step*beat/2<=now+lookahead;step++){
   if(!muted)emit(epoch+step*beat/2,step);
  }
 }
 async function play(){
  if(disposed)return false;
  const ticket=++generation;
  try{if(ctx.state!=='running')await ctx.resume();}catch{return false;}
  if(ticket!==generation||ctx.state!=='running')return false;
  muted=false;
  if(epoch===null){epoch=ctx.currentTime+.08;applyMix();}
  volume(.54);
  if(timer===null)timer=timers.setInterval(pump,95);
  pump();return true;
 }
 function mute(){
  generation++;muted=true;
  if(goal)volume(0);
  if(timer!==null){timers.clearInterval(timer);timer=null;}
 }
 return {
  setZone:zoneTo,play,mute,pump,
  snapshot:()=>({zone,playing:!muted&&ctx.state==='running',contextState:ctx.state,step,epoch,beat,targetGains:buses.map(b=>b.to)}),
  dispose(){mute();disposed=true;master.disconnect();filter.disconnect();}
 };
}

function kakarikoMusicZone(area,inside,nearLake=false){
 if(inside)return 'interior';
 if(nearLake||area===18)return 'lake';
 if(area===16||area===17||area===26)return 'woods';
 if(area===34||area===40||area===41)return 'fields';
 return 'village';
}

function kakarikoAtLake(x,z,rows){
 if(!rows?.length||x<rows.reduce((lo,p)=>Math.min(lo,p[1]),Infinity)-4.2||x>45)return false;
 const a=rows[0],b=rows.at(-1),tz=Math.max(a[0],Math.min(b[0],z));
 if(Math.abs(z-tz)>4.2)return false;
 let i=1;
 for(;i<rows.length-1&&rows[i][0]<tz;i++);
 const p=rows[i-1],q=rows[i],u=(tz-p[0])/(q[0]-p[0]||1);
 const lo=p[1]+(q[1]-p[1])*u,hi=p[3]+(q[3]-p[3])*u;
 return Math.hypot(Math.max(lo-x,0,x-hi),z-tz)<4.2;
}
