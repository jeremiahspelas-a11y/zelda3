import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const site=process.argv[2]??'kakariko-reference/private-site/dist/connected-village';
const rom=process.argv[3]??'kak-source/assets';
const html=fs.readFileSync(site+'/index.html','utf8');
const bytes=fs.readFileSync(site+'/world/light-field.bin');
const src=(type,id)=>fs.readFileSync(`${rom}/${type}/${type}-${id}.yaml`,'utf8');
const entrance=(s,x,y,id)=>assert.match(src('overworld',s),new RegExp(`x: ${x}, y: ${y}, entrance_id: ${id}\\b`));
const arrival=(r,id,x,y)=>assert.match(src('dungeon',r),new RegExp(`entrance_index: ${id}\\n(?:(?!entrance_index:)[\\s\\S])*?player_xy: \\[${x}, ${y}\\]`));
let validated=0;
for(const [screens,matches] of [[44,[[11,15,1,260,376,472]]],[24,[[5,12,128,47,97,393],[5,13,128,47,97,393],[11,12,57,47,376,472],[40,55,66,259,120,472],[40,49,67,259,120,32],[51,39,68,259,376,472],[38,10,13,242,376,472],[42,10,14,243,120,472],[52,26,62,257,120,472],[12,22,63,257,376,472]]],[34,[[16,13,17,227,120,472],[18,15,126,227,376,381],[18,16,126,227,376,381]]],[27,[[44,13,50,85,120,472],[56,10,125,85,415,150]]],[43,[[24,6,113,294,120,472]]]]){
 for(const [x,y,id,r,ix,iy] of matches){entrance(screens,x,y,id);arrival(r,id,ix,iy);validated++;}
}
assert.match(src('dungeon',260),/starting_point_index: 0[\s\S]*?player_xy: \[376, 376\]/);
const world=JSON.parse(html.match(/const CONNECTED_WORLD=(.*);/)[1]);
const route=(a,b)=>world.routes.some(([x,y])=>a===x&&b===y||a===y&&b===x);
assert(route(25,17)&&route(17,18)&&route(18,26)&&!route(25,26));
const at=html.indexOf('const WIDE_LIGHT=');
const field=vm.runInNewContext(html.slice(at,html.indexOf('const conn=(()=>{',at))+
 '\nmakeWideLight(WIDE_LIGHT,bytes,id=>[16,17].includes(id)?2.20513:0,"radial")',{bytes});
function east(a,b){
 const B=field.segments[b],open=[];
 for(let n=0;n<64;n++){
  const z=B.oz+.25+n*.5,x=B.ox;
  if(!field.canStand(x-.3,z,.22)||!field.canStand(x+.3,z,.22))continue;
  const p={x:x-.3,z,y:field.height(x-.3,z)},q={x:x+.3,z,y:field.height(x+.3,z)};
  const out=field.step(p,.6,0),back=field.step(q,-.6,0);
  if(!out.reason&&!back.reason&&field.idAt(out.x,out.z)===b&&field.idAt(back.x,back.z)===a)open.push(z);
 }
 return open;
}
assert.deepEqual(east(25,26),[]);
assert(east(26,27).includes(-12.25));
console.log(validated,'native entrance/spawn checks; route registry detours via 17/18; West Woods east seam clear at',east(26,27));
