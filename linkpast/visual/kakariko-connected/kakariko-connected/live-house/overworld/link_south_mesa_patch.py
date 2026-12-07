from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const LINK_SOUTH_MESA=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:120],s.count(a))
        s=s.replace(a,b,1)
    # Update the starting-yard profile in recovered builds too, removing the
    # old provisional basin south of the road without replacing the yard.
    a=s.index('// Registered to the original Link\'s House screen (44)')
    b=s.index('function makeWideLight(meta,bytes,',a)
    s=s[:a]+(HERE/'link-home-banks.js').read_text()+(HERE/'link-south-mesa.js').read_text()+'\n'+s[b:]
    one(' const eastPocket=typeof makeEastPocket',
        ' const southMesa=makeLinkSouthMesa(baseHeight);\n const eastPocket=typeof makeEastPocket')
    one('??castleFront?.height(x,z,baseHeight)??baseHeight(x,z);}',
        '??castleFront?.height(x,z,baseHeight)??southMesa.grade(x,z,baseHeight(x,z));}')
    one('   const homeFace=s.id===44', '   const mesaFace=southMesa.face(i,j);\n   const homeFace=s.id===44')
    one('   else if(homeFace){', '   else if(!wet&&!eastWater&&southMesa.emit(i,j,put)){/* same terrain, lifted and clipped at the cliff */}\n   else if(homeFace){')
    one('&&!homeFace&&!castle&&!tree', '&&!mesaFace&&!homeFace&&!castle&&!tree')
    one('  roses?.draw(s,detail);', '  if([43,44,51,52,59,60].includes(s.id))southMesa.wall(s,detail);\n  roses?.draw(s,detail);')
    one('bool homeBank=kind>50.5&&kind<51.5;',
        'bool mesaCollar=kind>51.5&&kind<52.5;\nbool homeBank=kind>50.5&&kind<51.5;')
    one('if((!homeBank||referenceMode&&worldBuildingGround<.5)',
        'if((!(homeBank||mesaCollar)||referenceMode&&worldBuildingGround<.5)')
    one('else if(homeBank){', '''else if(mesaCollar){
  float fleck=filteredNoise(world.xz*22.);
  t=.87+.20*fleck+.08*filteredNoise(world.xz*52.);
}
else if(homeBank){''')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    old=p.read_text()
    out=apply(old)
    if out!=old:p.write_text(out)
