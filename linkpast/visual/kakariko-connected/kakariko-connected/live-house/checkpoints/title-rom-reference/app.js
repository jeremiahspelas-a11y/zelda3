const $=id=>document.getElementById(id);
let frames=[],index=0,view=0;
function render(){
 const f=frames[index];if(!f)return;
 $('screen').value=f.id;$('scene').textContent=f.title;$('note').textContent=f.note;
 $('prev').disabled=index===0;$('next').disabled=index+1===frames.length;
 $('views').replaceChildren(...f.views.map(([name],j)=>{
  const b=document.createElement('button');b.type='button';b.textContent=name;
  b.setAttribute('aria-pressed',String(j===view));b.onclick=()=>{view=j;render()};return b;
 }));
 $('art').src=f.id+'/'+f.views[view][1];$('art').alt=f.title+' · '+f.views[view][0];
 $('meta').textContent=f.views[view][0]+' · cartridge frame '+f.frame+' · game state $'+f.state;
 $('raw').href=f.id+'/ppu.json';$('video').href=f.id+'/video-state.bin';
}
function go(n){if(n<0||n>=frames.length)return;index=n;view=0;render();history.replaceState(null,'','#'+frames[index].id)}
fetch('frames.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(data=>{
 frames=data;const groups=new Map();
 for(const f of frames){
  if(!groups.has(f.group)){const group=document.createElement('optgroup');group.label=f.group;groups.set(f.group,group);$('screen').append(group)}
  groups.get(f.group).append(new Option(f.title,f.id));
 }
 $('screen').onchange=e=>go(frames.findIndex(f=>f.id===e.target.value));
 $('prev').onclick=()=>go(index-1);$('next').onclick=()=>go(index+1);
 go(Math.max(0,frames.findIndex(f=>'#'+f.id===location.hash)));
}).catch(()=>{$('scene').textContent='The ROM captures could not load. Refresh to retry.'});
