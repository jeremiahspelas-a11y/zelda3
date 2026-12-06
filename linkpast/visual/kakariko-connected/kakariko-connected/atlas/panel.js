 /* Read-only original atlas: all positions share the game's world transform. */
 const spriteAtlas=document.createElement('dialog');spriteAtlas.id='combined-sprite-map';
 let atlasOn=new URLSearchParams(location.search).get('overlay')==='1',atlasReady=false;
 const atlasOff=document.createElement('button');atlasOff.type='button';atlasOff.className='conn-main';atlasOff.id='atlas-overlay-off';atlasOff.textContent='Hide sprite overlay';atlasOff.hidden=!atlasOn;
 atlasOff.onclick=()=>changeAtlas(false);
 function changeAtlas(on){atlasOn=on;atlasOff.hidden=!on;dirty=true;}
 const ATLAS_BOX=[...ATLAS.origin,...ATLAS.size],svgNS='http://www.w3.org/2000/svg';
 function atlasPoint(x,z){return [(x-ATLAS.origin[0])*ATLAS.pixelsPerUnit,(z-ATLAS.origin[1])*ATLAS.pixelsPerUnit];}
 function buildAtlas(){
  const H=(parent,tag,cls,label,id)=>{
   const el=document.createElement(tag);if(cls)el.className=cls;if(label)el.textContent=label;if(id)el.id=id;parent.append(el);return el;
  };
  const ATLAS_PX=ATLAS.size.map(x=>x*ATLAS.pixelsPerUnit);
  const head=H(spriteAtlas,'div','atlas-head'),label=H(head,'div');
  H(label,'strong','','Combined sprite map');H(label,'small','','Original Kakariko region · north is up');
  H(head,'button','','Close map','atlas-close').type='button';
  const controls=H(spriteAtlas,'div','atlas-controls');
  const marks=H(controls,'button','','Trail markers: on','atlas-marks');marks.type='button';marks.setAttribute('aria-pressed','true');
  H(controls,'button','','Overlay on terrain','atlas-preview').type='button';
  const scroller=H(spriteAtlas,'div','atlas-scroll'),frame=H(scroller,'div','atlas-frame');
  frame.style.aspectRatio=ATLAS_PX.join(' / ');
  const img=H(frame,'img');img.alt='Kakariko and neighboring overworld screens in their original layout';img.src=dataRoot+ATLAS.image;
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 '+ATLAS_PX.join(' '));svg.setAttribute('aria-label','Aligned screen borders and playable trails');frame.append(svg);
  const E=(name,attrs={})=>{
   const el=document.createElementNS(svgNS,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);return el;
  };
  const widths={long:18,normal:25};
  for(const t of ATLAS.screens){
   const [x,y,w,h]=t.rect;E('rect',{x,y,width:w,height:h,class:'atlas-cell '+t.status});
   if([25,32,33].includes(t.id))continue;
   const txt=E('text',{x:x+15,y:y+31,class:'atlas-label','font-size':t.name.length>23?widths.long:widths.normal});
   txt.textContent=t.name+(t.status==='context'?' · map only':'');
  }
  for(const t of ATLAS.trails){
   const [x,y]=atlasPoint(...t.seam), side=t.d==='n'||t.d==='s';
   E('line',{x1:x-(side?35:0),x2:x+(side?35:0),y1:y-(side?0:35),y2:y+(side?0:35),class:'atlas-gate'});
   const b=document.createElement('button');b.type='button';b.className='atlas-trail';
   b.style.left=(x*100/ATLAS_PX[0])+'%';b.style.top=(y*100/ATLAS_PX[1])+'%';
   const tag=t.b===16?(t.id.endsWith('-1')?' · east path':' · west path'):'';
   b.title='Start at '+(names[t.b]??'trail')+tag;b.setAttribute('aria-label',b.title);
   b.textContent='↔';b.onclick=()=>{spriteAtlas.close();openTrail(t.id);};spriteAtlas.querySelector('.atlas-frame').append(b);
  }
  E('circle',{id:'atlas-link',r:18,cx:0,cy:0,fill:'#ffadd1',stroke:'#382339','stroke-width':6});
  spriteAtlas.querySelector('#atlas-close').onclick=()=>spriteAtlas.close();
  spriteAtlas.querySelector('#atlas-preview').onclick=()=>{changeAtlas(!atlasOn);spriteAtlas.close();};
  const markerBtn=spriteAtlas.querySelector('#atlas-marks');
  markerBtn.onclick=()=>{
   const active=spriteAtlas.classList.toggle('atlas-hide');markerBtn.setAttribute('aria-pressed',String(!active));markerBtn.textContent='Trail markers: '+(active?'off':'on');
  };
 }
 function openAtlas(){
  if(!spriteAtlas.querySelector('img'))buildAtlas();
  const [x,z]=atlasPoint(walker.x,walker.z),mark=spriteAtlas.querySelector('#atlas-link');
  spriteAtlas.querySelector('#atlas-preview').textContent=atlasOn?'Hide terrain overlay':'Overlay on terrain';
  mark.setAttribute('cx',x);mark.setAttribute('cy',z);mark.style.display=indoors()?'none':'';
  if(typeof clearCameraInput==='function')clearCameraInput();
  if(!spriteAtlas.open)spriteAtlas.showModal();
 }
