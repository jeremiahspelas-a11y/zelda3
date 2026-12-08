// Logical progress follows $85DF19 Uncle_InPassage: dialog first, then
// Link_ReceiveItem(0,0). Commit both starter items as one kit flag.
const OPENING_SAVE_KEY='kakariko.opening.v1';
function openingEquipment(save,commit){
 let supplied=null;
 return {
  has(){return supplied??=save().data.fighterKit===true;},
  accept(){
   if(this.has())return {ok:true,duplicate:true};
   const r=save();
   if(r.error)return {ok:false,error:r.error};
   try{commit({...r.data,fighterKit:true});supplied=true;return {ok:true,duplicate:false};}
   catch{return {ok:false,error:'Could not save the equipment. Tap again to retry.'};}
  }
 };
}
function handoffActorAnchor(scene,cellar){
 // Native sprite $73 in room $55, local pixel (224,128). Use the live
 // chamber's own projection and stone surface, not the overlay sheet.
 const x=scene.ox+224/16,z=cellar.projectZ(scene.oz,scene.oz+128/16);
 return {x,z,y:cellar.floorAt(scene,x,z)-.026,yaw:Math.PI*.5};
}
function handoffReach(w,n,heading){
 const x=n.x-w.x,z=n.z-w.z,d=Math.hypot(x,z);
 return !w.drop&&d>=.40&&d<=1.36&&Math.abs(w.y-n.y)<.27&&x*Math.sin(heading)+z*Math.cos(heading)>.20*d;
}
