import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [site,prev,dump]=process.argv.slice(2),bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function use(path){
 const html=fs.readFileSync(path,'utf8'),start=html.indexOf('const WIDE_LIGHT=');
 return vm.runInNewContext(html.slice(start,html.indexOf('const conn=(()=>{',start))+
 'const w=makeWideLight(WIDE_LIGHT,bytes),states=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height),r=states.limits.find(p=>p.model.id==="link-home");'+
 '({w,states,r,plan:linkHomePlan(r),floor:linkHomeFloor(r),mesh:linkHomeFurniture(r),'+
 ' hearth:typeof linkHomeHearth==="function"?linkHomeHearth(r):null,'+
 ' cut:typeof linkHomeCutaway==="function"?linkHomeCutaway:null,'+
 ' shell:(cut)=>{const a=[];emitSpriteBuilding(r.model,w.height,(q,n,c,k)=>{for(const i of [0,1,2,0,2,3])a.push(...q[i],...c,k,...n);},cut);return a;}})',{bytes});
}
const game=use(site+'/index.html'),{r,hearth,mesh,plan}=game;
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function hit(mesh,a,b){
 const d=sub(b,a);
 for(let i=0;i<mesh.length;i+=30){
  const A=mesh.slice(i,i+3),U=sub(mesh.slice(i+10,i+13),A),V=sub(mesh.slice(i+20,i+23),A);
  const p=cross(d,V),det=dot(U,p);if(Math.abs(det)<1e-8)continue;
  const w=sub(a,A),u=dot(w,p)/det;if(u<0||u>1)continue;
  const t=cross(w,U),v=dot(d,t)/det,depth=dot(V,t)/det;
  if(v>=0&&u+v<=1&&depth>.0001&&depth<.9999)return true;
 }
 return false;
}
assert(hearth.rear<r.back-.30 && hearth.top>r.y+3.70);
assert(hearth.lip-plan.N<.20);
const whole=game.shell(null),cut=game.shell('south');
for(const x of [r.x-1.85,r.x+1.85]){
 const a=[r.x,r.y+.90,r.door+.72],b=[x,r.y+.9,r.back+1.30];
 assert(!hit(whole,a,b),'Open doorway sees left/right in the hollow room');
 if(prev)assert(hit(use(prev).shell(null),a,b),'Previous house acted like a hallway');
}
const ahead=[r.x-.3,r.y+1.7,r.door+.72],across=[r.x-2,r.y+1.12,r.back+1.1];
assert(!hit(cut,ahead,across),'Approach cutaway permits a wider view of the room');
assert(!hit(whole,[hearth.x,r.y+.43,plan.N+.45],[hearth.x,r.y+.43,hearth.inner-.20]),'Back wall does not cover inset');
assert(hit(whole,[hearth.l-.20,r.y+.43,plan.N+.28],[hearth.l-.20,r.y+.43,hearth.rear]),'Adjacent north wall is still real');
const h=mesh.parts.find(a=>a.kind==='hearth'),v=mesh.v.slice(h.start*10,(h.start+h.count)*10);
assert(Math.max(...v.filter((v,i)=>i%10===1))>=hearth.top-.003);
assert(hit(v,[hearth.x,r.y+.44,plan.N+.24],[hearth.x,r.y+.44,hearth.rear-.02]),'Soottone firebox back is behind opening');
const outside={x:r.x,z:r.door+.85};
assert.equal(game.cut(r,outside,{x:r.x,y:r.y+1.2,z:r.door+3},false,1,'third'),'south');
assert.equal(game.cut(r,outside,{x:r.x,y:r.y+1.2,z:r.door+3},false,0,'third'),null);
assert.equal(game.cut(r,outside,{x:r.x,y:r.y+1.2,z:r.door+3},false,1,'fly'),null);
let x=hearth.x,z=hearth.rear-.20,pt={x,z,y:game.w.height(x,z)};
for(let i=0;i<12&&!pt.reason;i++)pt=game.states.move(pt,0,.025,(p,dx,dz)=>({...p,x:p.x+dx,z:p.z+dz}));
assert.equal(pt.reason,'Chimney');
if(dump){
 for(const [mode,V] of [['cut',cut],['full',whole]]){
  const packed=Float32Array.from([...V,...game.floor.v,...mesh.v]);
  fs.writeFileSync(dump+'-'+mode+'.bin',Buffer.from(packed.buffer));
 }
}
console.log({openSightlines:2,wideDoorApproach:true,recessBehindWall:hearth.inner-hearth.rear,
  chimneyAboveFloor:hearth.top-r.y,rearCollision:true});
