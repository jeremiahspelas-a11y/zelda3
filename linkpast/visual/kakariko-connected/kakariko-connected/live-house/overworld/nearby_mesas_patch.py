from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const NEARBY_MESAS=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:120],s.count(a))
        s=s.replace(a,b,1)
    one('function makeLinkSouthMesa(base){\n const s=LINK_SOUTH_MESA,P=s.points.map',
        'function makeLinkSouthMesa(base,s=LINK_SOUTH_MESA){\n const P=s.points.map')
    one(' const inRange=(x,z,pad=0)=>x>=74-pad&&x<=109+pad&&z>=57-pad&&z<=93.2+pad;',
        ''' const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0]));
 const z0=Math.min(...P.map(p=>p[1])),z1=Math.max(...P.map(p=>p[1]));
 const inRange=(x,z,pad=0)=>x>=x0-pad&&x<=x1+pad&&z>=z0-pad&&z<=z1+pad;
 const intersects=s=>s.ox<=x1&&s.ox+32>=x0&&s.oz<=z1&&s.oz+32>=z0;''')
    one(' return {inside,grade,face,emit,wall};',
        ' return {inside,grade,face,emit,wall,intersects};')
    one('function makeWideLight(meta,bytes,',
        (HERE/'nearby-mesas.js').read_text()+'\nfunction makeWideLight(meta,bytes,')
    one(' const southMesa=makeLinkSouthMesa(baseHeight);',' const southMesa=makeNearbyMesas(baseHeight);')
    one('  if([43,44,51,52,59,60].includes(s.id))southMesa.wall(s,detail);',
        '  southMesa.wall(s,detail);')
    # Preserve the lower terrain's existing no-floor value around the map.
    one('grade:(x,z,y)=>models.reduce((h,m)=>Math.max(h,m.grade(x,z,y)),y),',
        'grade:(x,z,y)=>y==null?y:models.reduce((h,m)=>Math.max(h,m.grade(x,z,y)),y),')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    old=p.read_text()
    result=apply(old)
    if result!=old:p.write_text(result)
