/* Browser-local player files. An old registered slot uses the previous
   key intact. A new ID has a generation so a stale tab can never write
   into the next person who chooses the same numbered file. */
((root)=>{
 const prefix='kakariko.player-file.v1.',
   modes=Object.freeze({story:'kakariko.opening.v1',light:'kakariko.light-world.v1'}),
   number=x=>/^[123]$/.test(String(x??''))?String(x):null;
 const limited=x=>String(x??'').trim();
 const nameValid=x=>/^[a-z\d][a-z\d -]{0,5}$/i.test(x);
 const stampValid=x=>typeof x==='string'&&/^[a-z\d-]{12,72}$/i.test(x);
 const invalid=(kind,msg)=>({ok:false,kind,reason:msg});
 let count=0;
 function fresh(){
  return root.crypto?.randomUUID?.()??[Date.now().toString(36),(++count).toString(36),Math.random().toString(36).slice(2).padEnd(11,'0')].join('-');
 }
 function validGame(raw){
  if(typeof raw!=='string'||raw.length>514000)return false;
  try{
   const a=JSON.parse(raw);return a?.v===1&&a.world==='light'&&Number.isInteger(a.rupees)&&a.rupees>=0&&a.rupees<=999&&
    a.chests&&typeof a.chests==='object'&&!Array.isArray(a.chests);
  }catch{return false;}
 }
 function read(store,i){
  const id=number(i);if(!id)return invalid('slot','Choose one of the three files.');
  try{
   const raw=store.getItem(prefix+id);
   if(raw===null)return {ok:true,id,empty:true};
   const data=JSON.parse(raw);
   const fields=data?.initial;
   const validInitial=fields===undefined||(fields&&typeof fields==='object'&&!Array.isArray(fields)&&
      Object.entries(fields).every(([k,v])=>Object.hasOwn(modes,k)&&validGame(v)));
   if(data?.v!==1||data.id!==id||typeof data.name!=='string'||!nameValid(data.name)||limited(data.name)!==data.name||
      data.stamp!==undefined&&!stampValid(data.stamp)||!validInitial)
    return invalid('bad-data','This file cannot be read. Nothing was changed.');
   return {ok:true,id,empty:false,name:data.name,stamp:data.stamp??null,initial:data.initial??{},registration:raw};
  }catch(e){return invalid('storage','Player files are unavailable in this browser.')}
 }
 function key(base,fileOrId){
  const byRecord=fileOrId&&typeof fileOrId==='object';
  const id=number(byRecord?fileOrId.id:fileOrId),st=byRecord&&stampValid(fileOrId.stamp)?'.'+fileOrId.stamp:'';
  return id?base+'.slot.'+id+st:base;
 }
 function current(store,record){
  if(!record?.ok||record.empty||!number(record.id)||typeof record.registration!=='string')return false;
  try{return store.getItem(prefix+record.id)===record.registration;}
  catch{return false;}
 }
 function seed(record,base){
  const mode=base===modes.story?'story':base===modes.light?'light':'';
  return mode?(record?.initial?.[mode]??null):null;
 }
 function progress(store,record,base){return store.getItem(key(base,record))??seed(record,base);}
 function create(store,i,value,initial={}){
  const id=number(i),name=limited(value);
  if(!id)return invalid('slot','Choose one of the three files.');
  if(!nameValid(name))return invalid('name','Use 1–6 letters, numbers, spaces or hyphens.');
  const old=read(store,id);if(!old.ok)return old;
  if(!old.empty)return invalid('occupied','Choose an empty file. Existing files cannot be overwritten.');
  const data={v:1,id,name,stamp:fresh()};
  if(Object.keys(initial).length)data.initial=initial;
  const registration=JSON.stringify(data);
  try{store.setItem(prefix+id,registration);}
  catch{return invalid('storage','Could not save the file. Nothing was changed.');}
  return {ok:true,id,empty:false,name,stamp:data.stamp,initial,registration};
 }
 function copy(store,previous,i){
  const target=number(i);
  if(!target||target===previous?.id)return invalid('slot','Choose a different empty file.');
  if(!current(store,previous))return invalid('changed','The selected file changed. Choose it again.');
  const now=read(store,previous.id);
  const initial={};
  try{
   for(const [mode,base] of Object.entries(modes)){
    const raw=progress(store,now,base);
    if(raw===null)continue;
    if(!validGame(raw))return invalid('bad-progress','This save could not be copied. The original is unchanged.');
    initial[mode]=raw;
   }
  }catch{return invalid('storage','Could not read the selected save.');}
  // Name and both state snapshots become visible through one setItem,
  // so quota failure never leaves a half-created destination.
  return create(store,target,now.name,initial);
 }
 function erase(store,previous){
  if(!current(store,previous))return invalid('changed','The selected file changed. Choose it again.');
  try{store.removeItem(prefix+previous.id);}
  catch{return invalid('storage','Could not erase this file. Nothing was changed.');}
  // Even if an individual cleanup fails, the former generation is
  // inaccessible. The next registration cannot inherit those keys.
  for(const base of Object.values(modes)){
   try{store.removeItem(key(base,previous));}catch{}
  }
  return {ok:true,id:previous.id,name:previous.name};
 }
 function describe(store,i){
  const res=read(store,i);if(!res.ok||res.empty)return res;
  try{
   const game=JSON.parse(progress(store,res,modes.story)??'null');
   return {...res,started:game?.v===1&&game.world==='light',gear:game?.fighterKit===true,lamp:game?.lamp===true};
  }catch{return res;}
 }
 function gamePath(id){
  const slot=number(id);return '/connected-village/?play=light-world&start=prologue'+(slot?'&slot='+slot:'');
 }
 root.ZeldaPlayerFiles=Object.freeze({number,nameValid,read,current,register:(s,i,n)=>create(s,i,n),copy,erase,describe,key,seed,gamePath});
})(globalThis);
