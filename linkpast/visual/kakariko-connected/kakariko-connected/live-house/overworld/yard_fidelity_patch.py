"""Procedural layered-earth material for the sprite-registered starter cliff."""
from pathlib import Path

MATERIAL = """// YARD_EARTH_DETAIL: fixed world scale, not baked source lighting.
  // Blend only along the horizontal normal so the sediment stays level.
  vec2 weights=abs(N.xz);
  float wx=smoothstep(.22,.78,weights.x/max(weights.x+weights.y,.0001));
  vec2 X=vec2(world.z,world.y), Z=world.xy;
  float grainFoot=max(footprint(X*39.),footprint(Z*39.));
  float nearDetail=1.-smoothstep(.23,.96,grainFoot);
  float bulk=mix(noise(Z*vec2(3.1,8.7)),noise(X*vec2(3.1,8.7)),wx);
  float sheet=mix(filteredNoise(vec2(Z.x*5.9,Z.y*33.+bulk*2.)),
                  filteredNoise(vec2(X.x*5.9,X.y*33.+bulk*2.)),wx);
  float chips=.5,grain=.5,relief=0.;
  if(nearDetail>.015){
    // A diagonal face keeps balanced detail rather than switching projection.
    float chipX=filteredNoise(X*vec2(19.,30.)+vec2(7.,9.));
    float chipZ=filteredNoise(Z*vec2(19.,30.)+vec2(7.,9.));
    chips=mix(chipZ,chipX,wx);
    grain=mix(filteredNoise(Z*53.),filteredNoise(X*53.),wx);
    relief=bulk*.20+sheet*.28+smoothstep(.48,.88,chips)*.32+grain*.10;
    #ifdef HAS_DERIVATIVES
      // World-space height gradient keeps relief coherent around corners.
      vec3 dx=dFdx(world),dy=dFdy(world);
      vec3 rx=cross(dy,N),ry=cross(N,dx);
      float det=dot(dx,rx);
      if(abs(det)>.0000001){
        vec3 gradient=(rx*dFdx(relief)+ry*dFdy(relief))/det;
        N=normalize(N-.011*nearDetail*gradient);
      }
    #endif
  }
  float mineral=smoothstep(.62,.84,chips)*nearDetail;
  float pores=smoothstep(.67,.92,grain)*nearDetail;
  col=mix(col*vec3(.92,.88,.87),col*vec3(1.11,1.045,.94),bulk);
  col=mix(col,vec3(.68,.60,.44),mineral*.25);
  t=.88+.22*bulk+.20*(sheet-.5)-.14*pores;
  surfaceGloss=mix(.011,.039,mineral);
"""

def apply(s):
    if 'YARD_EARTH_DETAIL' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:90],s.count(a))
        s=s.replace(a,b,1)
    # Replace the linear inward shift with a small organic relief. Its
    # derivative is positive and it vanishes at both anchored endpoints.
    marker='     const v=mix(q.f,q.u,t);\n     // Undulate the middle seam'
    one(marker,'''     const [wx,wz]=q.f;
     const knurl=Math.sin(wx*4.7+wz*6.1)*Math.cos(wx*7.3-wz*4.0);
     const relief=inYard?.23*t*(1-t)*knurl*Math.sin(h*Math.PI):0;
     const v=mix(q.f,q.u,t+relief);
     // Undulate the middle seam''')
    one('const wave=inYard?seam*(.024*Math.sin(x*7.4+z*6.2)+.011*Math.cos(x*11.8-z*9.1)):0;',
        '''const upperWave=Math.max(0,1-Math.abs(h-.877)/.118);
     const wave=inYard?seam*(.034*Math.cos(x*7.7+z*6.5)+.012*Math.sin(x*11.8-z*9.1))
       +upperWave*(.014*Math.sin(x*7.3+z*5.9)+.006*Math.cos(x*12.4-z*10.1)):0;''')
    one('   split(a,b);split(T,V);\n   const ts=cuts.sort',
        '''   split(a,b);split(T,V);
   if(inYard){
    const parts=Math.ceil(Math.max(edge.l,Math.hypot(T[0]-V[0],T[1]-V[1]))/.21);
    for(let i=1;i<parts;i++)cuts.push(i/parts);
   }
   const ts=cuts.sort''')
    one('     if(len>eps)put(q,n.map(x=>x/len),lo[2],s.sheer?54:53);',
        '''     if(len>eps){
      // Material color follows the course height, with continuous values
      // across panels. Regular consumers can still take one panel tint.
      const color=put.vertexTint&&inYard?(i=>i===1||i===2?(hi[2]??lo[2]):lo[2]):lo[2];
      put(q,n.map(x=>x/len),color,s.sheer?54:53);
     }''')
    one('    wideLight.mesh(s,put,(...args)=>props.push(args),stitchedAtlas&&underlayPolicy.fallback(s.id));',
        '''    const defer=(...args)=>props.push(args);
    defer.vertexTint=true;
    wideLight.mesh(s,put,defer,stitchedAtlas&&underlayPolicy.fallback(s.id));''')
    a=s.index('  // Baked course colors provide the major seam.')
    b=s.index('\n}\nelse if(kind>52.5&&kind<53.5){',a)
    s=s[:a]+MATERIAL.rstrip()+s[b:]
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1])
    src=path.read_text()
    result=apply(src)
    if result!=src:
        path.write_text(result)
