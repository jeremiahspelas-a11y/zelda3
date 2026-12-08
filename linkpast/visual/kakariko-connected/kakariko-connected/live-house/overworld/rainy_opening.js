// Opening commands decoded from the supplied ROM. Browser wall-clock is
// only the clock source; line commands and button stops use 60 Hz frames.
function romTextPlayback(tokens,waits){
 let rows=[''],row=0,i=0,letter=0,speed=0,nextTick=0,waiting=false,frames=0;
 const append=s=>rows[row]+=s;
 const show=()=>rows.join('\n');
 return {
  read(ms){
   frames=Math.floor(ms*60/1000);
   let fuse=2000;
   while(!waiting&&i<tokens.length&&nextTick<=frames&&fuse-->0){
    const item=tokens[i];
    if(item.text!==undefined){
     const str=Array.from(item.text);
     if(letter<str.length){append(str[letter++]);nextTick+=speed;continue;}
     letter=0;i++;continue;
    }
    const [cmd,arg]=item.command.split(' ');i++;
    if(cmd==='Speed')speed=Number(arg);
    else if(cmd==='Wait')nextTick+=waits[Number(arg)];
    else if(cmd==='Waitkey')waiting=true;
    else if(cmd==='Name')append('Link');
    else if(cmd==='...')append('…');
    else if(cmd==='Scroll'){
     if(rows.length>=3)rows.shift();
     rows.push('');row=rows.length-1;nextTick+=8;
    }
    else if(['1','2','3'].includes(cmd)){
     row=Number(cmd)-1;
     while(rows.length<=row)rows.push('');
    }
   }
   return {text:show(),waiting,done:i===tokens.length&&!waiting};
  },
  proceed(){
   if(!waiting)return false;
   waiting=false;nextTick=Math.max(frames,nextTick)+1;return true;
  }
 };
}
const openingWestMs=64*1000/60,openingSouthMs=224*1000/60;
function stormUnclePath(start,home,secondsMs){
 const d=Math.max(0,secondsMs);
 if(d<openingWestMs){
  const t=d/openingWestMs;
  return {...start,x:start.x+(home.x-start.x)*t,yaw:-Math.PI/2,moving:true,walkTime:d*.001,walkMix:openingSmooth(d/230),door:'stay'};
 }
 const t=Math.min(1,(d-openingWestMs)/openingSouthMs);
 const z=start.z+(home.front+.69-start.z)*t;
 return {...start,x:home.x,z,yaw:0,moving:t<1,walkTime:d*.001,walkMix:1,door:z>home.front+.36?'close':z>home.door-.86?'open':'stay'};
}
function makeStormOpening(reference,layout){
 const waits=reference.text_wait_frames_by_argument;
 let stage='begin',at=0,text=null,sample=null;
 const start=(id,now)=>{text=romTextPlayback(reference.messages[id],waits);at=now;sample=null;};
 return {
  get active(){return stage!=='play';},
  get stage(){return stage;},
  get cue(){return ['begin','zelda','wake'].includes(stage)?0:3;},
  advance(now){
   if(stage==='begin'){stage='zelda';start('1f',now);return 'begin';}
   if(stage==='zelda'||stage==='uncle'){
    if(sample?.waiting&&text.proceed()){sample=null;return 'text';}
    if(!sample?.done)return null;
    if(stage==='zelda'){stage='wake';at=now;}else{stage='departure';at=now;}
    return 'text';
   }
   if(stage==='ready'){stage='getup';at=now;return 'getup';}
   return null;
  },
  frame(now){
   let t=Math.max(0,now-at),base=sleepingLinkPose(layout,now),pose=base,label='',speaker='',body='';
   if(stage==='wake'&&t>=16*4*1000/60){stage='uncle';start('0d',now);t=0;}
   if(stage==='departure'&&t>=openingWestMs+openingSouthMs){stage='ready';at=now;t=0;}
   if(stage==='getup'&&t>=960){stage='play';pose=null;}
   if(stage==='begin')label='Begin';
   if(stage==='zelda'||stage==='uncle'){
    sample=text.read(t);body=sample.text;speaker=stage==='zelda'?'Zelda':'Uncle';
    if(sample.waiting||sample.done)label='Continue';
   }
   if(['wake','uncle','departure','ready','getup'].includes(stage)){
    const a=stage==='wake'?openingSmooth(t/(16*4*1000/60)):1;
    const up=stage==='getup'?openingSmooth(t/830):0;
    const sidestep=stage==='getup'?openingSmooth((t-170)/720):0;
    const hop=stage==='getup'?Math.sin(Math.PI*openingSmooth((t-420)/480))*.13:0;
    pose={...base,sleepEyes:a<.45,prop:a,rise:up,
          tilt:(-Math.PI*.50+.16*a)*(1-up),x:base.x+(layout.floor.x-base.x)*sidestep,
          y:base.y+.03*a+(layout.floor.y-base.y-.03)*up+hop,z:base.z+(layout.floor.z-base.z)*sidestep};
   }
   if(stage==='ready')label='Get out of bed';
   return {stage,pose,speaker,body,label,elapsed:t};
  }
 };
}
