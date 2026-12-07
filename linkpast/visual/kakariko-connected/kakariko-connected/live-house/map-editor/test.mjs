import assert from 'node:assert/strict';
import fs from 'node:fs';
import {connectEditor} from './editor.mjs';
import {GRID,CELLS,STORAGE_KEY,makeCatalog,screenOf,screenOrigin,worldPixel,pixelWorld,footprint,makePlacement,validate,draft,readDraft} from './model.mjs';

const dir=process.argv[2]??'kakariko-reference/private-site/dist/connected-village';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const asset=(p)=>fs.readFileSync(dir+'/'+p);
const world=JSON.parse(asset('world/overworld-light.json')),studio=JSON.parse(asset('asset-studio/studio.json'));
const bytes=asset('world/light-field.bin'); assert.equal(bytes.length,6*CELLS**2);
const field=new Uint8Array(bytes.subarray(0,CELLS*CELLS));
const catalog=makeCatalog(studio);assert.equal(catalog.size,10);assert.equal(catalog.get('tree').variant,'trial');
assert.equal(catalog.get('small').variant,'base');
for(const s of world.screens){
 const p=screenOrigin(s.id);assert.equal(screenOf(...p),s.id);
 assert.deepEqual(worldPixel(...p),[s.x,s.y]);assert.deepEqual(pixelWorld(s.x,s.y),p);
}
assert.deepEqual(GRID.origin,[-32,-128]);assert.equal(screenOf(224,128),-1);
const hedge=makePlacement(catalog.get('small'),91.25,-11.25,0,'p1');
assert.match(validate(hedge,[],catalog,field).errors.join(' '),/Solid/);
const dry=new Uint8Array(CELLS**2),q=makePlacement(catalog.get('door'),2.25,3.25,0,'p1');
const rotated=footprint({...q,rotation:90},catalog),before=footprint(q,catalog);
assert(Math.abs(rotated[3]-rotated[1]-(before[2]-before[0]))<1e-8);
assert(!validate(q,[],catalog,dry).errors.length);assert(validate(q,[],catalog,dry).warnings.length);
assert(validate({...q,id:'p2'},[q],catalog,dry).errors.some(e=>e.includes('overlaps')));
assert.throws(()=>readDraft(JSON.stringify(draft([q,q])),catalog,dry),/duplicate/);
assert.throws(()=>readDraft(JSON.stringify(draft([{...q,y:2}])),catalog,dry),/terrain/);
assert.throws(()=>readDraft(JSON.stringify(draft([{...q,asset:'evil'}])),catalog,dry),/asset/);
assert.deepEqual(readDraft(JSON.stringify(draft([q])),catalog,dry),[q]);

// Browser API harness: actual handlers with a 340 CSS px map, real atlas
// metadata, native collision data, and the delivered source art dimensions.
const dimensions=path=>{
 const png=asset(path.replace('../',''));assert.equal(png.toString('ascii',1,4),'PNG');
 return [png.readUInt32BE(16),png.readUInt32BE(20)];
};
const crops=[],noop=()=>{};
const ctx=new Proxy({drawImage:(image,...bounds)=>crops.push([image.src,...bounds])},{get:(o,k)=>o[k]??noop});
class Element{
 constructor(tag){this.tag=tag;this.value='';this.textContent='';this.checked=false;this.children=[];this.dataset={};this.handlers={};}
 append(o){this.children.push(o);if(this.tag==='select'&&this.children.length===1)this.value=o.value;}
 replaceChildren(){this.children=[];if(this.tag==='select')this.value='';}
 setAttribute(k,v){this[k]=v;}
 getContext(){return ctx;}
 getBoundingClientRect(){return {left:15,top:80,width:340,height:340};}
 addEventListener(k,fn){this.handlers[k]=fn;}
 click(){this.onclick?.();if(this.tag==='a'&&this.download)downloads.push(this.download);}
}
const store=new Map(),downloads=[];
const ids=['screen','asset','pieces','rotation'];
const elements=new Map([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Element(ids.includes(id)?'select':'generic')]));
const get=id=>elements.get(id);get('rotation').value='0';get('sprites').checked=true;get('confirmBox').hidden=true;
const doc={getElementById:get,createElement:tag=>new Element(tag)};
let exported;
const env={
 fetch:async path=>({ok:true,json:async()=>JSON.parse(asset(path.replace('../',''))),
  arrayBuffer:async()=>Uint8Array.from(asset(path.replace('../',''))).buffer}),
 Image:class{set src(path){this.path=path;[this.width,this.height]=dimensions(path);queueMicrotask(()=>this.onload());}get src(){return this.path;}},
 localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
 Blob,URL:{createObjectURL(blob){exported=blob;return 'blob:smoke';},revokeObjectURL:noop},setTimeout:fn=>fn(),
 location:{search:'?screen=27'},
};
assert.equal(await connectEditor(doc,env),true);
assert.equal(get('screen').value,'27');assert.equal(get('screen').children.length,64);
assert.deepEqual(crops.at(-1),['../world/overworld-light.png',1536,1536,512,512,0,0,512,512]);
get('collision').checked=true;get('collision').onchange();
assert.deepEqual(crops.at(-1),['../world/light-collision-overview.png',768,768,256,256,0,0,512,512]);
get('asset').value='small';get('asset').oninput();
const tap=(x,z,screen)=>{
 const [sx,sz]=screenOrigin(screen);get('map').handlers.click({clientX:15+(x-sx)*340/32,clientY:80+(z-sz)*340/32});
};
tap(91.25,-11.25,27);assert.equal(get('place').disabled,true);
const clear=[];
for(let z=-31.75;z<0;z+=2)for(let x=64.25;x<96;x+=2){
 const p=makePlacement(catalog.get('small'),x,z,0,'p1');
 if(!validate(p,[],catalog,field).errors.length)clear.push(p);
}
assert(clear.length>2);
tap(clear[0].x,clear[0].z,27);assert.equal(get('place').disabled,false);
get('place').click();assert.equal(get('count').value,'1');
let saved=()=>JSON.parse(store.get(STORAGE_KEY)).placements;
assert.deepEqual(saved(),[clear[0]]);
get('move').click();tap(clear[1].x,clear[1].z,27);get('place').click();
assert.deepEqual(saved(),[clear[1]]);
get('export').click();assert.equal(downloads.at(-1),'kakariko-light-world-layout.json');
assert.deepEqual(readDraft(await exported.text(),catalog,field),[clear[1]]);
get('import').files=[{size:exported.size,text:()=>exported.text()}];
await get('import').onchange();assert.equal(get('confirmBox').hidden,false);get('keep').click();
assert.deepEqual(saved(),[clear[1]]);
get('remove').click();assert.equal(get('count').value,'0');assert.deepEqual(saved(),[]);
get('import').files=[{size:exported.size,text:()=>exported.text()}];
await get('import').onchange();assert.deepEqual(saved(),[clear[1]]);
assert.equal(await connectEditor(doc,env),true);
assert.equal(get('count').value,'1','page startup reloads the saved valid draft');
assert.match(get('play').href,/screen=27/);assert.match(get('studio').href,/asset-studio/);
console.log('Editor loads all 64 registered screens, rejects the native Rosehedge, places and moves on real dry cells, exports/imports, deletes, and reloads a saved draft.');
