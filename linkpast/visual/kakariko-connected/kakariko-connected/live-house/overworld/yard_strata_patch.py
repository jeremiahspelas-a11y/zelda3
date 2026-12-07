"""Refine the Link's House cliff from the private sprite reference."""
from pathlib import Path

COURSES = """// Read the sprite as two earthen courses, not three identical rings.
 // Base and crest are exactly the original endpoints for terrain and contact.
const YARD_SPRITE_STRATA=[
 [0,0,[.34,.266,.178]], [.065,.027,[.397,.303,.181]],
 [.277,.112,[.50,.396,.224]], [.361,.183,[.563,.465,.272]],
 [.413,.300,[.532,.441,.266]], [.468,.416,[.379,.288,.171]],
 [.506,.468,[.426,.324,.186]], [.568,.501,[.525,.421,.239]],
 [.782,.613,[.546,.445,.256]], [.877,.730,[.587,.489,.289]],
 [.940,.859,[.601,.513,.303]], [.978,.949,[.46,.487,.245]], [1,1,null],
];
"""
SHADER = """else if(kind>53.5&&kind<54.5){
  // Baked course colors provide the major seam. Detail is world-space dirt,
  // not pixels from the comparison plate. Flatten grain when it gets small.
  vec2 skew=vec2(world.x*.72+world.z*.69,world.y);
  vec2 crossSkew=vec2(world.x*.64-world.z*.77,world.y);
  float lumps=noise(skew*vec2(3.8,8.8));
  float split=noise(crossSkew*vec2(2.3,7.3));
  float sediment=filteredNoise(vec2(skew.x*5.2,skew.y*29.+lumps*1.4));
  float grains=filteredNoise(crossSkew*vec2(29.,67.));
  float pits=smoothstep(.68,.86,grains);
  float lip=clamp(N.y,0.,1.);
  col=mix(col,col*vec3(1.12,1.045,.87),.20+.50*lumps);
  t=.88+.15*lumps+.11*split+.11*sediment+.12*grains-.095*pits;
  vec3 tangent=normalize(vec3(N.z,.001,-N.x)+vec3(.001,0.,.002));
  vec3 slope=normalize(cross(N,tangent));
  N=normalize(N+tangent*(lumps-split)*.12+slope*(sediment-.5)*.12);
  surfaceGloss=mix(.021,.013,lip);
}
else if(kind>52.5&&kind<53.5){"""

def apply(s):
    if 'const YARD_SPRITE_STRATA=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1, (a[:90],s.count(a))
        s=s.replace(a,b,1)
    one('function makeLinkSouthMesa(base,s=LINK_SOUTH_MESA){',
        COURSES+'function makeLinkSouthMesa(base,s=LINK_SOUTH_MESA){')
    one('  const bands=LAYERED_CLIFF_COURSES;',
        "  const inYard=s.id==='link-hill',bands=inYard?YARD_SPRITE_STRATA:LAYERED_CLIFF_COURSES;")
    one('     return [v[0],q.lo+(q.up-q.lo)*h,v[1]];',
        '''     // Undulate the middle seam in height only. Ring footprints keep
     // receding; the collision crest, toe and entry ramps do not move.
     const [x,z]=q.f, seam=Math.max(0,1-Math.abs(h-.46)/.30);
     const wave=inYard?seam*(.024*Math.sin(x*7.4+z*6.2)+.011*Math.cos(x*11.8-z*9.1)):0;
     return [v[0],q.lo+(q.up-q.lo)*(h+wave),v[1]];''')
    one('else if(kind>52.5&&kind<54.5){',SHADER)
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1])
    src=path.read_text()
    result=apply(src)
    if result!=src:
        path.write_text(result)
