import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const [site,dump]=process.argv.slice(2);
const html=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const closure=html.slice(html.indexOf(' let roofCutaway=false,roofPitch=null;'),html.indexOf(' const linkHomeDoor='));
const code=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
const game=vm.runInNewContext(code+
 'const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");'+
 '({room,fit:linkHomeRoofCamera,cut:linkHomeRoofCut,fire:linkHomeHearth(room),keep:typeof linkHomeRoofChimneyClearance==="function"?linkHomeRoofChimneyClearance(room):null,floor:linkHomeFloor(room),furn:linkHomeFurniture(room),'+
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

const rayOutside={x:room.x,y:room.y+1.12,z:room.door+2.0};
const before={x:room.x,z:room.door+.10},after={x:room.x,z:room.door-.10};
const A=game.fit(room,before,rayOutside,-.082,0,true),B=game.fit(room,after,rayOutside,-.082,0,true);
assert.equal(B.blend,1);assert(B.eye.z<room.door&&B.eye.y<room.y+1.1&&B.pitch>.35);
assert(Math.hypot(A.eye.x-B.eye.x,A.eye.z-B.eye.z)<.04,'No sudden camera jump at the threshold');
assert.equal(game.cut(room,before,rayOutside,false,1,'third',false),'south');
assert.equal(game.cut(room,after,B.eye,true,1,'third',false),null,'Full roof in ordinary walk mode');
assert.equal(game.cut(room,after,B.eye,true,1,'third',true),'south','Cutaway stays available');
assert.equal(game.fit(room,after,rayOutside,-.082,0,false).eye,rayOutside,'Cutaway keeps the normal camera');
let inRoom=true;
const buttons=[];
const modeContext={cameraMode:'third',walker:after,findLinkHome:()=>room};
const ctx=vm.createContext({
 ...modeContext,document:{createElement:()=>({setAttribute(k,v){this[k]=v;}})},$:()=>({append(b){buttons.push(b);}}),shellInside:()=>inRoom?{model:{id:'link-home'}}:null,
 refresh(){},updateGroundCamera(){}
});
const test=vm.runInContext('let dirty=false;'+closure+
 '({click:()=>roofButton.onclick(),refreshLinkRoof,read:()=>roofCutaway})',ctx);
const [button]=buttons;
test.refreshLinkRoof();assert.equal(button.textContent,'Cutaway');assert.equal(test.read(),false);
test.click();test.refreshLinkRoof();assert.equal(button.textContent,'Show roof');assert.equal(test.read(),true);
inRoom=false;test.refreshLinkRoof();assert.equal(button.hidden,true);assert.equal(test.read(),false);

const L=room.x0,R=room.x1,N=room.back,F=room.front,base=room.y+2.03;
const g=i=>.83*i/9+.17*(i/9)**2;
function skin(x,z){
 const u=Math.max(0,Math.min(1,(x-L)/((R-L)*.17),(R-x)/((R-L)*.17),(z-N)/((F-N)*.26),(F-z)/((F-N)*.26)));
 let i=0;while(i<8&&g(i+1)<u)i++;
 const y=j=>Math.sin(j/9*Math.PI*.48)*1.53;
 return base-.13+y(i)+(y(i+1)-y(i))*(u-g(i))/(g(i+1)-g(i));
}
let frame=0,above=-Infinity;
for(let i=0;i<v.length;i+=10){
 if(v[i+6]!==61)continue;
 const [x,y,z]=v.slice(i,i+3);above=Math.max(above,y-skin(x,z));frame++;
 const k=game.keep??[fire.l-.09,fire.r+.09,fire.rear-.045,fire.inner+.120];
 assert(x<=k[0]+.003||x>=k[1]-.003||z<=k[2]+.002||z>=k[3]-.003,
  'No framing inside chimney keepout');
 assert(y>=room.y+1.58,'No timber at walking or furnishing height');
}
assert(frame>1300&&above<-.010,JSON.stringify({above,frame}));
function box(data,a,b){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=a;i<b;i+=10)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],data[i+j]);hi[j]=Math.max(hi[j],data[i+j]);}
 return {lo,hi};
}
const fixtures=game.furn.parts.filter(p=>p.kind!=='hearth').map(p=>({kind:p.kind,...box(game.furn.v,p.start*10,(p.start+p.count)*10)}));
for(let i=0;i<v.length;i+=30){
 if(v[i+6]!==61)continue;
 const b=box(v,i,i+30);
 if(game.keep){const k=game.keep;
  assert(b.hi[0]<=k[0]+.003||b.lo[0]>=k[1]-.003||b.hi[2]<=k[2]+.003||b.lo[2]>=k[3]-.003,
   'No roof-frame triangle enters the masonry reveal');
 }
 for(const f of fixtures)assert(![0,1,2].every(j=>b.hi[j]>f.lo[j]+.005&&b.lo[j]<f.hi[j]-.005),f.kind+' intersects framing');
}
if(dump)fs.writeFileSync(dump,Buffer.from(Float32Array.from([...v,...game.floor.v,...game.furn.v]).buffer));
console.log({outerRoofVertices:fascia,woodenUndersideVertices:woodUnder,frameVertices:frame,
 peakFramingAboveSkin:above,ordinaryWalkShowsRoof:true,cutawayStillAvailable:true});
