import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const d=process.argv[2],html=fs.readFileSync(d+'/index.html','utf8'),bytes=new Uint8Array(fs.readFileSync(d+'/world/light-field.bin'));
const a=html.indexOf('const WIDE_LIGHT='),b=html.indexOf('const conn=(()=>{',a);
const game=vm.runInNewContext(html.slice(a,b)+`
 const wide=makeWideLight(WIDE_LIGHT,bytes),shells=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,wide.height),room=shells.limits.find(p=>p.model.id==='link-home');
 const plan=linkHomePlan(room),layout=linkOpeningLayout(room,plan),c=plan.sources.find(p=>p.kind==='chest');
 const chest={room:260,index:0,x:(c.l+c.r)*.5,y:room.y+.006,z:(c.n+c.f)*.5,front:c.f,width:c.r-c.l,depth:c.f-c.n};
 function stand(x,z){return room.x0+.485<x&&x<room.x1-.485&&room.back+.395<z&&z<room.door-.12&&!linkHomeFloorBlocked(room,x,z,.145);}
 ({openingEquipment, handoffReach,handoffActorAnchor,romTextPlayback,room,layout,chest,stand,dungeonChestReach})
`,{bytes});
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
let state={v:1,world:'light',rupees:0,chests:{'260:0':true},lamp:true},writes=0;
const newRun=game.openingEquipment(()=>({data:state}),n=>{state=n;writes++});
assert.equal(newRun.has(),false);assert.equal(writes,0);
const p={ox:-16,oz:-16},n=game.handoffActorAnchor(p,{projectZ:(_,z)=>z,floorAt:()=>0});
assert.deepEqual([n.x,n.z,n.y],[-2,-8,-.026]);
assert(game.handoffReach({x:-2,z:-7.2,y:0},n,Math.PI));
assert(!game.handoffReach({x:-2,z:-7.2,y:0},n,0));
assert(!game.handoffReach({x:-2,z:-7.2,y:1},n,Math.PI));
const saved=JSON.parse(fs.readFileSync(d+'/world/link-home-story-reference.json','utf8'));
const msg=game.romTextPlayback(saved.messages['0e'],saved.text_wait_frames_by_argument);
let t=0,dialog='';
for(let page=0;page<12;page++){
 t+=5000;const f=msg.read(t);dialog+=f.text;
 if(f.done)break;
 assert(f.waiting);assert(msg.proceed());
}
assert(!newRun.has(),'reading the original dialogue must not grant the kit before confirmation');
assert(dialog.includes('sword and shield'));
assert(newRun.accept().ok&&newRun.has());assert.equal(writes,1);
assert(newRun.accept().duplicate&&writes===1&&state.lamp&&state.chests['260:0']);
assert(game.openingEquipment(()=>({data:state}),()=>{throw Error('already acquired')}).has());
const retry=game.openingEquipment(()=>({data:{}}),()=>{throw Error('blocked')});
assert(!retry.accept().ok&&!retry.has(),'failed persistence cannot equip the kit');
const x0=game.layout.floor.x,z0=game.layout.floor.z, seen=new Set(['0,0']), queue=[[0,0]];
let approach=null;
for(let i=0;i<queue.length;i++){
 const [u,v]=queue[i],x=x0+u*.045,z=z0+v*.045;
 if(game.dungeonChestReach({x,y:game.room.y,z},game.chest,Math.PI)){approach=[x,z];break;}
 for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const y1=u+du,z1=v+dv,key=y1+','+z1;
  if(!seen.has(key)&&game.stand(x0+y1*.045,z0+z1*.045)){seen.add(key);queue.push([y1,z1]);}
 }
}
assert(approach,'Must be able to reach the real house chest from the bedroom spawn');
assert.match(html,/adventureKey=openingPlaythrough\?OPENING_SAVE_KEY:LIGHT_SAVE_KEY/);
assert.match(html,/if\(!storyGearReady\(\)\)return false;\s+if\(!touchActor.swordDrawn\)/);
assert.match(html,/hasGear:conn.storyGearReady\(\)/);
assert.match(html,/label:'Talk to Uncle',call:beginPassageTalk/);
assert.match(html,/if\(openingGear.has\(\)\)\{\s+const p=PALACE_HOLE.portal/);
console.log({houseChestApproach:approach,nativePassageDialog:true,storyEquipmentOneTime:true});
