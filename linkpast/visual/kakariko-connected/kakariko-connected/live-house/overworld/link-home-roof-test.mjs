import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const [site,dump]=process.argv.slice(2);
const html=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const closure=html.slice(html.indexOf(' let roofView=null;'),html.indexOf(' const linkHomeDoor=makeLinkHomeDoor();'));
const code=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
const game=vm.runInNewContext(code+
 'const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");'+
 '({room,fire:linkHomeHearth(room),floor:linkHomeFloor(room),furn:linkHomeFurniture(room),'+
 ' emit:(cut)=>{const a=[];emitSpriteBuilding(room.model,w.height,(q,n,c,k)=>{for(const i of [0,1,2,0,2,3])a.push(...q[i],...c,k,...n);},cut);return a;}})',{bytes});
const {room,fire}=game,v=game.emit(null),cut=game.emit('south');
let underside=0,fascia=0,highest=0,woodUnder=0;
for(let i=0;i<v.length;i+=10){
 assert(v.slice(i,i+10).every(Number.isFinite));
 highest=Math.max(highest,v[i+1]);
 if(v[i+1]>room.y+2.4&&v[i+8]<-.51&&v[i+6]===60)woodUnder++;
 if(v[i+1]>room.y+2.07&&v[i+6]===3.25)fascia++;
 if(v[i+1]>room.y+2.07&&v[i+6]===60)underside++;
}
assert(woodUnder>40&&underside>300&&fascia>230);
assert(highest>room.y+3.51&&highest<fire.top,'Preserve the roof silhouette below the chimney');
assert(!cut.some((x,i)=>i%10===6&&x===3.25),'Cutaway remains clear');
assert(!html.includes('roofView&&cameraMode===\'fps\'&&shellInside()'),'Normal indoor first person shows the roof too');
const logs=[];
let inRoom=true,button={setAttribute(k,v){this[k]=v;}};
const ctx=vm.createContext({
 document:{createElement:()=>button},$:()=>({append(){}}),shellInside:()=>inRoom?{model:{id:'link-home'}}:null,
 refresh(){},updateGroundCamera(){},assert,logs
});
const test=vm.runInContext('let cameraMode="third",yaw=.33,pitch=-.42,dirty=false;'+
 'function setCameraMode(mode,keep){assert(keep);logs.push(mode);cameraMode=mode;}'+closure+
 '({click:()=>roofButton.onclick(),refreshLinkRoof,read:()=>({cameraMode,yaw,pitch,active:!!roofView})})',ctx);
test.refreshLinkRoof();
assert.equal(button.textContent,'Roof view');assert.equal(button.hidden,false);
test.click();test.refreshLinkRoof();
assert.equal(test.read().cameraMode,'fps');assert(test.read().pitch>.75);
assert.equal(button.textContent,'Back to cutaway');
inRoom=false;test.refreshLinkRoof();
assert.equal(button.hidden,true);assert.equal(test.read().cameraMode,'third');assert.equal(test.read().pitch,-.42);
assert.deepEqual(logs,['fps','third']);
if(dump)fs.writeFileSync(dump,Buffer.from(Float32Array.from([...v,...game.floor.v,...game.furn.v]).buffer));
console.log({outerRoofVertices:fascia,woodenUndersideVertices:woodUnder,outerRidge:highest-room.y,
 roofViewPreservesPosition:true,cutawayStillAvailable:true});
