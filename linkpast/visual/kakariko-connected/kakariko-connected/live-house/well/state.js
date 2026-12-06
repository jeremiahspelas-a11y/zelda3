const LIGHT_SAVE_KEY='kakariko.light-world.v1';
function makeLightSave(store){
 const clean=()=>({v:1,world:'light',rupees:0,chests:{}});
 const get=()=>{
  try{
   const raw=store.getItem(LIGHT_SAVE_KEY);if(raw===null)return {data:clean(),error:''};
   const s=JSON.parse(raw);
   if(s?.v!==1||s.world!=='light'||!Number.isInteger(s.rupees)||s.rupees<0||s.rupees>999||!s.chests||typeof s.chests!=='object'||Array.isArray(s.chests))return {data:clean(),error:'Save could not be read'};
   return {data:s,error:''};
  }catch{return {data:clean(),error:'Save unavailable'};}
 };
 const id=chest=>'47:'+chest.index;
 function grant(chest){
  if(![1,2,3].includes(chest.index)||chest.item!==0x36)return {ok:false,reason:'Not unlocked in this build'};
  const r=get();if(r.error)return {ok:false,reason:r.error};
  if(r.data.chests[id(chest)]===true)return {ok:false,reason:'Already opened'};
  const next={...r.data,rupees:Math.min(999,r.data.rupees+20),chests:{...r.data.chests,[id(chest)]:true}};
  try{
   // The wallet and the claimed flag are committed in a single record.
   store.setItem(LIGHT_SAVE_KEY,JSON.stringify(next));
   return {ok:true,rupees:next.rupees,amount:next.rupees-r.data.rupees};
  }catch{return {ok:false,reason:'Could not save. Nothing was collected.'};}
 }
 return {get,grant,open:chest=>get().data.chests[id(chest)]===true};
}
