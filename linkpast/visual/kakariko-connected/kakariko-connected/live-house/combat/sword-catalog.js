// Original one-handed Ocarina attack table. A swing's first clip is the
// active segment; the suffix is its own source recovery, never a generic slash.
const SWORD_CATALOG={
 slashRight:['fighter_Lside_kiru','fighter_Lside_kiru_end',1,4,1.43,.09,.30,'Right sweep'],
 slashLeft:['fighter_Rside_kiru','fighter_Rside_kiru_end',0,4,1.43,.09,-.30,'Left sweep'],
 overhead:['fighter_normal_kiru','fighter_normal_kiru_end',1,4,1.31,.57,0,'Overhead cut'],
 thrust:['fighter_pierce_kiru','fighter_pierce_kiru_end',0,3,1.66,.87,0,'Thrust'],
 rightFinish:['fighter_Lside_kiru_finsh','fighter_Lside_kiru_finsh_end',2,8,1.53,.05,.23,'Right sweep finisher'],
 leftFinish:['fighter_Rside_kiru_finsh','fighter_Rside_kiru_finsh_end',0,6,1.53,.05,-.23,'Left sweep finisher'],
 overheadFinish:['fighter_normal_kiru_finsh','fighter_normal_kiru_finsh_end',0,5,1.40,.38,0,'Overhead finisher'],
 thrustFinish:['fighter_pierce_kiru_finsh','fighter_pierce_kiru_finsh_end',1,9,1.73,.82,0,'Thrust finisher'],
 jumpCut:['fighter_Lpower_jump_kiru','fighter_Lpower_jump_kiru_hit','fighter_Lpower_jump_kiru_end',1.53,.47,0,'Jump slash'],
 spinCut:['fighter_rolling_kiru','fighter_rolling_kiru_end',0,12,1.67,-1,0,'Charged spin'],
};
const SWORD_CHARGE_STEPS=48;
const SWORD_CHARGE_MS=SWORD_CHARGE_STEPS*1000/60;
const SWORD_FINISH={slashRight:'rightFinish',slashLeft:'leftFinish',overhead:'overheadFinish',thrust:'thrustFinish'};
function swordIntent(dx,dz,yaw,focus){
 if(Math.hypot(dx,dz)<.24)return {key:focus?'overhead':'slashRight',neutral:!focus};
 const side=dx*Math.cos(yaw)-dz*Math.sin(yaw),front=dx*Math.sin(yaw)+dz*Math.cos(yaw);
 if(Math.abs(side)>Math.abs(front)*.82)return {key:side<0?'slashLeft':'slashRight',neutral:false};
 return {key:front>0?(focus?'thrust':'overhead'):focus?'overhead':'slashLeft',neutral:false};
}
function swordChain(intent,old,elapsed){
 if(elapsed<0||elapsed>850)return intent.key;
 if(intent.neutral){
  if(old==='slashRight'||old==='rightFinish')return 'slashLeft';
  if(old==='slashLeft')return 'leftFinish';
  return intent.key;
 }
 return old===intent.key?(SWORD_FINISH[intent.key]??intent.key):intent.key;
}
function swordHitSpec(key){
 const k=SWORD_CATALOG[key];
 if(!k)return null;
 const [reach,cos,bias,label]=k.slice(-4);
 return {key,reach,cos,bias,label,radial:key==='spinCut'};
}
function swordArcHits(p,yaw,o,profile){
 if(!profile)return false;
 const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz);
 if(d>profile.reach||Math.abs((p.y??0)-(o.y??0))>.61)return false;
 if(profile.radial||d<.055)return true;
 const a=yaw+profile.bias;
 return (Math.sin(a)*dx+Math.cos(a)*dz)/d>=profile.cos;
}
