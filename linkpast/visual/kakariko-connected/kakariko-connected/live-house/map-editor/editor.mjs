import {CELLS,LIMIT,STORAGE_KEY,makeCatalog,screenOf,screenOrigin,worldPixel,pixelWorld,footprint,makePlacement,validate,draft,readDraft} from './model.mjs';

export function connectEditor(doc,env){
 const $=id=>doc.getElementById(id), surface=$('map'),ctx=surface.getContext('2d');
 const status=(t,kind='')=>{$('status').textContent=t;$('status').dataset.kind=kind;};
 const validation=(t,kind='')=>{$('validation').textContent=t;$('validation').dataset.kind=kind;};
 const addOption=(select,value,label)=>{const o=doc.createElement('option');o.value=value;o.textContent=label;select.append(o);};
 const response=async (path,format)=>{
  const r=await env.fetch(path);if(!r.ok)throw Error('Unable to load '+path+'.');return r[format]();
 };
 const image=src=>new Promise((resolve,reject)=>{const im=new env.Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Unable to load '+src+'.'));im.src=src;});
 let field,catalog,atlas,ink,screen=27,items=[],selected='',moving='',candidate=null,nextId=1,pending=null,ready=false;
 const newId=()=>{while(items.some(p=>p.id==='p'+nextId))nextId++;return 'p'+nextId;};
 function recalcId(){nextId=Math.max(0,...items.map(p=>Number(p.id.slice(1))))+1;if(nextId>=1e9)nextId=1;}
 function save(note){
  $('count').value=String(items.length);$('count').textContent=String(items.length);
  try{env.localStorage.setItem(STORAGE_KEY,JSON.stringify(draft(items)));status(note);}
  catch{status(note+' Browser storage is unavailable. Export your draft to keep it.','warn');}
 }
 function coord(x,z){
  const [u,v]=worldPixel(x,z),[ox,oz]=worldPixel(...screenOrigin(screen));
  return [u-ox,v-oz];
 }
 function mark(p,opts={}){
  const a=catalog.get(p.asset),b=footprint(p,catalog);
  const [x,z]=coord(b[0],b[1]),[x1,z1]=coord(b[2],b[3]),[cx,cz]=coord(p.x,p.z);
  ctx.save();ctx.lineWidth=opts.chosen||opts.cursor?3:2;
  const color=opts.fail?'#fd607e':opts.chosen?'#ffdf96':a.color;
  ctx.fillStyle=color;ctx.globalAlpha=opts.cursor?.44:.35;ctx.fillRect(x,z,x1-x,z1-z);
  ctx.globalAlpha=1;ctx.strokeStyle=color;
  if(opts.cursor)ctx.setLineDash([6,4]);
  ctx.strokeRect(x,z,x1-x,z1-z);ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(cx,cz,opts.chosen?5:3.5,0,2*Math.PI);ctx.fillStyle='#fffadd';ctx.fill();
  ctx.beginPath();ctx.strokeStyle='#fffadd';ctx.lineWidth=2;ctx.moveTo(cx,cz);
  const rad=p.rotation*Math.PI/180;
  ctx.lineTo(cx+11*Math.sin(rad),cz-11*Math.cos(rad));ctx.stroke();
  ctx.restore();
 }
 function draw(){
  const [ox,oz]=worldPixel(...screenOrigin(screen));
  ctx.imageSmoothingEnabled=false;ctx.fillStyle='#142a20';ctx.fillRect(0,0,512,512);
  if(atlas&&$('sprites').checked)ctx.drawImage(atlas,ox,oz,512,512,0,0,512,512);
  if(ink&&$('collision').checked)ctx.drawImage(ink,ox/2,oz/2,256,256,0,0,512,512);
  if($('grid').checked){
   for(let x=8;x<512;x+=8){
    ctx.strokeStyle=x%32===0?'#e4f8e89c':'#e4f8e840';ctx.lineWidth=x%32===0?1.5:1;
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.moveTo(0,x);ctx.lineTo(512,x);ctx.stroke();
   }
  }
  if(catalog)for(const p of items)if(p.id!==moving)mark(p,{chosen:p.id===selected});
  if(candidate&&Number.isFinite(candidate.x)&&Number.isFinite(candidate.z)&&candidate.screen===screen)mark(candidate,{cursor:true,fail:validate(candidate,items,catalog,field).errors.length>0});
 }
 function info(){
  const p=items.find(p=>p.id===selected);
  $('pieces').replaceChildren();addOption($('pieces'),'','No piece selected');
  for(const row of items.filter(p=>p.screen===screen))addOption($('pieces'),row.id,catalog.get(row.asset).name+' · '+row.x+', '+row.z);
  $('pieces').value=p?.screen===screen?p.id:'';
  $('move').disabled=!p||Boolean(moving);$('remove').disabled=!p||Boolean(moving);
  $('cancel').hidden=!moving;$('place').textContent=moving?'Save move':'Place here';
  $('modeHint').textContent=moving?'Tap where to move the piece, then Save move.':'Tap open ground to set a pivot, or tap a draft footprint to select it.';
  $('count').value=String(items.length);$('count').textContent=String(items.length);
 }
 function verify(){
  $('place').disabled=true;
  if(!ready){draw();return;}
  const item=items.find(p=>p.id===moving),asset=catalog.get(item?.asset??$('asset').value);
  $('studio').href=asset.preview;
  if(!$('x').value||!$('z').value||!Number.isFinite(Number($('x').value))||!Number.isFinite(Number($('z').value))){
   candidate=null;validation('Tap the map to choose a ground pivot.');draw();return;
  }
  candidate=makePlacement(asset,Number($('x').value),Number($('z').value),Number($('rotation').value),moving||newId());
  const {errors,warnings}=validate(candidate,items,catalog,field);
  if(!moving&&items.length>=LIMIT)errors.push('This draft has reached '+LIMIT+' pieces.');
  if(candidate.screen!==screen)errors.push('Choose a pivot on the screen you are editing.');
  $('place').disabled=errors.length>0;
  const result=errors.length?errors.join(' '):'Clear native footprint at '+candidate.x+', '+candidate.z+'. '+warnings.join(' ');
  validation(result,errors.length?'error':warnings.length?'warn':'');draw();
 }
 function setScreen(next){
  if(!ready||!Number.isInteger(next)||next<0||next>=64)return;
  screen=next;$('screen').value=String(screen);
  $('play').href='../?play=light-world&screen='+screen;
  $('west').disabled=screen%8===0;$('east').disabled=screen%8===7;$('north').disabled=screen<8;$('south').disabled=screen>=56;
  if(!moving)selected='';$('x').value=$('z').value='';candidate=null;info();verify();
 }
 function setPivot(x,z){
  const a=catalog.get(items.find(p=>p.id===moving)?.asset??$('asset').value);
  const p=makePlacement(a,x,z,0,newId());
  $('x').value=String(p.x);$('z').value=String(p.z);verify();
 }
 function useSelection(id){
  selected=id;candidate=null;
  const p=items.find(p=>p.id===id);
  if(p){$('asset').value=p.asset;$('rotation').value=String(p.rotation);}
  $('x').value=$('z').value='';info();verify();
 }
 surface.addEventListener('click',e=>{
  if(!ready)return;
  const r=surface.getBoundingClientRect(),[u,v]=worldPixel(...screenOrigin(screen));
  const [x,z]=pixelWorld(u+512*Math.max(0,Math.min(.99999,(e.clientX-r.left)/r.width)),v+512*Math.max(0,Math.min(.99999,(e.clientY-r.top)/r.height)));
  const p=!moving&&items.findLast(p=>{
   const b=footprint(p,catalog);return x>=b[0]&&x<b[2]&&z>=b[1]&&z<b[3];
  });
  if(p){useSelection(p.id);return;}
  if(!moving){selected='';info();}
  setPivot(x,z);
 });
 $('screen').onchange=()=>setScreen(Number($('screen').value));
 for(const [id,n] of [['west',-1],['east',1],['north',-8],['south',8]])$(id).onclick=()=>setScreen(screen+n);
 for(const id of ['sprites','collision','grid'])$(id).onchange=draw;
 for(const id of ['asset','rotation','x','z'])$(id).oninput=verify;
 $('pieces').onchange=()=>{if(!moving)useSelection($('pieces').value);};
 $('place').onclick=()=>{
  if(!ready||!candidate||$('place').disabled)return;
  const item=candidate,editing=Boolean(moving);
  if(editing)items=items.map(p=>p.id===moving?item:p);
  else{items=[...items,item];recalcId();}
  moving='';$('asset').disabled=false;$('pieces').disabled=false;
  useSelection(item.id);save((editing?'Moved ':'Placed ')+catalog.get(item.asset).name+' in this draft.');
 };
 $('move').onclick=()=>{
  if(moving)return;
  const p=items.find(p=>p.id===selected);if(!p)return;
  moving=p.id;$('asset').disabled=$('pieces').disabled=true;
  $('x').value=String(p.x);$('z').value=String(p.z);
  info();verify();
 };
 $('cancel').onclick=()=>{const id=moving;moving='';$('asset').disabled=$('pieces').disabled=false;useSelection(id);status('Move cancelled.');};
 $('remove').onclick=()=>{
  if(moving||!items.some(p=>p.id===selected))return;
  items=items.filter(p=>p.id!==selected);useSelection('');save('Removed the selected draft piece.');
 };
 $('export').onclick=()=>{
  if(!ready)return;
  const blob=new env.Blob([JSON.stringify(draft(items),null,2)+'\n'],{type:'application/json'}),
   url=env.URL.createObjectURL(blob),a=doc.createElement('a');
  a.href=url;a.download='kakariko-light-world-layout.json';a.click();env.setTimeout(()=>env.URL.revokeObjectURL(url),1200);
  status('Draft exported. No playable files were changed.');
 };
 function acceptImport(parsed){
  items=parsed;moving='';selected='';$('asset').disabled=$('pieces').disabled=false;
  recalcId();setScreen(items[0]?.screen??screen);save('Opened a draft with '+items.length+' placements.');
 }
 $('import').onchange=async()=>{
  const file=$('import').files?.[0];$('import').value='';
  if(!ready||!file)return;
  try{
   if(file.size>150000)throw new Error('Draft file is too large.');
   const parsed=readDraft(await file.text(),catalog,field);
   if(items.length){pending=parsed;$('confirmBox').hidden=false;}
   else acceptImport(parsed);
  }catch(e){status('Draft not opened: '+e.message,'error');}
 };
 $('confirm').onclick=()=>{if(pending)acceptImport(pending);pending=null;$('confirmBox').hidden=true;};
 $('keep').onclick=()=>{pending=null;$('confirmBox').hidden=true;status('Kept your current draft.');};

 return Promise.all([
  response('../world/overworld-light.json','json'),response('../asset-studio/studio.json','json'),
  response('../world/light-field.bin','arrayBuffer'),image('../world/overworld-light.png'),
  image('../world/light-collision-overview.png'),
 ]).then(([world,studio,bytes,mapImage,collisionImage])=>{
  if(world.world!=='light'||world.size!==4096||world.tileSize!==512||world.screens.length!==64||
     !world.screens.every((s,i)=>i===s.id&&s.x===(i%8)*512&&s.y===Math.floor(i/8)*512)||
     bytes.byteLength!==6*CELLS*CELLS||mapImage.width!==4096||mapImage.height!==4096||
     collisionImage.width!==2048||collisionImage.height!==2048)throw Error('Atlas or collision grid did not match the Light World.');
  field=new Uint8Array(bytes,0,CELLS*CELLS);catalog=makeCatalog(studio);atlas=mapImage;ink=collisionImage;
  if(!catalog.size)throw Error('The shared asset catalog is empty.');
  $('screen').replaceChildren();$('asset').replaceChildren();
  for(const s of world.screens)addOption($('screen'),String(s.id),s.id+' · '+s.name);
  for(const a of catalog.values())addOption($('asset'),a.id,a.name);
  let startup='';$('asset').value=catalog.keys().next().value;
  try{const saved=env.localStorage.getItem(STORAGE_KEY);if(saved)items=readDraft(saved,catalog,field);}
  catch{startup='The saved draft did not match this version of the atlas. It has not been changed.';}
  ready=true;$('asset').disabled=$('screen').disabled=$('export').disabled=false;
  const request=new URLSearchParams(env.location.search).get('screen');
  const initial=request!==null&&/^\d+$/.test(request)&&screenOf(...screenOriginSafe(Number(request)))>=0?Number(request):items[0]?.screen??27;
  recalcId();setScreen(initial);
  if(startup)status(startup,'warn');
  $('loaded').textContent='64 screens loaded';
  return true;
 }).catch(e=>{validation(e.message+' Reload to try again.','error');return false;});
}
function screenOriginSafe(id){return Number.isInteger(id)&&id>=0&&id<64?screenOrigin(id):[Infinity,Infinity];}
if(typeof document!=='undefined')connectEditor(document,window);
