  function installNativeCollision(frame,controls,toggle,status){
   const ink=H(frame,'img','native-collision-ink');ink.alt='';ink.hidden=true;
   const legend=H(spriteAtlas,'div','native-legend');legend.hidden=true;
   const close=H(legend,'div','native-legend-keys');
   const zoom=H(controls,'button','','Zoom to village','atlas-collision-zoom');zoom.type='button';zoom.hidden=true;
   let evidence,load,active=false;
   function focusVillage(on){
    frame.classList.toggle('native-zoom',on);zoom.textContent=on?'Fit map':'Zoom to village';
    const s=frame.parentElement;
    if(on)requestAnimationFrame(()=>{s.scrollLeft=0;s.scrollTop=frame.offsetHeight*(512/ATLAS_PX[1]);});
    else{ s.scrollLeft=0;s.scrollTop=0; }
   }
   zoom.onclick=()=>focusVillage(!frame.classList.contains('native-zoom'));
   toggle.onclick=()=>{
    active=!active;toggle.textContent='Collision: '+(active?'on':'off');toggle.setAttribute('aria-pressed',String(active));
    ink.hidden=status.hidden=legend.hidden=zoom.hidden=!active;
    frame.classList.toggle('native-mode',active);
    if(!active){focusVillage(false);return;}
    if(!ink.getAttribute('src'))ink.src=dataRoot+'native-collision.png';
    status.textContent='Tap the map for the original tile and its 3D coordinates.';
    if(!load)load=fetch(dataRoot+'native-collision.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(d=>{
     evidence=d;
     for(const [name,[,rgba]] of Object.entries(d.legend)){const key=H(close,'span','',name);key.style.setProperty('--swatch','rgb('+rgba.slice(0,3).join(' ')+')');}
    }).catch(()=>{load=null;if(active)status.textContent='Collision data did not load. Toggle off and on to retry.';});
   };
   frame.addEventListener('click',e=>{
    if(!active||!evidence||e.target.closest('button'))return;
    const r=frame.getBoundingClientRect(),u=Math.floor((e.clientX-r.left)*ATLAS_PX[0]/r.width),v=Math.floor((e.clientY-r.top)*ATLAS_PX[1]/r.height);
    const screen=ATLAS.screens.find(({rect:[x,z,w,h]})=>u>=x&&u<x+w&&v>=z&&v<z+h);
    if(!screen){status.textContent='Outside the registered map.';return;}
    const [x,z]=screen.rect, i=Math.floor((u-x)/8), j=Math.floor((v-z)/8), n=2*(j*64+i);
    const code=evidence.regions[screen.id].slice(n,n+2), val=parseInt(code,16);
    const label=Object.entries(evidence.legend).find(([, [codes]])=>codes.includes(val))?.[0]??'Other / unclassified';
    const [X,Z]=[screen.origin[0]+i*.5+.25,screen.origin[1]+j*.5+.25];
    let live='';
    if([24,25,32,33].includes(screen.id)){
     const y=walkWorld.height(X,Z),obstacle=y===null?null:walkWorld.hit(X,Z,y);
     live=' · 3D: '+(y===null?'no floor':obstacle?.startsWith('cuttable bush')?'bush':obstacle??'clear at center');
    }
    status.textContent=label+' · 0x'+code.toUpperCase()+' · screen '+screen.id+' · X '+X.toFixed(2)+', Z '+Z.toFixed(2)+live;
   });
  }
