function palaceLiftBrake(holdMs=230){
 let heldUntil=null, released=false;
 return {
  arm(t){heldUntil=t+holdMs;released=false;},
  step(t,isPressed){
   if(heldUntil===null)return;
   if(!isPressed)released=true;
   if(released&&t>=heldUntil)heldUntil=null;
  },
  get blocked(){return heldUntil!==null;},
  reset(){heldUntil=null;released=false;}
 };
}
