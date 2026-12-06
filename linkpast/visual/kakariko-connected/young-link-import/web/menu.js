let ocarinaActor=null,ocarinaState='waiting',loadYoungLink;
window.linkRigVerification={state:ocarinaState};
const ocarinaReadout=document.createElement('span');
{
 const b=document.createElement('button');b.className='conn-main';b.id='oot-menu';b.textContent='Young Link animations';$('bar').append(b);
 const d=document.createElement('dialog');d.className='conn-guide';d.setAttribute('aria-label','Young Link animation library');
 const h=document.createElement('h2');h.textContent='Young Link animations';
 const note=document.createElement('p');note.textContent='Original rig and clips. Pick a clip to preview it, or use Play controls to go back to movement animations.';
 const search=document.createElement('input');search.type='search';search.placeholder='Search: jump, swim, sword…';search.setAttribute('aria-label','Search original clips');
 search.style.cssText='width:100%;max-width:400px;min-height:46px;padding:8px 10px;margin:0 0 8px;color:#faf1dc;background:#23392b;border:1px solid #a8ae86;border-radius:7px;font:inherit';
 const results=document.createElement('p');results.setAttribute('role','status');
 const select=document.createElement('select');select.setAttribute('aria-label','Original animation clip');select.style.cssText='max-width:100%;min-height:46px;color:#faf1dc;background:#23392b;border:1px solid #a8ae86;border-radius:7px';
 const step=document.createElement('button');step.textContent='Preview clip';
 const again=document.createElement('button');again.textContent='Play controls';
 const close=document.createElement('button');close.textContent='Close';
 const current=document.createElement('p');current.textContent='Current clip: ';current.append(ocarinaReadout);
 d.append(h,note,search,select,results,current,step,again,close);document.body.append(d);
 b.onclick=()=>{if(ocarinaActor){clearCameraInput();d.showModal();}else if(ocarinaState==='failed'){ocarinaState='waiting';loadYoungLink();}else loadYoungLink();};
 step.onclick=()=>{ocarinaActor?.preview(select.value);d.close();};
 again.onclick=()=>{ocarinaActor?.preview('');d.close();};close.onclick=()=>d.close();
 loadYoungLink=()=>{
 if(ocarinaState!=='waiting')return;
 ocarinaState='loading';window.linkRigVerification={state:ocarinaState};b.textContent='Loading Young Link…';b.disabled=true;
 import('./young/actor.js').then(m=>m.importYoungLink(gl,p,attr,bindMain,LINK_PROFILE.height)).then(a=>{
  ocarinaActor=a;touchActor=a;ocarinaState='ready';window.linkRigVerification={state:ocarinaState,...a.stats};
  const find=(k)=>a.animations.find(n=>n.endsWith(k));
  const favorites=[['Idle','_normal_wait_free'],['Walk','_normal_walk_free'],['Run','_normal_run_free'],['Roll','_normal_landing_roll_free'],['Sword swing','_fighter_normal_kiru'],['Guard','_fighter_normal_defense_wait']];
  const fast=new Map(favorites.map(([label,key])=>[find(key),label]).filter(([n])=>n));
  const describe=n=>n.replace('gPlayerAnim_link_','');
  const group=n=>{
   const k=describe(n).toLowerCase();
   if(fast.has(n))return 'Quick picks';
   if(/swim|dive|water|drown/.test(k))return 'Water';
   if(/ladder|climb|hang|step|jump|fall|roll|run|walk|wait|turn/.test(k)&&!/(anchor|fighter|bow|defen|kiru)/.test(k))return 'Movement';
   if(/bow|slingshot|bomb|hook|ocarina|boomerang|carry|item|bottle|throw|magic/.test(k))return 'Items and abilities';
   if(/fighter|defen|kiru|sword|attack|damage|shield|anchor/.test(k))return 'Combat and reactions';
   return 'Interactions and scenes';
  };
  const all=[...fast.keys(),...a.animations.filter(n=>!fast.has(n))];
  const redraw=()=>{
   const previous=select.value, tokens=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
   const lists=new Map();let number=0;
   for(const n of all){
    const pretty=describe(n),label=fast.get(n)??pretty,tag=group(n);
    if(!tokens.every(t=>(label+' '+pretty+' '+tag).toLowerCase().includes(t)))continue;
    if(!lists.has(tag)){const g=document.createElement('optgroup');g.label=tag;lists.set(tag,g);}
    const opt=document.createElement('option');opt.value=n;opt.textContent=label;lists.get(tag).append(opt);number++;
   }
   select.replaceChildren(...lists.values());
   if([...select.options].some(o=>o.value===previous))select.value=previous;
   select.disabled=step.disabled=!number;
   results.textContent=number+' of '+a.animations.length+' original clips';
  };
  search.addEventListener('input',redraw);redraw();
  b.textContent='Young Link · '+a.animations.length+' clips';b.disabled=false;dirty=true;
 }).catch(e=>{ocarinaState='failed';window.linkRigVerification={state:ocarinaState};b.textContent='Retry Young Link';b.title='Young Link could not load. Tap to retry.';b.disabled=false;console.error(e);});
 };
}
