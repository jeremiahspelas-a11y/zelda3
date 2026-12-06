/* CP022: native-scale, door-anchored interior collision candidate.
Exterior must be hidden when inside; the native interior exceeds its exterior footprint.
No assets included; this module is not wired to the browser renderer yet. */
function createAnchoredInterior(parts,exterior,removed,portal){
 if(portal.id!=='SW cottage')throw Error('Only the source-associated Sweeping Lady candidate is supported');
 const bounds=vs=>[0,1,2].map(k=>[Math.min(...vs.map(v=>v[k])),Math.max(...vs.map(v=>v[k]))]);
 const unique=n=>{const p=parts.filter(p=>p[0]===n);if(p.length!==1)throw Error('Missing source part: '+n);return p[0];};
 const threshold=bounds(unique('Interior south entrance threshold')[1]),main=bounds(unique('Interior main floor timber')[1]);
 const offset=[portal.x-(threshold[0][0]+threshold[0][1])/2,portal.base-main[1][1],portal.z-threshold[2][1]];
 const geometry=parts.flatMap((p,id)=>p[0].startsWith('Interior ')&&!p[0].startsWith('Interior Link scale reference')?[{id,part:[p[0],p[1].map(v=>v.map((x,k)=>x+offset[k])),p[2],p[3]]}]:[]);
 const boxes=geometry.map(({id,part})=>({id,name:part[0],b:bounds(part[1])}));
 const floor=boxes.filter(o=>/^Interior (main floor|storage floor) timber$/.test(o.name));
 const solids=boxes.filter(o=>/^Interior (north wall$|west cutaway wall$|south cutaway wall$|partition (north|south|lintel)$|breakable wall panel$|storage cutaway wall$|bed timber frame$|dining table top$|stool seat$|barrel timber$|arrow chest base$)/.test(o.name));
 const {R,H,STEP}=exterior,half=portal.centerHalfWidth,plane=portal.z;
 const corridor=(x,z)=>Math.abs(x-portal.x)<=half+1e-8&&Math.abs(z-plane)<=R+.001;
 function withAperture(fn){const was=removed.has(portal.wallId);removed.add(portal.wallId);try{return fn();}finally{if(!was)removed.delete(portal.wallId);}}
 function insideSample(x,z,secretOpen){
  if(corridor(x,z))return null;
  const onFloor=floor.some(f=>x-R>=f.b[0][0]&&x+R<=f.b[0][1]&&z-R>=f.b[2][0]&&z+R<=f.b[2][1]);
  if(!onFloor){const seam=floor[0].b[0][1],lo=Math.max(floor[0].b[2][0],floor[1].b[2][0]),hi=Math.min(floor[0].b[2][1],floor[1].b[2][1]);
   if(!(Math.abs(x-seam)<=R&&z-R>=lo&&z+R<=hi))return 'interior boundary';
  }
  for(const o of solids){if(secretOpen&&o.name==='Interior breakable wall panel')continue;
   const b=o.b;if(b[1][1]<=portal.base+.025||b[1][0]>=portal.base+H)continue;
   const dx=Math.max(b[0][0]-x,0,x-b[0][1]),dz=Math.max(b[2][0]-z,0,z-b[2][1]);
   if(dx*dx+dz*dz<R*R)return o.name;
  }return null;
 }
 function sample(x,z,room,secretOpen=false){
  if(room==='outside'){const y=exterior.height(x,z);if(y===null)return {reason:'map edge / water'};
   const reason=corridor(x,z)?withAperture(()=>exterior.hit(x,z,y)):exterior.hit(x,z,y);
   return reason?{reason}:{x,y,z,room};}
  const reason=insideSample(x,z,secretOpen);return reason?{reason}:{x,y:portal.base,z,room};
 }
 function step(p,dx,dz,{secretOpen=false}={}){
  if(!['outside','inside'].includes(p.room)||![p.x,p.y,p.z,dx,dz].every(Number.isFinite))throw Error('Invalid movement');
  let q={x:p.x,y:p.y,z:p.z,room:p.room},reason='',transitions=[];
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));
  for(let i=0;i<n;i++){const x=q.x+dx/n,z=q.z+dz/n;let room=q.room;
   if(q.room==='outside'&&q.z>=plane&&z<plane&&corridor(x,z))room='inside';
   else if(q.room==='inside'&&q.z<plane&&z>=plane&&corridor(x,z))room='outside';
   const next=sample(x,z,room,secretOpen);if(next.reason){reason=next.reason;break;}
   if(Math.abs(next.y-q.y)>STEP){reason='steep drop / cliff';break;}
   if(room!==q.room)transitions.push({from:q.room,to:room,x,z,y:next.y});q=next;
  }return {...q,reason,transitions};
 }
 return {offset,geometry,floor,solids,plane,portal,step,sample,visibility:room=>room==='inside'?'interior-only':'exterior-only'};
}
