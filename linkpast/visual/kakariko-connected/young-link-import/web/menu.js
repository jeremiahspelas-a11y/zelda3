let ocarinaActor=null,ocarinaState='waiting',loadYoungLink;
window.linkRigVerification={state:ocarinaState};
const ocarinaReadout=document.createElement('span');
{
 const b=document.createElement('button');b.className='conn-main';b.id='oot-menu';b.textContent='Young Link animations';$('bar').append(b);
 const d=document.createElement('dialog');d.className='conn-guide';d.setAttribute('aria-label','Young Link animation library');
 const h=document.createElement('h2');h.textContent='Young Link animations';
 const note=document.createElement('p');note.textContent='Original rig and clips. Pick a clip to preview it, or use Play controls to go back to movement animations.';
 const select=document.createElement('select');select.setAttribute('aria-label','Original animation clip');select.style.cssText='max-width:100%;min-height:46px;color:#faf1dc;background:#23392b;border:1px solid #a8ae86;border-radius:7px';
 const step=document.createElement('button');step.textContent='Preview clip';
 const again=document.createElement('button');again.textContent='Play controls';
 const close=document.createElement('button');close.textContent='Close';
 const current=document.createElement('p');current.textContent='Current clip: ';current.append(ocarinaReadout);
 d.append(h,note,select,current,step,again,close);document.body.append(d);
 b.onclick=()=>{if(ocarinaActor){clearCameraInput();d.showModal();}else if(ocarinaState==='failed'){ocarinaState='waiting';loadYoungLink();}else loadYoungLink();};
 step.onclick=()=>{ocarinaActor?.preview(select.value);d.close();};
 again.onclick=()=>{ocarinaActor?.preview('');d.close();};close.onclick=()=>d.close();
 loadYoungLink=()=>{
 if(ocarinaState!=='waiting')return;
 ocarinaState='loading';window.linkRigVerification={state:ocarinaState};b.textContent='Loading Young Link…';b.disabled=true;
 import('./young/actor.js').then(m=>m.importYoungLink(gl,p,attr,bindMain)).then(a=>{
  ocarinaActor=a;touchActor=a;ocarinaState='ready';window.linkRigVerification={state:ocarinaState,...a.stats};
  const find=(k)=>a.animations.find(n=>n.endsWith(k));
  const favorites=[['Idle','_normal_wait_free'],['Walk','_normal_walk_free'],['Run','_normal_run_free'],['Roll','_normal_landing_roll_free'],['Sword swing','_fighter_normal_kiru'],['Guard','_fighter_normal_defense_wait']];
  const add=(label,value)=>{const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);};
  favorites.forEach(([label,k])=>{const n=find(k);if(n)add(label,n);});
  for(const n of a.animations)if(!favorites.some(x=>n===find(x[1])))add(n.replace('gPlayerAnim_',''),n);
  b.textContent='Young Link · '+a.animations.length+' clips';b.disabled=false;dirty=true;
 }).catch(e=>{ocarinaState='failed';window.linkRigVerification={state:ocarinaState};b.textContent='Retry Young Link';b.title='Young Link could not load. Tap to retry.';b.disabled=false;console.error(e);});
 };
}
