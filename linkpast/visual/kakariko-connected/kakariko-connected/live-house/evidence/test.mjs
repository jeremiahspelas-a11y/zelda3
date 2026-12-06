import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const html=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/area-evidence/index.html','utf8');
assert.match(html,/name="viewport"/);
const dom=new Map(),btns=[{dataset:{mode:'sprite'}},{dataset:{mode:'collision'}},{dataset:{mode:'fences'}},{dataset:{mode:'assets'}}],paint=[];
class El{attr={};options=[];children=[];add(p){this.options.push(p)}setAttribute(k,v){this.attr[k]=v}append(n){this.children.push(n)}replaceChildren(){this.children=[]}}
class Image{complete=true;naturalWidth=2048;src=''}
for(const b of btns)b.setAttribute=(k,v)=>{b[k]=v};
function querySelector(k){
 if(!dom.has(k))dom.set(k,new El());
 const n=dom.get(k);
 if(k==='canvas')n.getContext=()=>({clearRect(){paint.length=0},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},drawImage(im,...p){paint.push([im.src,...p])}});
 return n;
}
const src=html.split('<script>')[1].split('</script>')[0];
const c={document:{querySelector,querySelectorAll:()=>btns,createElement:()=>new El()},URLSearchParams,
 location:{search:'?screen=27'},Image,Option:class{constructor(t,v){this.label=t;this.value=v;}}};
vm.runInNewContext(src,c);
const s=querySelector('#screen');assert.equal(s.options.length,64);
assert.equal(querySelector('#doors').hidden,false);assert.equal(querySelector('#door-list').children.length,5);
assert.match(querySelector('#record').innerHTML,/early tower barrier/);
assert.match(querySelector('#play').href,/start=castle-garden/);
btns[1].onclick();
assert.equal(btns[1]['aria-pressed'],'true');assert.equal(paint.length,2);
assert.deepEqual(paint[0].slice(1),paint[1].slice(1));
for(let id=0;id<64;id++){
 s.value=id;s.onchange();
 assert.deepEqual(paint[0].slice(1,3),[(id%8)*256,Math.floor(id/8)*256]);
 assert.equal(querySelector('#doors').hidden,id!==27);
 assert.equal(querySelector('#record').innerHTML.includes('Indexed'),![19,20,21,24,27,28,29,34,35,36,37,44,45,46].includes(id));
}
s.value=35;s.onchange();assert.equal(btns[2].hidden,false);btns[2].onclick();
assert.match(querySelector('#caption').textContent,/Dots: post bases/);
s.value=34;s.onchange();assert.equal(btns[2].hidden,true);assert.equal(btns[0]['aria-pressed'],'true');
s.value=27;s.onchange();assert.equal(btns[3].hidden,false);btns[3].onclick();
assert.match(querySelector('#caption').textContent,/White: flowers/);
assert.equal(querySelector('#picked').hidden,false);
s.value=28;s.onchange();assert.equal(btns[3].hidden,false);assert.equal(btns[3]['aria-pressed'],'true');
assert.match(querySelector('#record').innerHTML,/66 native bush stamps/);
assert.match(querySelector('#play').href,/start=castle-east-garden/);
s.value=45;s.onchange();assert.equal(btns[3].hidden,false);assert.match(querySelector('#play').href,/start=eastern-stone-bridge/);
s.value=20;s.onchange();assert.equal(btns[2].hidden,false);assert.match(querySelector('#play').href,/screen=20/);
s.value=28;s.onchange();assert.equal(btns[2].hidden,false);
console.log('64 selectable registered sprite/collision views; Castle, Well and Sanctuary are explicitly separated from pending reviews.');
