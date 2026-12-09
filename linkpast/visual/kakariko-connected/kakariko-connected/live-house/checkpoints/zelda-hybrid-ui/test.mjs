import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [file,css]=process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8'));
const js=[...file.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function hybridStats'));
new vm.Script(js);
const part=js.slice(js.indexOf(' function hybridStats'),js.indexOf(' function hybridCell'));
const api=vm.runInNewContext(part+'\n({hybridStats,hybridStockLabel})');
for(const [saved,armed,amount] of [[{},false,'000'],[{rupees:14,lamp:true},false,'014'],[{rupees:999},true,'999'],[{rupees:1200},false,'999'],[{rupees:-3},true,'000']]){
 const stats=api.hybridStats(saved,armed);
 assert.equal(api.hybridStockLabel(stats),amount);
 assert.equal(stats.armed,armed);
 assert.equal(stats.lamp,!!saved.lamp);
}
assert.equal(api.hybridStats({magic:256},false).magic,128);
assert.equal(api.hybridStats({bombs:4},false).bombs,4);
assert.equal(api.hybridStats({heartPieces:3},false).heartPieces,3);
assert.match(js,/hybridPlay=compactPlay&&new URLSearchParams\(location.search\).get\('ui'\)!=='compact'/);
assert.match(js,/hybridStats\(lightSave.get\(\).data,storyGearReady\(\)\)/);
assert.match(js,/\['Equipment','Map & view','Controls'\]/);
assert.match(js,/pages\[i\]\.hidden=i!==index;toggles\[i\]\.setAttribute\('aria-pressed'/);
assert.match(js,/menuAction\('Map','Open the original map',\(\)=>!worldToggle.hidden,\(\)=>worldToggle.click\(\)\)/);
assert.match(js,/knifeHearts.children\[i\].style.setProperty\('--health-cap'/);
assert.match(js,/function restore|function updateGroundCamera/);
assert.match(css,/clip-path:inset\(0 var\(--health-cap\) 0 0\)/);
assert.match(css,/hybrid-pause #hybrid-gear li/);
console.log('Passed: hybrid resource counters, save and equipment gates, pause navigation, fractional hearts, compact fallback and syntax.');

// Execute the actual menu functions against a small DOM/event test double.
// This covers the transition sequence even in a non-WebGL test process.
class Node {
  constructor(name){this.name=name;this.hidden=false;this.children=[];this.attrs={};
    this.events={};this.classList={add(){}};this.textContent='';}
  append(...nodes){for(const n of nodes){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);this.children.push(n);n.parent=this;}}
  insertBefore(node,other){const at=this.children.indexOf(other);assert(at>=0);this.children.splice(at,0,node);node.parent=this;}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  querySelector(name){return this.children.find(n=>n.name===name);}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(name,fn){this.events[name]=fn;}
  dispatchEvent(e){this.events[e.type]?.(e);}
}
const createElement=name=>new Node(name),padMenu=createElement('dialog'),help=createElement('p'),oldResume=createElement('button'),mapPage=createElement('div');
padMenu.append(help,oldResume,mapPage);
let saved={rupees:0}, equipped=false;
const lampLogic=js.match(/function openingLampEquipped\(data\)\{[\s\S]*?\n\}/)?.[0];
const openingLampEquipped=lampLogic?vm.runInNewContext(lampLogic+';openingLampEquipped'):()=>false;
const from=js.indexOf(' function hybridStats'),to=js.indexOf(' const allowed=',from);
vm.runInNewContext(js.slice(from,to)+'\nmountAdventurePause(mapPage);',{
 padMenu,help,mapPage,document:{createElement,createTextNode:s=>Object.assign(createElement('#text'),{textContent:s})},
 lightSave:{get:()=>({data:saved})},storyGearReady:()=>equipped,
 openingLampEquipped,changeOpeningLamp:()=>{saved={...saved,activeItem:openingLampEquipped(saved)?null:'lamp'};},Event,
 btn:(name,aria,run)=>Object.assign(createElement('button'),{textContent:name,activate:run})
});
const panels=Object.fromEntries(padMenu.children.filter(e=>e.id).map(e=>[e.id,e]));
const switches=padMenu.children.find(e=>e.className==='hybrid-switch').children;
const values=()=>panels['hybrid-gear'].children[0].children.map(row=>row.children[2].textContent);
padMenu.events['game-pause']();
assert.deepEqual(values(),['Not yet','Not yet','Not yet','000']);
assert.equal(panels['hybrid-gear'].hidden,false);
switches[1].activate();assert.equal(mapPage.hidden,false);assert.equal(panels['hybrid-gear'].hidden,true);
switches[2].activate();assert.equal(panels['hybrid-help'].hidden,false);assert.equal(mapPage.hidden,true);
assert.equal(switches[2].attrs['aria-pressed'],'true');
saved={rupees:15,lamp:true,bombs:3,heartPieces:1};equipped=true;
padMenu.events['game-pause']();
assert.deepEqual(values(),['Owned','Owned','Owned','015','3','1 / 4']);
assert.equal(panels['hybrid-gear'].hidden,false);assert.equal(panels['hybrid-help'].hidden,true);
console.log('Passed: opened real Pause menu logic, switched pages, and refreshed before/after story equipment.');

if(lampLogic){
 const e=panels['hybrid-gear'].children.find(n=>n.className==='opening-lamp-equip');
 assert(e&&!e.hidden&&e.textContent==='Stow Lamp');
 e.activate();assert.equal(saved.activeItem,null);assert.equal(e.textContent,'Equip Lamp');
 e.activate();assert.equal(saved.activeItem,'lamp');assert.equal(e.textContent,'Stow Lamp');
 assert.match(panels['hybrid-gear'].children.find(n=>n.className==='opening-lamp-help').textContent,/Y · Lamp equipped/);
 console.log('Passed real Pause-menu Lamp slot and equip/stow transitions.');
}
