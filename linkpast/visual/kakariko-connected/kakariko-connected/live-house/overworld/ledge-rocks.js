// Only the two clusters on the southern edge of Link's House yard.
const LINK_LEDGE_ROCK_STAMPS=new Set([2176,2192,2256,2272,2288]);
const isLinkLedgeRock=([kind,u,v,w,k])=>kind==='small'&&v===2880&&w===16&&k===82&&LINK_LEDGE_ROCK_STAMPS.has(u);
const ledgeRockMeshes=new WeakMap();
function ledgeRockModel(model){
 if(!model||model.p.length!==122)return model;
 if(ledgeRockMeshes.has(model))return ledgeRockMeshes.get(model);
 // Preserve the audited irregular mint-rock contour and its source colors.
 // Replace the bulging side with a wide seated base and a smaller rounded top.
 const radial=[1/.77,.979/.95,.934,.824/.88,.635/.63,.29/.29];
 const height=[0,.027,.091,.168,.218,.231];
 const p=model.p.map(([x,y,z],i)=>{
  if(i>=120)return [x,i===120?0:.235,z];
  const ring=Math.floor(i/20),k=radial[ring];
  const wobble=ring?Math.sin(i%20*1.86)*.004+Math.sin(i%20*.79)*.002:0;
  return [x*k,height[ring]+wobble,z*k];
 });
 const revised={...model,p};
 ledgeRockMeshes.set(model,revised);return revised;
}
function ledgeRockHit(poly,x,z){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,,b]=poly[i],[u,,v]=poly[j];
  if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))hit=!hit;
 }
 return hit;
}
function fitLinkLedgeRocks(bundle,proof,inside,height){
 const records=new Map(),sourceCells=new Set();
 const model=ledgeRockModel(bundle?.models?.small);
 if(!model||typeof inside!=='function')return {records,sourceCells};
 const poly=model.p.slice(0,20);
 for(const rec of romPropRecords(bundle,44)){
  if(!isLinkLedgeRock(rec))continue;
  const keys=proof(rec);
  if(!keys)continue;
  const [x,from]=romPropPosition(rec);
  if(!inside(x,from))continue;
  // Aim toward the south-facing ledge without changing either row's X spacing.
  let a=from,b=from+.0625;
  while(b<from+6&&inside(x,b)){a=b;b+=.0625;}
  if(b>=from+6)continue;
  for(let i=0;i<15;i++){const z=(a+b)*.5;if(inside(x,z))a=z;else b=z;}
  const lip=(a+b)*.5,depth=Math.max(...poly.map(p=>p[2]));
  const aim=lip-depth-.045,z=(from+aim)*.5;
  if(z<=from||!poly.every(([u,,v])=>inside(x+u,z+v)))continue;
  const y=Math.min(height(x,z),...poly.map(([u,,v])=>height(x+u,z+v)));
  if(!Number.isFinite(y))continue;
  const placement={x,y,z,from,lip,aim,poly,model};
  records.set(rec,placement);
  for(const key of keys)sourceCells.add(key);
 }
 return {records,sourceCells};
}
