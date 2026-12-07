from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const LAYERED_CLIFF_COURSES=' in s:return s
    a=s.index('function makeLinkSouthMesa(base,')
    b=s.index('// The closed island cliff east of the ruins.',a)
    s=s[:a]+(HERE/'layered-cliff-mesh.js').read_text()+'\n'+s[b:]
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:120],s.count(a))
        s=s.replace(a,b,1)
    one('bool mesaCollar=kind>51.5&&kind<52.5;',
        'bool mesaCollar=kind>51.5&&kind<52.5;\nbool mesaTop=kind>54.5&&kind<56.5;')
    one('if((!(homeBank||mesaCollar)||referenceMode&&worldBuildingGround<.5)',
        'if((!(homeBank||mesaCollar||mesaTop)||referenceMode&&worldBuildingGround<.5)')
    one('else if(kind>52.5&&kind<54.5){', '''else if(mesaTop){
  // The plate's green or ochre palette, reinterpreted as continuous 3D
  // ground. Noise is world-aligned; it does not sample the sprite atlas.
  float grass=step(55.5,kind);
  float field=noise(world.xz*.55),texture=filteredNoise(world.xz*19.);
  vec3 tone=mix(vcolor*vec3(.84,.86,.84),vcolor*vec3(1.08,1.09,.99),field);
  float grain=mix(.92+.15*texture,.82+.21*texture,grass);
  float clumps=smoothstep(.25,.81,noise(world.xz*5.6));
  col=tone*(grain+.085*clumps);
  surfaceGloss=mix(.031,.017,grass);
}
else if(kind>52.5&&kind<54.5){''')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    before=p.read_text()
    result=apply(before)
    if result!=before:p.write_text(result)
