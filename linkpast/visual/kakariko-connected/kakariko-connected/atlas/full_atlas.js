 /* Full ROM reference. This is not a gameplay scene and never changes Link's coordinates. */
 const globalMap=document.createElement('dialog');
 globalMap.id='full-overworld';globalMap.setAttribute('aria-label','Full original overworld');
 const fullMeta={};
 let mapMode='light',mapZoom=1,mapLinks=false,mapToken=0,mapUI=null;
 const mapOptions={light:'Light World',dark:'Dark World'};
 function createFull(){
  const make=(parent,tag,cls,label)=>{
   const e=document.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;parent.append(e);return e;
  };
  const button=(parent,label,action,aria)=>{
   const e=make(parent,'button','',label);e.type='button';e.onclick=action;if(aria)e.setAttribute('aria-label',aria);return e;
  };
  const header=make(globalMap,'header','wide-head');
  const l=make(header,'div');
  make(l,'strong','','Full overworld sprite map');
  make(l,'small','','Original ROM backgrounds • playable region marked in gold');
  button(header,'Close',()=>globalMap.close(),'Close full overworld');
  const tools=make(globalMap,'div','wide-tools');
  const worlds=make(tools,'div','wide-switch');
  const light=button(worlds,'Light World',()=>setFull('light')),dark=button(worlds,'Dark World',()=>setFull('dark'));
  const controls=make(tools,'div','wide-options');
  const minus=button(controls,'−',()=>zoomFull(-1),'Zoom out'),
        fit=button(controls,'Fit',()=>fitFull(),'Fit whole world'),
        plus=button(controls,'+',()=>zoomFull(1),'Zoom in'),
        gates=button(controls,'Crossings',()=>{
         mapLinks=!mapLinks;gates.setAttribute('aria-pressed',String(mapLinks));makeMapMarks();
        },'Show or hide original crossing candidates');
  const local=button(controls,'Kakariko map',()=>{globalMap.close();openAtlas();});
  const status=make(globalMap,'div','wide-status');status.setAttribute('aria-live','polite');
  const port=make(globalMap,'div','wide-port');port.tabIndex=0;port.setAttribute('aria-label','Scroll to pan around the original map');
  const plate=make(port,'div','wide-plate'),img=make(plate,'img');
  img.decoding='async';img.draggable=false;
  const svg=document.createElementNS(svgNS,'svg');
  svg.setAttribute('viewBox','0 0 4096 4096');svg.setAttribute('aria-hidden','true');plate.append(svg);
  const foot=make(globalMap,'small','wide-foot','Tap a district to inspect it. Crossings are terrain openings, not unlocked gameplay routes.');
  mapUI={light,dark,minus,fit,plus,gates,local,status,port,plate,img,svg,foot,pick:null};
  img.onclick=e=>{
   const m=fullMeta[mapMode];if(!m||!img.naturalWidth)return;
   const b=img.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*8/b.width),y=Math.floor((e.clientY-b.top)*8/b.height);
   if(x<0||x>7||y<0||y>7)return;
   mapUI.pick=m.screens[y*8+x];makeMapMarks();
  };
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(globalMap.open)setMapSize();}).observe(port);
 }
 function setMapSize(){
  if(!mapUI)return;
  const {port,plate,minus,plus}=mapUI;
  const width=Math.floor(Math.min(port.clientWidth,port.clientHeight));
  if(width>0)plate.style.width=(width*mapZoom)+'px';
  minus.disabled=mapZoom<=1;plus.disabled=mapZoom>=4;
 }
 function zoomFull(by){
  const {port,plate}=mapUI;
  const mid=(v,limit,span)=>span>limit?(v+limit*.50)/span:.5;
  const x=mid(port.scrollLeft,port.clientWidth,plate.offsetWidth),y=mid(port.scrollTop,port.clientHeight,plate.offsetHeight);
  mapZoom=Math.max(1,Math.min(4,mapZoom+by));setMapSize();loadMapImage();
  port.scrollLeft=Math.max(0,x*plate.offsetWidth-port.clientWidth*.50);
  port.scrollTop=Math.max(0,y*plate.offsetHeight-port.clientHeight*.50);
 }
 function fitFull(){mapZoom=1;setMapSize();loadMapImage();mapUI.port.scrollLeft=mapUI.port.scrollTop=0;}
 function loadMapImage(){
  const meta=fullMeta[mapMode];if(!meta)return;
  const image=mapZoom>=3?meta.full:meta.overview,name=dataRoot+image;
  if(mapUI.img.getAttribute('src')!==name)mapUI.img.src=name;
 }
 function makeMapMarks(){
  const m=fullMeta[mapMode];if(!mapUI||!m)return;
  const {svg,status,pick}=mapUI;svg.replaceChildren();
  const element=(tag,attrs)=>{
   const e=document.createElementNS(svgNS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e;
  };
  if(mapMode==='light')for(const r of m.screens.filter(r=>r.playable)){
   element('rect',{x:r.x+5,y:r.y+5,width:502,height:502,fill:'#f9d566','fill-opacity':.065,stroke:'#ffd65d','stroke-width':15});
  }
  if(mapLinks){
   for(const e of m.edges){
    const [a,b,x1,y1,x2,y2,k]=e;
    element('line',{x1,y1,x2,y2,stroke:k==='internal'?'#b8eab1':'#7ce3ff','stroke-width':k==='internal'?12:18,'stroke-linecap':'round'});
   }
   for(const t of m.travel){
    const [x,y]=t.xy;
    element('circle',{cx:x,cy:y,r:32,fill:t.kind==='flute-arrival'?'#ffe891':'#beafff',stroke:'#272233','stroke-width':10});
   }
  }
  if(pick){
   element('rect',{x:pick.x+9,y:pick.y+9,width:494,height:494,fill:'none',stroke:'#fff2f4','stroke-width':27});
   status.textContent=pick.name+' · '+(pick.playable?'in the playable Kakariko build':'map reference only')+(pick.paletteDonor!==null?' · inherited palette snapshot':'');
  }else status.textContent=mapOptions[mapMode]+' · 64 source screens'+(mapLinks?' · blue: border openings · green: within-region seams · dots: travel arrivals':'');
 }
 async function setFull(world){
  if(!mapOptions[world])world='light';
  const request=++mapToken;mapMode=world;mapZoom=1;mapUI.pick=null;
  mapUI.light.setAttribute('aria-pressed',String(world==='light'));
  mapUI.dark.setAttribute('aria-pressed',String(world==='dark'));
  mapUI.gates.setAttribute('aria-pressed',String(mapLinks));
  mapUI.port.scrollLeft=mapUI.port.scrollTop=0;
  mapUI.svg.replaceChildren();mapUI.img.removeAttribute('src');mapUI.img.alt=mapOptions[world]+' original 8 by 8 overworld atlas';
  mapUI.status.textContent='Opening the '+mapOptions[world]+'…';setMapSize();
  try{
   if(!fullMeta[world]){
    const r=await fetch(dataRoot+'overworld-'+world+'.json');
    if(!r.ok)throw Error('Map reference not available');
    fullMeta[world]=await r.json();
   }
   if(request!==mapToken)return;
   makeMapMarks();loadMapImage();
  }catch(e){if(request===mapToken)mapUI.status.textContent='The map did not load. Tap the world button to try again.';}
 }
 function openFullAtlas(world='light'){
  if(!mapUI)createFull();
  if(!globalMap.open){clearCameraInput();globalMap.showModal();}
  setFull(world);
 }
