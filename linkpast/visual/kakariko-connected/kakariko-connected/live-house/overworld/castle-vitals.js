// Life is stored in the original eighth-heart units, independent of the room.
const PLAYER_HURT_GRACE_MS=58*1000/60;
function lifeUnits(value,max,fallback){
 return Number.isFinite(value)?Math.trunc(Math.max(0,Math.min(max,value))):fallback;
}
function maxLifeUnits(data){
 const src=lifeUnits(data?.maxLife8,160,24);
 return Math.max(24,Math.floor(src/8)*8);
}
function makeCastleVitals(){
 let max=24,hp=24,due=-Infinity,dead=false;
 return{
  get max(){return max;},get hp(){return hp;},get defeated(){return dead;},
  sync(data){
   max=maxLifeUnits(data);
   if(!dead)hp=lifeUnits(data?.life8,max,max);
  },
  damage(now,amount){
   const n=lifeUnits(amount,160,0);
   if(!n||!Number.isFinite(now)||now<due||dead)return null;
   hp=Math.max(0,hp-n);dead=hp===0;due=now+PLAYER_HURT_GRACE_MS;return hp;
  },
  floorSave(data){return {...data,life8:Math.max(4,hp),maxLife8:max};},
  refilled(data){return {...data,life8:max,maxLife8:max};},
  retry(now){hp=max;dead=false;due=now+1075;return hp;},
  segments(){return Array.from({length:max/8},(_,i)=>lifeUnits(hp-8*i,8,0));}
 };
}
function applyCastleHeartPickup(data,amount){
 const max=maxLifeUnits(data);
 return Math.min(max,lifeUnits(data?.life8,max,max)+amount);
}
