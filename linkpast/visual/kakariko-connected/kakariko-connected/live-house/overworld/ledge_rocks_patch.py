from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const LINK_LEDGE_ROCK_STAMPS=' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:160],s.count(a))
        s=s.replace(a,b,1)
    one('function makeWideLight(meta,bytes,',(HERE/'ledge-rocks.js').read_text()+'\nfunction makeWideLight(meta,bytes,')
    one('  grade:(x,z,y)=>y==null?y:models.reduce',
        '  hillContains:(x,z)=>models[0].inside(x,z),\n  grade:(x,z,y)=>y==null?y:models.reduce')
    one(' const eastPocketEntrance=(x,z)=>', ''' let ledgeRocks=null;
 const getLedgeRocks=()=>ledgeRocks??=fitLinkLedgeRocks(propCatalog,propCellProof,southMesa.hillContains,height);
 const propPoint=rec=>{
  const fit=isLinkLedgeRock(rec)?getLedgeRocks().records.get(rec):null;
  if(fit)return fit;
  const [x,z]=romPropPosition(rec);
  return {x,y:height(x,z),z,model:propCatalog?.models[rec[0]]};
 };
 const ledgeRockSolid=(x,z)=>{
  if(x<102||x>114||z<51||z>56)return false;
  for(const [rec,p] of getLedgeRocks().records)if(Math.abs(x-p.x)<=.47&&Math.abs(z-p.z)<=.47&&
    !propRemoved(rec)&&ledgeRockHit(p.poly,x-p.x,z-p.z))return true;
  return false;
 };
 // Part of the old cliff projection lies under the re-sited feet. Only
 // release those same-footprint cells, never the actual rim or fence.
 const ledgeRockProjection=(x,z,k)=>{
  if((k!==1&&k!==2&&!(k>=0x28&&k<=0x2f))||x<102||x>114||z<51||z>56)return false;
  for(const p of getLedgeRocks().records.values())if(p.lip-z>.72&&
    Math.abs(x-p.x)<.5&&Math.abs(z-p.z)<.5&&ledgeRockHit(p.poly,x-p.x,z-p.z))return true;
  return false;
 };
 const eastPocketEntrance=(x,z)=>''')
    one('  if(clearedCellar.has(j*N+i)||removedNativePropCells.has(j*N+i)||castleFront?.allows(x,z))return false;',
        '''  if(ledgeRockSolid(x,z))return true;
  if(ledgeRockProjection(x,z,k))return false;
  if((x>=102&&x<=114&&z>=51&&z<=56&&getLedgeRocks().sourceCells.has(j*N+i))||clearedCellar.has(j*N+i)||removedNativePropCells.has(j*N+i)||castleFront?.allows(x,z))return false;''')
    one('cellarBushRemoved,canClearProp,clearProp,restoreProp,propRemoved,staticSolid',
        'cellarBushRemoved,canClearProp,clearProp,restoreProp,propRemoved,propPoint,staticSolid')
    one('''   const [x,z]=romPropPosition(rec);
   if(Math.hypot(x-walker.x,z-walker.z)>1.80||!wideLight.canClearProp(rec))return [];
   const y=wideLight.height(x,z);
   return Number.isFinite(y)?[{x,y,z,kind,rec,screen:id}]:[];''',
        '''   const {x,y,z,model}=wideLight.propPoint(rec);
   if(Math.hypot(x-walker.x,z-walker.z)>1.80||!wideLight.canClearProp(rec))return [];
   return Number.isFinite(y)?[{x,y,z,kind,rec,screen:id,model}]:[];''')
    one('romPropDraw(ROM_PROP.models[o.rec[0]],x,y,z,out,k);',
        'romPropDraw(o.model??ROM_PROP.models[o.rec[0]],x,y,z,out,k);')
    one('''     const [x,z]=romPropPosition(rec);
     if(kind==='bush'&&wideLight.cellarBushRemoved(x,z))continue;
     romPropDraw(ROM_PROP.models[kind],x,wideLight.height(x,z),z,v);''',
        '''     const {x,y,z,model}=wideLight.propPoint(rec);
     if(kind==='bush'&&wideLight.cellarBushRemoved(x,z))continue;
     romPropDraw(model??ROM_PROP.models[kind],x,y,z,v);''')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    before=p.read_text();result=apply(before)
    if result!=before:p.write_text(result)
