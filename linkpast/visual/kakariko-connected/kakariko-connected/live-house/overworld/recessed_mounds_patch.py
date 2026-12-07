from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const EXTRA_RECESSED_MOUNDS=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:130],s.count(a))
        s=s.replace(a,b,1)
    one('const NEARBY_MESAS=',(HERE/'recessed-mounds.js').read_text()+'\nconst NEARBY_MESAS=')
    one('const models=[LINK_HILL_CLIFF,LINK_SOUTH_MESA,...NEARBY_MESAS].map(spec=>makeLinkSouthMesa(base,spec));',
        '''const islandSpecs=EXTRA_RECESSED_MOUNDS.filter(s=>s.water!=null);
 const islandModels=islandSpecs.map(s=>makeLinkSouthMesa(base,s));
 const models=[LINK_HILL_CLIFF,LINK_SOUTH_MESA,...NEARBY_MESAS,...EXTRA_RECESSED_MOUNDS.filter(s=>s.water==null)]
   .map(spec=>makeLinkSouthMesa(base,spec)).concat(islandModels);''')
    one('  emit:(i,j,put)=>models.some(m=>m.emit(i,j,put)),',
        '''  emit:(i,j,put)=>models.some(m=>m.emit(i,j,put)),
  islandCap:(i,j,put)=>{for(const m of islandModels)m.emit(i,j,put,true);},''')
    one(' function emit(i,j,put){\n  const x=i*.5-32,', ' function emit(i,j,put,highOnly=false){\n  const x=i*.5-32,')
    one('   const upper=inside(...at);\n   const q=', '   const upper=inside(...at);if(highOnly&&!upper)continue;\n   const q=')
    one('   const styled=routeWet.has(key);',
        '   const styled=routeWet.has(key);\n   if(wet)southMesa.islandCap(i,j,put);')
    one('    const na=side(sorted[i-1]),nb=side(sorted[i]),ba=base(...A)??0,bb=base(...B)??0;',
        '''    const na=side(sorted[i-1]),nb=side(sorted[i]);
    const originA=base(...A)??0,originB=base(...B)??0;
    const ba=s.water==null?originA:s.water-.045,bb=s.water==null?originB:s.water-.045;
    const wallA=hA+originA-ba,wallB=hB+originB-bb;''')
    one('     put([p(A,hA,ba,na,a),p(A,hA,ba,na,b),p(B,hB,bb,nb,b),p(B,hB,bb,nb,a)],',
        '     put([p(A,wallA,ba,na,a),p(A,wallA,ba,na,b),p(B,wallB,bb,nb,b),p(B,wallB,bb,nb,a)],')
    one('    const meter=Math.min(1,(hA+hB)/.8)*scope;',
        '    const meter=Math.min(1,(wallA+wallB)/.8)*scope;')
    one('(b[0]-a[0])*(hA+hB)*.5', '(b[0]-a[0])*(wallA+wallB)*.5')
    one("[.12,.095,[.52,.411,.26]],\n [.46,.086,[.555,.433,.279]], [.499,.060,[.373,.282,.182]],\n [.521,.047,[.657,.530,.342]], [.555,.056,[.58,.468,.311]],\n [.89,.043,[.604,.485,.315]]",
        "[.12,-.038,[.52,.411,.26]],\n [.46,-.133,[.555,.433,.279]], [.499,-.162,[.373,.282,.182]],\n [.521,-.173,[.657,.530,.342]], [.555,-.162,[.58,.468,.311]],\n [.89,-.081,[.604,.485,.315]]")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    before=p.read_text()
    result=apply(before)
    if result!=before:p.write_text(result)
