import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(root+'sanctuary-elevation/index.html','utf8');
const sample=html.match(/<script>([\s\S]+)<\/script>/)[1];
const labels=['sprite','collision','grades'].map(mode=>({dataset:{mode},setAttribute(k,v){this[k]=v;}})), pins=Array.from({length:4},()=>({hidden:true})), draws=[],key={};
const ctx={drawImage(img,...rect){draws.push([img.src,...rect]);},beginPath(){},closePath(){},fill(){},stroke(){},lineTo(){},moveTo(){},fillRect(){},strokeRect(){},clearRect(){}};
const document={querySelector(q){return q==='canvas'?{getContext:()=>ctx}:key;},querySelectorAll(q){return q==='.pin'?pins:labels;}};
class Image{complete=true;naturalWidth=4096;set src(s){this._src=s;this.onload?.();}get src(){return this._src;}}
vm.runInNewContext(sample,{document,Image});
assert.match(key.textContent,/Original sprites/);
labels[1].onclick();assert.equal(labels[1]['aria-pressed'],'true');assert.match(key.textContent,/directional ledge/);
assert.deepEqual(draws.at(-1),['../world/light-collision-overview.png',640,480,384,288,0,0,768,576]);
labels[2].onclick();assert(pins.every(x=>!x.hidden));assert.match(key.textContent,/raised shelf/);
labels[0].onclick();assert(pins.every(x=>x.hidden));assert.deepEqual(draws.at(-1),['../world/overworld-light.png',1280,960,768,576,0,0,768,576]);
assert(html.includes('start=sanctuary-yard&amp;overlay=1'));
console.log('Elevation review switches original sprites, native collision, and interpreted grades at identical registration.');
