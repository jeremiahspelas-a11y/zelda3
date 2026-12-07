// Close follow framing is tuned to this world scale, not a literal N64
// port. As in Ocarina, set a focus and a desired eye, then shorten the
// distance when scenery obstructs the camera.
const FOLLOW_CLASSIC=Object.freeze({boom:3.25,focus:1.02,pitch:-.31,step:.23});
const FOLLOW_CLOSE=Object.freeze({boom:2.04,focus:.76,pitch:-.082,step:.115,shoulder:.15});
function followPreset(indoor,classic=false){return indoor||classic?FOLLOW_CLASSIC:FOLLOW_CLOSE;}
function followEye(w,groundY,back,style,release,blocked,right=[1,0,0]){
 const {boom,focus,step}=style;
 const sample=d=>{
  // Stay just off Link’s right shoulder, eased toward center when the boom
  // shortens. Keep the same forward facing and check this offset path.
  const shoulder=(style.shoulder??0)*d/boom;
  return {x:w.x+back[0]*d+right[0]*shoulder,
   y:groundY+focus+back[1]*d,z:w.z+back[2]*d+right[2]*shoulder};
 };
 let radius=boom;
 if(release<1)for(let d=.45;;d=Math.min(boom,d+step)){
  const q=sample(d);
  if(blocked(q.x,q.z,q.y-.50)){radius=Math.max(.48,d-.30);break;}
  if(d===boom)break;
 }
 return sample(radius+(boom-radius)*release);
}
