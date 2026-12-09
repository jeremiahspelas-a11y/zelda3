// ALttP LinkItem_Lamp $87A24D (cost table row 6), AncillaAdd_LampFlame
// $898F1C (23 frames), and Dungeon_LightTorch $81F3EC (192 ticks of 4 frames).
const OPENING_LAMP_COST=4, OPENING_LAMP_FLASH=23*1000/60, OPENING_TORCH_MS=192*4*1000/60;
function openingLampEquipped(data){
 return data?.lamp===true&&(data.activeItem===undefined||data.activeItem==='lamp');
}
function spendOpeningLamp(data){
 if(!openingLampEquipped(data))return {ok:false,reason:'Equip the Lamp from Items'};
 const magic=Number.isInteger(data.magic)?Math.max(0,Math.min(128,data.magic)):0;
 if(magic<OPENING_LAMP_COST)return {ok:false,reason:'No magic · Look for a green jar'};
 return {ok:true,next:{...data,magic:magic-OPENING_LAMP_COST}};
}
// $84:F36A room $55 torch word $1850 -> (40,48) native tile, 2x2 footprint.
// Visible standing-torch wick is above that physical footprint, not ground decal.
function openingCellarTorch(room,mod){
 if(room?.id!==85||room.type!=='room')return null;
 const x=room.ox+20.5,z=mod.projectZ(room.oz,room.oz+24.5);
 return {x,y:mod.floorAt(room,x,z)+.58,z};
}
function openingTorchReach(actor,heading,torch,walk){
 if(!torch)return false;
 const dx=torch.x-actor.x,dz=torch.z-actor.z,n=Math.hypot(dx,dz);
 if(n<.18||n>1.02||Math.abs(actor.y+.58-torch.y)>.22)return false;
 if((dx*Math.sin(heading)+dz*Math.cos(heading))/n<.64)return false;
 const reach=Math.max(0,(n-.20)/n);
 return [.25,.5,.75,1].every(t=>walk(actor.x+dx*t*reach,actor.z+dz*t*reach));
}
function emitOpeningLampFlame(put,w,now,scale=1){
 const flicker=.91+.08*Math.sin(now*.025)+.05*Math.cos(now*.037);
 const t=w.y+.27*scale*flicker,r=.10*scale;
 for(const a of [0,Math.PI/2]){
  const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
  const outer=[[w.x-dx,w.y,w.z-dz],[w.x+dx,w.y,w.z+dz],[w.x+dx*.29,t-.065*scale,w.z+dz*.29],[w.x-.018*scale,t,w.z]];
  const inner=[[w.x-dx*.40,w.y,w.z-dz*.40],[w.x+dx*.40,w.y,w.z+dz*.40],[w.x+dx*.10,t-.11*scale,w.z+dz*.10],[w.x,t-.04*scale,w.z]];
  for(const side of [-1,1]){
   const n=[Math.sin(a)*side,0,-Math.cos(a)*side],orient=q=>side>0?q:[...q].reverse();
   put(orient(outer),n,[1,.38,.065],63.5);
   put(orient(inner),n,[1,.84,.29],63.5);
  }
 }
}
