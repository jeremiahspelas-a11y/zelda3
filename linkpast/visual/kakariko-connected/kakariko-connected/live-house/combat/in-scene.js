 const trainingHud=document.createElement('aside');trainingHud.id='oot-sparring';trainingHud.hidden=true;trainingHud.setAttribute('role','status');$('fpsControls').append(trainingHud);
 let training=null,trainingBuffer=null,trainingState=null;
 function startPractice(){
  if(!gl||!worldReady)return false;
  // Prefer the existing village square; keep clear of houses and step down ledges.
  for(const [x,z] of [[3,-3],[4,-3],[2,-3],[3,-2],[3,-4],[4,-4],[2,-4]]){
   const p=walkWorld.at(x,z);if(!p)continue;
   for(const h of [0,-Math.PI/2,Math.PI/2,Math.PI]){
    const dx=-Math.sin(h)*1.11,dz=-Math.cos(h)*1.11;
    const t=walkWorld.at(x+dx,z+dz),n=walkWorld.step(p,dx,dz);
    if(!t||!n||n.reason||n.drop||Math.hypot(n.x-t.x,n.z-t.z)>.05||Math.abs(p.y-t.y)>.18)continue;
    if(!set(null,p,h))return false;
    training={target:t,rules:createSparring(t)};trainingState=null;dirty=true;return true;
   }
  }
  msg('Could not place the practice target');return false;
 }
 function exitPractice(){training=null;trainingState=null;trainingHud.hidden=true;dirty=true;}
 function trainingVisible(){
  return training&&!scene&&!nativeHouse.inside(walker)&&cameraMode==='third'&&Math.hypot(walker.x-training.target.x,walker.z-training.target.z)<7;
 }
 function tickPractice(now){
  if(!trainingVisible()){trainingHud.hidden=true;training?.rules.suspend();return;}
  if(!touchActor){trainingHud.hidden=false;if(trainingHud.textContent!=='Loading Young Link for practice…')trainingHud.textContent='Loading Young Link for practice…';return;}
  const w={...walker,y:visualHeight(walker)};
  training.rules.tick(now,w,linkYaw,!walker.drop&&touchActor.guardReady);
  const a=training.rules.status(now);
  if(trainingState&&a.blocks>trainingState.blocks){touchActor?.block();linkEvent('shield.block');}
  trainingState=a;
  const summary=a.done?'Drill complete · 3 hits and 2 blocks. Restart from Start.':
   a.telegraph?'Incoming! Hold R':'Sparring · Sword '+a.hits+'/3 · Blocks '+a.blocks+'/2 · Hearts '+a.hearts+'/3'+(a.result?' · '+a.result:'');
  if(trainingHud.hidden)trainingHud.hidden=false;if(trainingHud.textContent!==summary)trainingHud.textContent=summary;
 }
 function renderPractice(gl,program,attr,restore,now){
  if(!trainingVisible()||!trainingState)return;
  const {x,y,z}=training.target,a=trainingState,vs=[];
  const triangle=(u,v,w,c)=>{
   const e=v.map((k,i)=>k-u[i]),f=w.map((k,i)=>k-u[i]);
   const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1;
   for(const p of [u,v,w])vs.push(...p,...c,0,...n.map(k=>k/l));
  };
  const level=(r,h,i,s)=>[x+r*Math.sin(i/s*2*Math.PI),y+h,z+r*Math.cos(i/s*2*Math.PI)];
  const ring=(r1,h1,r2,h2,c,s=10)=>{
   for(let i=0;i<s;i++){
    const u=level(r1,h1,i,s),v=level(r1,h1,i+1,s),w=level(r2,h2,i+1,s),q=level(r2,h2,i,s);
    triangle(u,v,w,c);triangle(u,w,q,c);
   }
  };
  const wood=[.43,.25,.13],leather=[.51,.29,.13],gold=[.94,.66,.24], red=[.66,.18,.11];
  ring(.36,.01,.31,.065,wood);ring(.31,.065,0,.07,wood);
  ring(.059,.07,.049,1.03,wood);
  ring(.13,.59,.23,.64,leather);ring(.23,.64,.23,.91,a.flash?[1,.84,.51]:a.telegraph?gold:red);ring(.23,.91,.13,.96,leather);ring(.13,.96,.045,1.04,gold);
  ring(.24,.70,.24,.744,gold);ring(.24,.84,.24,.877,gold);
  if(a.telegraph||a.done)ring(.39,.016,.48,.016,a.done?[.35,.84,.38]:[1,.62,.18],20);
  if(!trainingBuffer)trainingBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,trainingBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vs),gl.DYNAMIC_DRAW);
  for(const [loc,off,size] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  gl.drawArrays(gl.TRIANGLES,0,vs.length/10);restore();
 }
