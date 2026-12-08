// Pure render director: game state owns movement/hits; clip selection cannot damage Link.
const KNIFE_POSES={
 idle:['Idle',1], patrol:['Walking',.96], rush:['Running',1.10], alert:['Alert',1],
 contact:['Alert',1], hurt:['Alert',1], defeat:['Idle',1],
};
const KNIFE_BLEND={idle:.19,patrol:.16,rush:.15,alert:.10,contact:.10,hurt:.08,defeat:.1};
const knifeEase=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
export function makeKnifeMotionDirector(){
 const states=new Map();
 return function sample(now,spot){
  const id=spot.index??0, mode=Object.hasOwn(KNIFE_POSES,spot.motion)?spot.motion:'idle';
  const [key,speed]=KNIFE_POSES[mode];
  let s=states.get(id);
  if(!s||now<s.last||now-s.last>1||(s.mode==='defeat'&&mode!=='defeat')){
   s={key,mode,last:now,at:now,clock:{[key]:0},from:null,mix:{[key]:1}};
   states.set(id,s);
  }
  const dt=Math.min(.1,Math.max(0,now-s.last));s.last=now;
  if(mode!==s.mode){
   s={...s,key,mode,at:now,from:{...s.mix}};
   s.clock[key]??=0;states.set(id,s);
  }
  const u=knifeEase((now-s.at)/KNIFE_BLEND[mode]);
  s.mix={};
  if(s.from&&u<1)for(const clip of Object.keys(s.from))s.mix[clip]=s.from[clip]*(1-u);
  s.mix[key]=(s.mix[key]??0)+(s.from?u:1);
  for(const clip of Object.keys(s.mix)){
   if(s.mix[clip]<.005)delete s.mix[clip];
   else s.clock[clip]=(s.clock[clip]??0)+dt*(clip===key?speed:1);
  }
  const sum=Object.values(s.mix).reduce((a,b)=>a+b,0);
  const clips=Object.keys(s.mix).sort().map(name=>({name,time:s.clock[name],weight:s.mix[name]/sum}));
  const age=Math.max(0,now-s.at);
  const lean=mode==='hurt'?-Math.sin(Math.PI*Math.min(1,age/.24))*.24:
   mode==='contact'?Math.sin(Math.PI*Math.min(1,age/.20))*.12:mode==='rush'?.085*u:0;
  const fall=mode==='defeat'?Math.PI*.48*knifeEase(Math.max(age,(31-(spot.death??31))/60)/.41):0;
  return {mode,clips,lean,fall};
 };
}
