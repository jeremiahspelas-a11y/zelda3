export const GRID = Object.freeze({origin:Object.freeze([-32,-128]),screensPerSide:8,screenSize:32,spritePixelsPerUnit:16,collisionCellsPerUnit:2});
export const SIZE = GRID.screensPerSide*GRID.screenSize;
export const CELLS = SIZE*GRID.collisionCellsPerUnit;
export const LIMIT = 300;
export const STORAGE_KEY = 'kakariko-modular-layout-v1';
export const SCHEMA = 'kakariko.layout-draft';
export const SPECS=Object.freeze([
 ['tree','Rooted oak','#81bd74'],['bush','Layered bush','#a0cb78'],['fence','Post fence','#e5a76b'],
 ['small','Small stone','#c8ced2'],['large','Large stone','#adbcca'],['pile','Stone pile','#b5adbd'],
 ['door','Cottage door','#e7a35d',true],['palace','Castle doors','#b2b4ff',true],
 ['sanctuary','Sanctuary door','#e4bde8',true],['watergate','Watergate arch','#8cd4e2',true],
]);
export function makeCatalog(studio){
 const catalog=new Map();
 for(const [id,name,color,needsWall=false] of SPECS){
  const model=studio?.[id],variant=model?.hasTrial?'trial':'base',dim=variant==='trial'?model?.trialDim:model?.dim;
  if(!Array.isArray(dim)||dim.length!==3||!dim.every(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[1]>r[0]))continue;
  catalog.set(id,{id,name,color,needsWall,variant,dim,preview:'../asset-studio/?asset='+id+'&view=orbit'});
 }
 return catalog;
}
const positive=(n,m)=>(n%m+m)%m;
export function screenOf(x,z){
 const u=x-GRID.origin[0], v=z-GRID.origin[1];
 return u>=0&&u<SIZE&&v>=0&&v<SIZE?Math.floor(u/32)+8*Math.floor(v/32):-1;
}
export function screenOrigin(id){
 if(!Number.isInteger(id)||id<0||id>=64)throw new Error('Invalid screen.');
 return [GRID.origin[0]+32*(id%8),GRID.origin[1]+32*Math.floor(id/8)];
}
export function pixelWorld(u,v){return [GRID.origin[0]+u/16,GRID.origin[1]+v/16];}
export function worldPixel(x,z){return [(x-GRID.origin[0])*16,(z-GRID.origin[1])*16];}
// Snap to the center of native 8 px cells rather than to their shared edge.
export function snapped(x,z){return [x,z].map(v=>Math.floor(v*2)/2+.25);}
const atCenter=v=>Number.isFinite(v)&&Math.abs(positive(v-.25,.5))<1e-8;
export function footprint(item,catalog){
 const {dim}=catalog.get(item.asset);
 const [ux,vx]=dim[0], [uz,vz]=dim[2];
 const corners=[[ux,uz],[vx,uz],[vx,vz],[ux,vz]].map(([x,z])=>{
  switch(item.rotation){
   case 90:return [item.x-z,item.z+x];
   case 180:return [item.x-x,item.z-z];
   case 270:return [item.x+z,item.z-x];
   default:return [item.x+x,item.z+z];
  }
 });
 return [Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),
         Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))];
}
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const blocked=k=>[1,2,3,0x0b,0x26,0x27,0x43,0x46].includes(k)||
 k>=0x50&&k<=0x5f||k>=0x10&&k<=0x13||k>=0x18&&k<=0x1b;
function constraint(code){
 if(code===8||code===9||code===10)return 'Water';
 if(code===0x20||code>=0xb0&&code<=0xbd)return 'Pit';
 if(code>=0x28&&code<=0x2f)return 'Ledge';
 if(code===0x22||code>=0x30&&code<=0x37)return 'Stairs';
 if(blocked(code))return 'Solid or occupied tile';
 if(code===0||code===0x40||code===0x48)return null;
 return 'Unclassified tile (0x'+code.toString(16)+')';
}
export function validate(item,items,catalog,field){
 const errors=[],warnings=[];
 const asset=catalog.get(item.asset);
 if(!asset||item.variant!==asset.variant)errors.push('Unknown asset or variant.');
 if(!atCenter(item.x)||!atCenter(item.z))errors.push('Pivot must fall at the center of a half-unit cell.');
 if(!Number.isInteger(item.screen)||screenOf(item.x,item.z)!==item.screen)errors.push('Pivot is outside its screen.');
 if(![0,90,180,270].includes(item.rotation))errors.push('Rotation needs to be 0°, 90°, 180°, or 270°.');
 if(item.ground!=='terrain'||item.y!==null)errors.push('Height must be resolved against terrain.');
 if(errors.length)return {errors,warnings};
 const b=footprint(item,catalog),[X,Z]=GRID.origin, eps=1e-8;
 if(b[0]<X||b[1]<Z||b[2]>X+SIZE||b[3]>Z+SIZE)errors.push('Footprint extends outside Light World.');
 else if(!field||field.length!==CELLS*CELLS)errors.push('Original collision data is unavailable.');
 else{
  const found=new Set();
  for(let j=Math.floor((b[1]-Z)*2);j<=Math.floor((b[3]-Z-eps)*2);j++)
   for(let i=Math.floor((b[0]-X)*2);i<=Math.floor((b[2]-X-eps)*2);i++){
    const why=constraint(field[j*CELLS+i]);if(why)found.add(why);
   }
  errors.push(...[...found].map(t=>t+' under footprint.'));
 }
 if(items.some(other=>other.id!==item.id&&overlap(b,footprint(other,catalog))))errors.push('Footprint overlaps another draft piece.');
 if(asset.needsWall)warnings.push('Door or arch needs a matching wall and opening test in 3D.');
 return {errors,warnings};
}
export function makePlacement(asset,x,z,rotation,id){
 [x,z]=snapped(x,z);
 return {id,asset:asset.id,variant:asset.variant,x,z,y:null,ground:'terrain',rotation,screen:screenOf(x,z)};
}
export function draft(placements){return {schema:SCHEMA,version:1,world:'light',intent:'add-only-review',grid:GRID,placements};}
export function readDraft(raw,catalog,field){
 if(typeof raw!=='string'||raw.length>150000)throw new Error('Draft file is too large.');
 const a=JSON.parse(raw);
 if(a?.schema!==SCHEMA||a.version!==1||a.world!=='light'||a.intent!=='add-only-review'||
    !Array.isArray(a.placements)||a.placements.length>LIMIT)
   throw new Error('Not a supported Light World layout draft.');
 for(const k of Object.keys(GRID))if(JSON.stringify(a.grid?.[k])!==JSON.stringify(GRID[k]))throw new Error('Draft grid does not match this atlas.');
 const ids=new Set(),items=a.placements.map(p=>{
  if(!p||typeof p.id!=='string'||!/^p[1-9][0-9]{0,8}$/.test(p.id)||ids.has(p.id))
   throw new Error('Missing or duplicate draft identity.');
  ids.add(p.id);
  const {id,asset,variant,x,z,y,ground,rotation,screen}=p;
  if(!catalog.has(asset))throw new Error('Unrecognized asset: '+String(asset).slice(0,50));
  return {id,asset,variant,x,z,y,ground,rotation,screen};
 });
 for(const p of items){
  const {errors}=validate(p,items,catalog,field);
  if(errors.length)throw new Error(p.id+' '+errors.join(' '));
 }
 return items;
}
