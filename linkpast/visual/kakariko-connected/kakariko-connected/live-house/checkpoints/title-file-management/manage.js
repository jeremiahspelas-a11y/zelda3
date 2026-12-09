/* The selector and the confirmation are separate, and Cancel starts with
   focus in the final step. Writes occur only from the named confirmation. */
globalThis.setupFileManager=({kit,store,render,announce})=>{
 const $=id=>document.getElementById(id);
 const modal=$('manage-files'),title=$('manage-title'),body=$('manage-body'),choices=$('manage-options'),
  error=$('manage-error'),cancel=$('manage-cancel'),commit=$('manage-commit');
 let source=null,destination=null,fromButton=null,kind='';
 const rows=()=>['1','2','3'].map(i=>kit.read(store,i));
 const empty=()=>rows().filter(r=>r.ok&&r.empty);
 function add(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;choices.append(b);
 }
 function step(heading,prompt){
  title.textContent=heading;body.textContent=prompt;
  choices.replaceChildren();error.textContent='';commit.hidden=true;commit.onclick=null;
 }
 function confirmAction(heading,prompt,label,run){
  step(heading,prompt);commit.textContent=label;commit.className=kind==='erase'?'danger':'primary';commit.hidden=false;
  cancel.focus();
  commit.onclick=()=>{
   const result=run();
   if(!result.ok){error.textContent=result.reason;return;}
   const message=kind==='erase'?('File '+result.id+' was erased.'):('Copied '+result.name+' into file '+result.id+'.');
   modal.close();render();announce(message);
  };
 }
 function promptWhere(){
  step('Copy Player','Choose an empty destination for '+source.name+'. The original will stay as it is.');
  const available=empty();
  for(const f of available)add('File '+f.id+' · Empty',()=>{
   destination=f.id;
   confirmAction('Copy to file '+destination+'?',
    'Copy '+source.name+' and its saved progress from file '+source.id+' to empty file '+destination+'.',
    'Copy to file '+destination,()=>kit.copy(store,source,destination));
  });
  if(!available.length)body.textContent='There is no empty destination. Nothing will be overwritten.';
  (choices.firstElementChild??cancel).focus();
 }
 function open(how,e){
  kind=how;fromButton=e.currentTarget;source=null;destination=null;
  step(kind==='copy'?'Copy Player':'Erase Player',kind==='copy'?'Which file do you want to copy?':'Which file do you want to erase?');
  const filled=rows().filter(r=>r.ok&&!r.empty);
  if(!filled.length){body.textContent='No registered files are available. Your previous adventure is not affected.';}
  else if(kind==='copy'&&!empty().length){body.textContent='There is no empty destination. Nothing will be overwritten.';}
  else for(const f of filled)add('File '+f.id+' · '+f.name,()=>{
   source=f;
   if(kind==='copy')promptWhere();
   else confirmAction('Erase '+source.name+'?',
    'This removes the player and saved progress from file '+source.id+' on this device. It can’t be undone here. Other files and your existing adventure stay unchanged.',
    'Erase file '+source.id,()=>kit.erase(store,source));
  });
  modal.showModal();(choices.firstElementChild??cancel).focus();
 }
 $('copy-player').onclick=e=>open('copy',e);
 $('erase-player').onclick=e=>open('erase',e);
 cancel.onclick=()=>modal.close();
 modal.addEventListener('close',()=>{source=null;destination=null;fromButton?.focus();});
};
