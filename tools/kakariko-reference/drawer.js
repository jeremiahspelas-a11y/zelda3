(()=>{
 const get=id=>document.getElementById(id),shelf=get('srcShelf'), m=KAK_SOURCE,
    map=get('srcMap'),c=map.getContext('2d'),lc=get('srcLink').getContext('2d');
 const frame=m.maps.map(src=>{const i=new Image();i.src=src;return i;}),sheet=new Image();
 sheet.src=m.sheet;c.imageSmoothingEnabled=lc.imageSmoothingEnabled=false;
 let move=true,last=-1,sig='',begin=0;
 get('refEntry').onclick=()=>{shelf.hidden=false;shelf.scrollTop=0;last=-1;sig='';begin=performance.now();};
 const close=()=>{shelf.hidden=true;};get('srcClose').onclick=close;
 get('srcCuccos').onclick=()=>{close();get('cuccoCam').click();};
 get('srcPlay').onclick=()=>{move=!move;get('srcPlay').textContent=move?'Pause water':'Play water';};
 function mark(x,y,fill,stroke,sz=7){c.beginPath();c.arc(x,y,sz,0,2*Math.PI);c.fillStyle=fill;c.fill();c.lineWidth=2.8;c.strokeStyle=stroke;c.stroke();}
 function draw(t){
  requestAnimationFrame(draw);if(shelf.hidden)return;
  const f=move?Math.floor((t-begin)/150)%3:Math.max(0,last);
  const phase=get('srcPhase').value,marks=get('srcMarks').checked,key=f+'|'+phase+'|'+marks;
  if(key!==sig&&frame[f]?.complete&&frame[f]?.naturalWidth){sig=key; last=f;c.drawImage(frame[f],0,0);
   if(marks){
    for(const p of m.entrances)mark((p.x+.5)*16,(p.y+.5)*16,'#ffcc57','#342311');
    for(const p of m.holes)mark((p.x+.5)*16,(p.y+.5)*16,'#193748','#7ee7ff');
    for(const [x,y,name] of m.actors[phase])mark((x+.5)*16,(y+.5)*16,'#fff9dc','#1b361e',6);
   }
   get('srcCaption').textContent=m.entrances.length+' entrances · '+m.actors[phase].length+' source spawn entries in this phase · '+m.animation.changedMapCells+' changing tile positions';
  }
  if(sheet.complete&&sheet.naturalWidth){
   const d=get('srcFacing').value, timings=m.timing[d], dir=['north','south','west','east'].indexOf(d);
   let i=0;if(get('srcPose').value==='walk'){
    const total=timings.slice(1).reduce((a,b)=>a+(b||4),0);
    let tick=Math.floor((t-begin)*.060)%total;i=1;
    for(;i<8&&tick>=(timings[i]||4);i++)tick-=timings[i]||4;
   }
   lc.clearRect(0,0,40,40);lc.drawImage(sheet,i*40,dir*40,40,40,0,0,40,40);
  }
 }requestAnimationFrame(draw);
})();
