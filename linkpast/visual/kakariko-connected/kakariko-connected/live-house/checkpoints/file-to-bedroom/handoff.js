/* Render the SNES aperture over the live room, never over a sprite plate. */
(() => {
 const NS='http://www.w3.org/2000/svg', DURATION=583, ASPECT=1.98;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
 function center(point,eye,b,f,aspect){
  const d=[point.x-eye.x,point.y-eye.y,point.z-eye.z],z=-dot(d,b.back);
  if(!(z>.05))return {x:.5,y:.5};
  return {
   x:clamp(.5+.5*dot(d,b.right)*f/Math.max(1,aspect)/z,.08,.92),
   y:clamp(.5-.5*dot(d,b.up)*f*Math.min(1,aspect)/z,.08,.92)
  };
 }
 function shape(w,h,focus,t){
  const x=focus.x*w,y=focus.y*h;
  const target=Math.hypot(Math.max(x,w-x)/ASPECT,Math.max(y,h-y))+2;
  const yRad=target*clamp(t,0,1);
  return {x,y,rx:yRad*ASPECT,ry:yRad};
 }
 function wipe(focus,win=globalThis){
  const doc=win.document, root=doc.documentElement;
  if(root.dataset.romIris)return false;
  const svg=(tag,attrs={},parent)=>{
   const el=doc.createElementNS(NS,tag);
   for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
   if(parent)parent.appendChild(el);
   return el;
  };
  const veil=svg('svg',{id:'rom-file-iris','aria-hidden':'true',focusable:'false'});
  const mask=svg('mask',{id:'bedroom-aperture',x:'0',y:'0',width:'100%',height:'100%',maskUnits:'userSpaceOnUse'},veil);
  svg('rect',{width:'100%',height:'100%',fill:'white'},mask);
  const aperture=svg('ellipse',{fill:'black',cx:'0',cy:'0',rx:'0',ry:'0'},mask);
  svg('rect',{width:'100%',height:'100%',fill:'black',mask:'url(#bedroom-aperture)'},veil);
  doc.body.appendChild(veil);root.dataset.romIris='revealing';
  const reduced=!!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const start=win.performance.now();
  const finish=()=>{veil.remove();root.dataset.romIris='complete';};
  function frame(now){
   const k=clamp((now-start)/(reduced?155:DURATION),0,1);
   if(k>=1){finish();return;}
   if(reduced){veil.style.opacity=String(1-k);}
   else{
    const p=shape(win.innerWidth,win.innerHeight,focus,k);
    for(const [key,val] of Object.entries({cx:p.x,cy:p.y,rx:p.rx,ry:p.ry}))aperture.setAttribute(key,val);
   }
   win.requestAnimationFrame(frame);
  }
  win.requestAnimationFrame(frame);
  return true;
 }
 globalThis.ZeldaFileHandoff={center,shape,wipe,duration:DURATION};
})();
