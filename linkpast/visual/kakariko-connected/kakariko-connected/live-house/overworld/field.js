// Native physics samples across a single Light World grid. Chunk IDs are not collision.
function makeWideLight(meta,bytes,legacyGround=()=>null,oakMode=null,propCatalog=null,vestibuleData=null){
 const visualPropCells=propCatalog?romPropCellSet(propCatalog,meta.legacy):null;
 const eastRails=new Set(meta.eastExpansion?.bridge.railCells??[]);
 const eastChannel=new Set(meta.eastExpansion?.bridge.channelCells??[]);
 const eastMoundCells=new Set(meta.eastExpansion?.mounds.cells??[]);
 const routes=meta.eastRoutes,stone=routes?.stone;
 const ruinPillars=new Set([...(routes?.pillars.cells??[]),...(meta.ornaments?.cells??[])]);
 const routeFences=new Set(routes?.fences.cells??[]);
 const stoneRails=new Set(stone?.railCells??[]),stoneDeck=new Set(stone?.deckCells??[]),stoneChannel=new Set(stone?.channelCells??[]);
 const routeWet=new Set();
 for(const [j,a,b] of routes?.waterRuns??[])for(let i=a;i<b;i++)routeWet.add(j*512+i);
 const eastBushCells=new Set(meta.eastGarden?.bushCells??[]);
 const N=512,P=N*N,old=new Set(meta.legacy);
 if(bytes.length!==P*6)throw Error('Light World field has the wrong size');
 const moatFenceCells=new Set(meta.moatFence?.cells??[]);
 const {origin:[X,Z]}=meta,terraceHeight=meta.terrace?.height??1.92;
 const castleFeet=vestibuleData?.footprint?meta.castleFootprints:null;
 const waterDrop=typeof makeZoraDrop==='function'?makeZoraDrop(meta.waterfall,X,Z):null;
 const sourceLower=meta.masonry?.lower;
 const castleLower=castleFeet?.plinths&&sourceLower?{...sourceLower,pillars:castleFeet.plinths.map(p=>p.axis),fittedPlinths:castleFeet.plinths}:sourceLower;
 const castleFront=typeof makeCastleFront==='function'?makeCastleFront(castleLower):null;
 const ramparts=typeof makeCastleRamparts==='function'?makeCastleRamparts(meta.ramparts,terraceHeight):null;
 const castleWallTrace=castleFeet&&typeof makeCastleWallTrace==='function'?makeCastleWallTrace(meta.ramparts,castleFeet.wallOutline,terraceHeight):null;
 const cap=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>{const u=cap(t);return u*u*(3-2*u);};
 const grid=(x,z)=>[Math.floor((x-X)*2),Math.floor((z-Z)*2)];
 const cell=(i,j)=>i<0||j<0||i>=N||j>=N?255:bytes[j*N+i];
 const feature=(i,j)=>i<0||j<0||i>=N||j>=N?0:bytes[P*5+j*N+i];
 const deckAt=(i,j)=>feature(i,j)===8||ramparts?.isPaving?.(i,j)===true;
 const waterAt=(i,j)=>{const fit=waterDrop?.override(i,j);if(fit!=null)return fit;const level=bytes[P*4+j*N+i];return level?level*.02-1:null;};
 const at=(x,z)=>cell(...grid(x,z));
 const idAt=(x,z)=>x<X||z<Z||x>=X+256||z>=Z+256?-1:Math.floor((z-Z)/32)*8+Math.floor((x-X)/32);
 const legacy=(x,z)=>old.has(idAt(x,z));
 const deep=k=>k===8,shallow=k=>k===9||k===10;
 const pit=k=>k===0x20||k>=0xb0&&k<=0xbd;
 const solid=k=>k===255||[1,2,3,0x0b,0x26,0x27,0x43,0x46].includes(k)||
    k>=0x50&&k<=0x5f||k>=0x10&&k<=0x13||k>=0x18&&k<=0x1b||
    k>=0x28&&k<=0x2f||pit(k);
 const dry=k=>!deep(k)&&!solid(k);
 const stairs=k=>k===0x22||k>=0x30&&k<=0x37;
 const isWide=(x,z)=>idAt(x,z)>=0&&!legacy(x,z);
 const worldHeight=(x,z)=>{
  // A broad reconstructed north/east highland; not an elevation channel in the ROM.
  const mountain=3.2*smooth((x-39)/46)*smooth((-z-36)/28);
  const detail=.06*Math.sin(x*.22)*Math.cos(z*.28)+.09*Math.sin(x*.069+z*.122);
  return sanctuaryGrade(x,z,mountain+detail);
 };
 const legacyBounds=meta.legacy.map(id=>[id,X+(id%8)*32,Z+Math.floor(id/8)*32]);
 function corner(x,z){
  let base=worldHeight(x,z);
  if(stone){
   const l=stone.rails[0][0],r=stone.rails[1][1],a=stone.run[0],b=stone.run[1];
   const dx=Math.max(l-x,0,x-r),dz=Math.max(a-z,0,z-b);
   // Keep the native deck dry. Terrain and walker use the identical sampled
   // vertices; a short ground apron ties existing paths into the raised slab.
   base+=stone.lift*(1-smooth(dx/1.5))*(1-smooth(dz/1.6));
  }
  let w=0,total=0;
  for(const [id,ox,oz] of legacyBounds){
   if(x<ox-3||x>ox+35||z<oz-3||z>oz+35)continue;
   const u=Math.max(ox,Math.min(ox+32,x)),v=Math.max(oz,Math.min(oz+32,z));
   const d=Math.hypot(x-u,z-v);
   if(d>=3)continue;
   const h=legacyGround(id,u,v);if(!Number.isFinite(h))continue;
   if(d<1e-7)return h;
   const f=1-smooth(d/3);w+=f;total+=f*h;
  }
  return w?base+(total/w-base)*Math.min(1,w):base;
 }
 // Cache actual shared vertex samples. The render and walking plane use this same triangulation.
 const lattice=new Float32Array((N+1)*(N+1));lattice.fill(NaN);
 function vertex(i,j){
  const k=j*(N+1)+i;
  if(!Number.isFinite(lattice[k]))lattice[k]=corner(X+i*.5,Z+j*.5);
  return lattice[k];
 }
 function baseHeight(x,z){
  const [i,j]=grid(x,z);if(cell(i,j)===255)return null;
  if(deckAt(i,j))return terraceHeight;
  const u=(x-X)*2-i,v=(z-Z)*2-j,h=vertex(i,j),q=vertex(i+1,j+1);
  const y=v>=u?h*(1-v)+vertex(i,j+1)*(v-u)+q*u:h*(1-u)+vertex(i+1,j)*(u-v)+q*v;
  return shallow(cell(i,j))?waterAt(i,j)-.10:y;
 }
 const eastPocket=typeof makeEastPocket==='function'?makeEastPocket(meta.eastPocket,baseHeight):null;
 const vestibule=vestibuleData&&typeof makeCastleVestibule==='function'?makeCastleVestibule(meta.masonry?.lower,vestibuleData,baseHeight):null;
 const castleUpper=vestibuleData?.upper&&typeof makeCastleUpper==='function'?makeCastleUpper(meta.terrace,castleFeet):null;
 const [cellarBush,clearedCellar]=[meta.eastPocket?.accessBush,new Set()];
 const cellarBushNear=(x,z)=>cellarBush&&!clearedCellar.size&&Math.hypot(x-cellarBush.x,z-cellarBush.z)<1.22;
 function clearCellarBush(x,z){
  if(!cellarBushNear(x,z))return false;
  for(const k of cellarBush.cells)clearedCellar.add(k);
  return true;
 }
 const cellarBushRemoved=(x,z)=>!!clearedCellar.size&&Math.abs(x-cellarBush.x)<.01&&Math.abs(z-cellarBush.z)<.01;
 function height(x,z){if(castleUpper?.occupied(x,z))return castleUpper.y;if(vestibule?.owns(x,z))return vestibule.y;return eastPocket?.floor(x,z)??castleFront?.height(x,z,baseHeight)??baseHeight(x,z);}
 const eastPocketEntrance=(x,z)=>eastPocket?.entrance(x,z)??null;
 const castleFrontEntrance=(x,z)=>!!castleFront?.allows(x,z)&&z<=-14.24&&Math.abs(x-(meta.masonry?.lower?.x??96))<1.24;
 const roses=typeof makeRoseHedges==='function'&&meta.roseHedges?makeRoseHedges(meta.roseHedges,X,Z,height):null;
 const orangeCaps=typeof makeOrangeCaps==='function'&&meta.orangeCaps?makeOrangeCaps(meta.orangeCaps,X,Z,height,meta.orangeCapProfile):null;
 const hedgeTop=(x,z)=>roses?.top(x,z)??null;
 const roseHit=(x,z,r=0)=>roses?.hit(x,z,r)??false;
 const oak=oakMode==='radial'&&meta.radialOak?makeCastleOakCollision(meta.radialOak,height):null;
 const oakHit=(x,z,r=0)=>oak?.hit(x,z,r)??false;
 function staticSolid(x,z){
  const upper=castleUpper?.blocked(x,z);if(upper!=null)return upper;
  if(vestibule?.owns(x,z))return vestibule.blocked(x,z);
  const [i,j]=grid(x,z),k=cell(i,j);
  if(castleFront?.hitColumn?.(x,z)||eastPocket?.fenceHit(x,z))return true;
  // Exact native fence cells are proxy footprints for the same relocated rails.
  // The physical beam replaces those proxies, never the neighboring bushes.
  if(eastPocket?.fenceOwns(i,j))return false;
  if(ramparts?.isPaving?.(i,j))return ramparts.hitRail(x,z);
  if(ramparts?.isSupport(i,j))return true;
  if(roses?.has(i,j))return roseHit(x,z);
  if(clearedCellar.has(j*N+i)||castleFront?.allows(x,z))return false;
  return solid(k)&&!(k!==255&&oak?.legacyCells.has(j*N+i));
 }
 const staticBlocked=(x,z)=>deep(at(x,z))||staticSolid(x,z);
 function canStand(x,z,r=.16){
  return !eastPocket?.fenceHit(x,z,r)&&!castleFront?.hitColumn?.(x,z,r)&&!ramparts?.hitRail?.(x,z,r)&&!roseHit(x,z,r)&&!oakHit(x,z,r)&&[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([dx,dz])=>!staticBlocked(x+dx,z+dz));
 }
 function step(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));let q=p;
  for(let i=0;i<n;i++){
   const x=q.x+dx/n,z=q.z+dz/n,k=at(x,z);
   if(!canStand(x,z))return {...q,reason:deep(k)?'Deep water · swimming not wired':oakHit(x,z,.16)?'Oak trunk or roots':roseHit(x,z,.16)?'Rosehedge':'Native wall, bank or blocked edge'};
   const y=height(x,z);
   if(y===null||Math.abs(y-q.y)>(stairs(k)?.34:.24))return {...q,reason:'Grade or cliff'};
   q={x,y,z};
  }
  return {...q,reason:''};
 }
 function color(i,j,k){
  const t=P+3*(j*N+i);
  // Draw actual surfaces, not the atlas image as a floor. The atlas supplies a muted local palette.
  const grass=[.29,.43,.24],stone=[.45,.39,.30],water=[.15,.35,.47];
  const c=deep(k)||shallow(k)?water:solid(k)?stone:grass,blend=deep(k)||shallow(k)?.15:.35;
  return c.map((v,p)=>v*(1-blend)+Math.min(.75,bytes[t+p]/255)*blend);
 }
 function roseFloor(i,j){
  // Pink ink and dark decorative edging do not get baked into the soil
  // under the 3D hedge. Extend surrounding grass instead of a painted strip.
  const near=[0,0,0];let total=0;
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
   if(!dx&&!dz)continue;
   const u=i+dx,v=j+dz,k=cell(u,v),f=feature(u,v);
   if((k!==0&&k!==0x48)||(f!==0&&f!==1))continue;
   const p=P+3*(v*N+u);
   if(bytes[p+1]<=bytes[p]+22||bytes[p+1]<=bytes[p+2]+28)continue;
   const w=1/(dx*dx+dz*dz),c=color(u,v,0);
   for(let a=0;a<3;a++)near[a]+=w*c[a];
   total+=w;
  }
  return total?near.map(c=>c/total):[.29,.45,.245];
 }
 const segments=meta.names.map((name,id)=>({id,name,ox:X+id%8*32,oz:Z+Math.floor(id/8)*32,type:'wide',base:{image:'full-light-'+id}}));
 function surface(i,j){
  const x=X+i*.5,z=Z+j*.5,k=cell(i,j),wet=deep(k)||shallow(k),d=pit(k)?-.85:0,level=wet?waterAt(i,j):deckAt(i,j)?terraceHeight:null;
  const y=level??vertex(i,j)+d,a=level??vertex(i,j+1)+d,b=level??vertex(i+1,j+1)+d,h=level??vertex(i+1,j)+d;
  return [[x,y,z],[x,a,z+.5],[x+.5,b,z+.5],[x+.5,h,z]];
 }
 // Stable cap height instead of sculpting masonry out of the wavy ground.
 // Preserve the native walls and close small isolated pinholes only when the
 // underlying native cell already blocks and all four neighboring stone cells exist.
 function bridgeSpec(x,z){
  if(stone&&z>=stone.run[0]&&z<stone.run[1]&&x>=stone.rails[0][0]&&x<stone.rails[1][1])return stone;
  return meta.bridge;
 }
 function bridgeRole(x,z){
  const b=bridgeSpec(x,z);if(!b)return '';
  const [u,v]=b.axis==='x'?[z,x]:[x,z];
  if(v<b.run[0]||v>=b.run[1])return '';
  if(b.rails.some(([a,c])=>u>=a&&u<c))return 'parapet';
  if(u>=b.deck[0]&&u<b.deck[1])return 'deck';
  return '';
 }
 function castleGateThroat(i,j){
  return typeof castleSouthThroat==='function'&&castleSouthThroat(meta.masonry?.gate,i,j);
 }
 const vestCell=(i,j)=>{const x=X+(i+.5)*.5,z=Z+(j+.5)*.5;return vestibule?.owns(x,z)||castleUpper?.occupied(x,z);};
 function castleStoneAt(i,j){
  if(vestCell(i,j))return false;
  // A half-cell behind the sprite toe becomes a real rounded relief. The
  // native collision stays solid; remove just the 3D proxy obscuring it.
  if(castleFeet?.plinths.some(({front:[x,z]})=>Math.abs(X+(i+.5)*.5-x)<1.001&&
      Z+(j+.5)*.5>=z-.5&&Z+(j+.5)*.5<z))return false;
  if(castleGateThroat(i,j))return false;
  if(bridgeRole(X+(i+.5)*.5,Z+(j+.5)*.5)==='parapet')return false;
  if(castleFront?.carve(i,j))return false;
  if(ramparts?.isShoulder(i,j))return true;
  if(feature(i,j)===3)return true;
  if(!meta.masonry||feature(i,j)!==0||![1,2,3].includes(cell(i,j)))return false;
  return [[1,0],[-1,0],[0,1],[0,-1]].every(([u,v])=>feature(i+u,j+v)===3);
 }
 function wallLevel(i,j){
  if(ramparts?.isShoulder(i,j))return terraceHeight;
  const x=X+(i+.5)*.5,z=Z+(j+.5)*.5;
  if(z>4&&z<13&&Math.abs(x-96)<8.1)return 2.84;
  if(z>-10&&z<-1&&((x>74&&x<82)||(x>110&&x<118)))return 2.67;
  return 2.48;
 }
 function stoneSide(p,q,n,lower,top,detail){
  const palette=[[.47,.44,.36],[.60,.55,.43],[.68,.62,.50],[.80,.72,.57],[.89,.82,.67]];
  // Plinth, broad ashlar courses, a belt course, then a cut coping shoulder.
  const stops=[[.13,0,0],[1.65,.013,1],[2.08,.031,2],[2.18,.006,3],[top,.035,4]];
  const trim=top-.27;
  stops[2][0]=trim-.09;stops[3][0]=trim;
  const at=(v,h,d)=>[v[0]-n[0]*d,h,v[2]-n[2]*d];
  let h=lower,dip=0;
  for(const [up,offset,c] of stops){
   if(up<=h+.0001)continue;
   // Keep lowest rim below local ground at both ends. Upper courses are level.
   const u=h<.02?Math.min(h,p[1]-.025):h,v=h<.02?Math.min(h,q[1]-.025):h;
   detail([at(p,u,dip),at(p,up,offset),at(q,up,offset),at(q,v,dip)],n,palette[c],45);
   h=up;dip=offset;
  }
 }
 function routeWaterColor(i,j){
  // Calculated at shared corners against the whole registered river, not
  // per-screen. A deck over water is intentionally included in both sides.
  let d=3.6;
  for(let dz=-4;dz<4;dz++)for(let dx=-4;dx<4;dx++){
   if(routeWet.has((j+dz)*512+i+dx))continue;
   d=Math.min(d,Math.hypot(dx+.5,dz+.5));
  }
  const edge=1-smooth((d-.45)/3.15);
  return [.105+.108*edge,.265+.177*edge,.375+.095*edge];
 }
 function routeBankFace(u,v,n,crest,water,emit){
  // Same x/z at every course. No outcropping, fill ramp or tile-width shelf.
  const p=(k,t)=>[k[0],water+(crest(k)-water)*t,k[2]];
  const stops=[0,.25,.72,1];
  const colors=[[.31,.285,.228],[.44,.368,.254],[.50,.424,.295]];
  for(let j=0;j<3;j++)emit([p(u,stops[j]),p(u,stops[j+1]),p(v,stops[j+1]),p(v,stops[j])],n,colors[j],11);
 }
 const castleExteriorBase=(i,j)=>vestibule?.owns(X+(i+.5)*.5,Z+(j+.5)*.5)?vestibule.roof:null;
 function mesh(s,put,detail=put,plateOnly=false){
  waterDrop?.render(s.id,detail);
  const I=s.id%8*64,J=Math.floor(s.id/8)*64;
  for(let j=J;j<J+64;j++)for(let i=I;i<I+64;i++){
   if(waterDrop?.replaceCell(i,j,put)||eastPocket?.owns(i,j)||vestCell(i,j))continue;
   const k=cell(i,j),c=color(i,j,k),wet=deep(k)||shallow(k),floor=surface(i,j);
   const u=i*.5-96,v=j*.5-64,ledge=k>=0x28&&k<=0x2f;
   const detailed=s.id===19&&u>11.45&&v>2.7&&v<26;
   const eastWater=eastChannel.has(j*N+i),mound=eastMoundCells.has(j*N+i);
   const f0=feature(i,j),castle=!plateOnly&&castleStoneAt(i,j),tree=f0===5,fitted=f0===7||eastBushCells.has(j*512+i)||eastRails.has(j*N+i)||ruinPillars.has(j*N+i)||visualPropCells?.has(j*N+i)||mound,deck=deckAt(i,j);
   const hedge=roses?.has(i,j)||f0===6;
   const botanized=hedge||orangeCaps?.has(i,j);
   const key=j*N+i,stoneRail=stoneRails.has(key),underStone=stoneChannel.has(key),stoneWalk=stoneDeck.has(key);
   const fence=moatFenceCells.has(key)||routeFences.has(key)||eastPocket?.fenceOwns(i,j);
   const styled=routeWet.has(key);
   const tileCorners=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]];
   if(styled&&(wet||eastWater||underStone)){
    const level=wet?waterAt(i,j):underStone?stone.water:meta.eastExpansion.bridge.water[2];
    const p=floor.map(([x,y,z])=>[x,level,z]);
    const cs=tileCorners.map(([u,v])=>routeWaterColor(u,v));
    // Emit as individual triangles only if the caller supports vertex tint.
    if(put.vertexTint)put(p,[0,1,0],k=>cs[k],6.25);
    else put(p,[0,1,0],cs.reduce((a,c)=>a.map((v,k)=>v+c[k]/4),[0,0,0]),6.25);
   }
   const bridge=bridgeRole(X+(i+.5)*.5,Z+(j+.5)*.5);
   const col=(tree||fitted||fence||detailed&&solid(k)&&!ledge)?color(i,j,0):c;
   const surfaceColor=botanized?roseFloor(i,j):stoneWalk?[.48,.67,.555]:mound?[.52,.39,.24]:deck?[.176,.363,.492]:f0===2?[.52,.39,.24]:f0===4?[.55,.66,.55]:col;
   if(!styled&&eastWater)put(floor.map(([x,y,z])=>[x,meta.eastExpansion.bridge.water[2],z]),[0,1,0],color(i,j,8),6);
   if(castleWallTrace&&ramparts?.isShoulder(i,j))castleWallTrace.top(i,j,floor,detail);
   else if((!wet||!styled)&&!eastWater)put(floor,[0,1,0],surfaceColor,deck?47:botanized?0:stoneWalk?2:mound?9:wet?6:pit(k)?11:solid(k)&&!detailed&&!tree&&!fitted&&!fence?11:f0===1||tree||fitted||fence?1:f0===2?9:f0===4||deck?2:0);
   if(castle&&!stoneRail&&!deck){
    const h=wallLevel(i,j);
    detail(floor.map(([x,y,z])=>[x,h,z]),[0,1,0],[.84,.77,.61],45);
   }
   for(const [ix,jz,a,b,n] of [[-1,0,0,1,[-1,0,0]],[1,0,2,3,[1,0,0]],[0,-1,3,0,[0,0,-1]],[0,1,1,2,[0,0,1]]]){
    const f=cell(i+ix,j+jz);
    if(wet&&!(deep(f)||shallow(f))||pit(k)&&!pit(f)){
     const [u,v]=[floor[a],floor[b]],y0=vertex(Math.round((u[0]-X)*2),Math.round((u[2]-Z)*2)),y1=vertex(Math.round((v[0]-X)*2),Math.round((v[2]-Z)*2));
     const next=(j+jz)*N+i+ix;
     if(!wet||!routeWet.has(next)){
      if(styled&&wet&&Math.min(y0,y1)>u[1]+.025)
       routeBankFace(u,v,n,p=>p===u?y0:y1,u[1],put);
      else put([u,[u[0],y0,u[2]],[v[0],y1,v[2]],v],n,c.map(x=>x*.74),11);
     }
    }
    if(deck&&!castle&&!deckAt(i+ix,j+jz)&&!castleStoneAt(i+ix,j+jz)){
     const [p,q]=[floor[a],floor[b]],base=v=>vertex(Math.round((v[0]-X)*2),Math.round((v[2]-Z)*2));
     if(castleWallTrace?.isEdge(i,j,ix,jz))castleWallTrace.side(p,q,n,base,detail);
     else detail([[p[0],base(p),p[2]],p,q,[q[0],base(q),q[2]]],n,[.53,.50,.39],2);
    }
    if(castle&&!stoneRail){
     const adjacent=castleStoneAt(i+ix,j+jz);
     // Original blue cells and the fitted shoulder share one upper plane.
     // Neither needs an internal beige face at their join.
     const neighbor=deckAt(i+ix,j+jz)?terraceHeight:adjacent?wallLevel(i+ix,j+jz):-.06;
     const top=wallLevel(i,j),[p,q]=[floor[a],floor[b]];
     if(top>neighbor&&!vestCell(i+ix,j+jz)){
      if(castleWallTrace?.isEdge(i,j,ix,jz)){
       const base=v=>vertex(Math.round((v[0]-X)*2),Math.round((v[2]-Z)*2));
       castleWallTrace.side(p,q,n,base,detail);
      }else stoneSide(p,q,n,neighbor,top,detail);
     }
    }
    if(!plateOnly&&!vestCell(i+ix,j+jz)&&!castle&&!tree&&!fitted&&!fence&&!stoneRail&&bridge!=='parapet'&&!botanized&&!castleGateThroat(i,j)&&!castleFront?.carve(i,j)&&solid(k)&&!pit(k)&&dry(f)&&(!detailed||ledge)){
     const [u,v]=[floor[a],floor[b]],rise=k>=0x28&&k<=0x2f?.45:.65;
     put([u,[u[0],u[1]+rise,u[2]],[v[0],v[1]+rise,v[2]],v],n,c.map(x=>x*.82),11);
    }
   }
  }
  roses?.draw(s,detail);
  orangeCaps?.draw(s,detail);
  eastPocket?.emit(s,detail);
  ramparts?.draw(s,detail);
  vestibule?.emit(s,detail);
  castleUpper?.draw(s,detail);
  if(castleUpper&&typeof drawCastleExterior==='function')drawCastleExterior(s,meta,{castleWallTop,height,feature,idAt,staticSolid,castleExteriorBase},detail);
 }
 function castleWallTop(x,z){
  const [i,j]=grid(x,z);
  if(eastPocket?.owns(i,j))return eastPocket.top(x,z);
  return ramparts?.topAt(x,z,i,j)??(castleStoneAt(i,j)?wallLevel(i,j):null);
 }
 return {castleLower,castleFeet,castleWallTrace,castleExteriorBase,castleUpper,castleVestibule:vestibule,bridgeRole,bridgeSpec,routeWaterColor,castleWallTop,castleStoneAt,wallLevel,idAt,isWide,legacy,canStand,oakHit,roseHit,hedgeTop,eastPocketEntrance,castleFrontEntrance,cellarBushNear,clearCellarBush,cellarBushRemoved,staticSolid,height,at,solid,step,segments,mesh,surface,feature,vertex,waterAt,deep,pit};
}
