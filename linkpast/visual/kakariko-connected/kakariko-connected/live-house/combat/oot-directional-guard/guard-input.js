// Map camera-relative analog input to Link's upper-body axes. Without
// a target Ocarina plants the feet; with Z, the same input drives footwork.
const guardBound=(v,a,b)=>Math.max(a,Math.min(b,v));
const guardEase=(from,to,dt)=>from+(to-from)*(1-Math.exp(-Math.max(0,dt)*13.8));
function guardControls(prior,{x,z,cameraYaw,bodyYaw,locked,phase,dt}){
 const magnitude=Math.hypot(x,z),input=magnitude>.12;
 const active=phase==='guarding'||phase==='impact';
 const validAim=active&&!locked&&input;
 const power=input?Math.min(1,(magnitude-.12)/.88)/magnitude:0;
 const angle=cameraYaw-bodyYaw,s=Math.sin(angle),c=Math.cos(angle);
 const side=power*(x*c+z*s),forward=power*(-x*s+z*c);
 const yaw=guardEase(prior.yaw,validAim?side*.690:0,dt);
 const pitch=guardEase(prior.pitch,validAim?guardBound(-forward*.575,-.335,.575):0,dt);
 const activePace=locked&&phase==='guarding'&&input?
  (1.12+.22*Math.max(0,forward)-.22*Math.max(0,-forward))*power*magnitude:0;
 return {yaw,pitch,locked,pace:activePace};
}
