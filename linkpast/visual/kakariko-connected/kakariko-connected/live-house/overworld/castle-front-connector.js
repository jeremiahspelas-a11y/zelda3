// Exterior 27 / entrance 04 / room 97, paired with the open southern arch.
// Coordinates are floor contacts on each side, not decorative door sprites.
function castleFrontConnector(lower,worldHeight){
 const z=lower.back+.066,x=lower.x,y=worldHeight(x,z);
 if(!Number.isFinite(y))return null;
 return {outside:{x,y,z},inside:{x:0,y:0,z:16},half:.50};
}
function thresholdOffset(from,to){
 return [to.x-from.x,to.y-from.y,to.z-from.z];
}
function thresholdView(view,from,to){
 const offset=thresholdOffset(from,to);
 return {...view,origin:view.origin.map((v,i)=>v+offset[i])};
}
function castleExitShape(x){
 const t=Math.max(0,Math.min(1,(x+.5)));
 return 1.76+.28*Math.pow(Math.sin(Math.PI*t),.63);
}
function castleThresholdMesh(a){
 const v=[],put=(x,y)=>v.push(a.x+x,a.y+y,a.z,.24,.19,.14,0,0,0,1);
 for(let i=0;i<12;i++){
  const l=i/12-.5,r=(i+1)/12-.5,h=(castleExitShape(l)+castleExitShape(r))*.5;
  for(const [x,y] of [[l,0],[r,0],[r,h],[l,0],[r,h],[l,h]])put(x,y);
 }
 return new Float32Array(v);
}
function castleThresholdStep(pair,inside,p,dx,dz){
 const a=inside?pair.inside:pair.outside,b=inside?pair.outside:pair.inside;
 const sign=inside?1:-1,ex=p.x+dx,ez=p.z+dz;
 const d=(p.z-a.z)*sign,e=(ez-a.z)*sign;
 if(d>0||d<-.40||Math.abs(p.x-a.x)>1.46||Math.abs(p.y-a.y)>.24)return null;
 if(Math.abs(ex-a.x)>.345 && e>-.20)return {blocked:true};
 if(e<.00001){
  // The room's ordinary capsule checks samples ahead of the center. At
  // the aperture its front half may overlap the paired floor safely.
  if(e>-.19&&e>d&&Math.abs(ex-a.x)<=.345)return {local:true,x:ex,y:a.y,z:ez,reason:''};
  return null;
 }
 const t=dz?(a.z-p.z)/dz:0,crossX=p.x+dx*t;
 if(Math.abs(crossX-a.x)>.345)return {blocked:true};
 return {x:b.x+ex-a.x,y:b.y,z:b.z+sign*Math.max(.013,e),reason:''};
}
function castleThresholdEye(pair,inside,out,actor){
 const a=inside?pair.inside:pair.outside,d=(inside?-1:1);
 if(Math.abs(actor.x-a.x)>.62||(actor.z-a.z)*d<0||(actor.z-a.z)*d>1.16)return out;
 // Keep the walking camera on the actor's side of the threshold. Bias
 // toward an eye-height anchor on approach rather than snapping the heading.
 const t=Math.max(0,1-Math.abs(actor.z-a.z)/1.16),f=t*t*(3-2*t);
 return {x:out.x+(actor.x-out.x)*f,y:out.y+(actor.y+1.17-out.y)*f,
  z:a.z+d*Math.max(.075,(out.z+(actor.z-out.z)*f-a.z)*d)};
}
