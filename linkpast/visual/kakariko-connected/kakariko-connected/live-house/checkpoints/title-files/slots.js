/* Three title-menu registrations. No dependency, installable in the
   player picker and the adventure. Never migrate/overwrite the old save. */
((root)=>{
 const prefix='kakariko.player-file.v1.',
   number=x=>/^[123]$/.test(String(x??''))?String(x):null;
 const limited=x=>String(x??'').trim();
 const nameValid=x=>/^[a-z\d][a-z\d -]{0,5}$/i.test(x);
 const invalid=(kind,msg)=>({ok:false,kind,reason:msg});
 function read(store,i){
  const id=number(i);if(!id)return invalid('slot','Choose one of the three files.');
  try{
   const raw=store.getItem(prefix+id);
   if(raw===null)return {ok:true,id,empty:true};
   const data=JSON.parse(raw);
   if(data?.v!==1||data.id!==id||typeof data.name!=='string'||!nameValid(data.name)||limited(data.name)!==data.name)
    return invalid('bad-data','This file cannot be read. Nothing was changed.');
   return {ok:true,id,empty:false,name:data.name};
  }catch(e){return invalid('storage','Player files are unavailable in this browser.')}
 }
 function register(store,i,value){
  const id=number(i),name=limited(value);
  if(!id)return invalid('slot','Choose one of the three files.');
  if(!nameValid(name))return invalid('name','Use 1–6 letters, numbers, spaces or hyphens.');
  const old=read(store,id);if(!old.ok)return old;
  if(!old.empty)return invalid('occupied','There is already a player in this file.');
  try{store.setItem(prefix+id,JSON.stringify({v:1,id,name}));}
  catch(e){return invalid('storage','Could not save the file. Nothing was opened.');}
  return {ok:true,id,empty:false,name};
 }
 function key(base,id){const s=number(id);return s?base+'.slot.'+s:base;}
 function describe(store,i){
  const res=read(store,i);if(!res.ok||res.empty)return res;
  try{
   const game=JSON.parse(store.getItem(key('kakariko.opening.v1',res.id))??'null');
   return {...res,started:game?.v===1&&game.world==='light',gear:game?.fighterKit===true,lamp:game?.lamp===true};
  }catch{return res;}
 }
 function gamePath(id){
  const slot=number(id);
  return '/connected-village/?play=light-world&start=prologue'+(slot?'&slot='+slot:'');
 }
 root.ZeldaPlayerFiles=Object.freeze({number,nameValid,read,register,describe,key,gamePath});
})(globalThis);
