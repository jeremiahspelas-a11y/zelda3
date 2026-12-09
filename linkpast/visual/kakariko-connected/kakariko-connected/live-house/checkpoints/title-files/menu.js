(() => {
 const kit=globalThis.ZeldaPlayerFiles,$=id=>document.getElementById(id),sem=(tag,txt)=>{
  const a=document.createElement(tag);
  a.textContent=txt;
  return a;
 };
 const files=$('files'),panel=$('register'),form=$('new-file'),name=$('name'),err=$('name-error'),msg=$('menu-error');
 let wanted=null,store;
 try{store=window.localStorage;}catch{}
 if(new URLSearchParams(location.search).get('notice')==='choose')msg.textContent='Choose a registered file to start.';
 function launch(id){location.assign(kit.gamePath(id));}
 function render(){
  files.replaceChildren();
  for(const i of ['1','2','3']){
   const d=kit.describe(store,i),b=sem('button','');b.className='slot';b.id='slot-'+i;b.type='button';
   const n=sem('span',i);n.className='n';
   const label=sem('span','');
   const heading=d.ok?(d.empty?'Empty file':d.name):'File unavailable';
   const son=d.ok?(d.empty?'Register a name':d.gear?'Castle cellar reached':d.lamp?'Lamp collected':'Link’s house'):d.reason;
   label.append(sem('strong',heading),sem('small',son));
   const tag=sem('span',d.ok?(d.empty?'New game':'Continue'):'Unavailable');tag.className='pin';tag.setAttribute('aria-hidden','true');
   b.setAttribute('aria-label','File '+i+', '+heading+', '+tag.textContent);
   b.append(n,label,tag);files.append(b);
   b.onclick=()=>{
    const now=kit.read(store,i);
    if(!now.ok){msg.textContent=now.reason;return;}
    if(!now.empty){launch(i);return;}
    wanted=i;name.value='';err.textContent='';$('register-title').textContent='Register your name · File '+i;
    panel.showModal();name.focus({preventScroll:true});
   };
  }
 }
 for(const k of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
  const b=sem('button',k);b.type='button';b.onclick=()=>{
   if(name.value.length<6)name.value+=k;
   err.textContent='';
  };$('letters').append(b);
 }
 const back=sem('button','⌫');back.type='button';back.setAttribute('aria-label','Backspace');back.onclick=()=>{name.value=name.value.slice(0,-1);};$('letters').append(back);
 const gap=sem('button','Space');gap.type='button';gap.onclick=()=>{if(name.value.length&&name.value.length<6)name.value+=' ';};$('letters').append(gap);
 $('cancel').onclick=()=>panel.close();
 panel.addEventListener('close',()=>{if(wanted)$('slot-'+wanted)?.focus();wanted=null;});
 form.onsubmit=e=>{
  e.preventDefault();
  if(!wanted)return;
  const result=kit.register(store,wanted,name.value);
  if(!result.ok){err.textContent=result.reason;return;}
  launch(result.id);
 };
 const music=$('music'),sound=$('sound');
 function indicate(){
  sound.setAttribute('aria-pressed',String(!music.paused));
  sound.textContent=music.paused?'Music off':'Music on';
 }
 music.volume=.57;
 for(const e of ['play','pause','error'])music.addEventListener(e,indicate);
 sound.onclick=()=>{
  if(!music.paused){music.pause();return;}
  music.play().catch(()=>{msg.textContent='The original file-select music could not play here.';indicate();});
 };
 render();
})();
