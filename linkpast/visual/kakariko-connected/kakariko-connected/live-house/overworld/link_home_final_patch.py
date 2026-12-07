"""Fireplace framing clearance, visible headers, and detailed room materials."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

BOUNCE = """// Localized reflected heat stays inside Link's cottage.
vec3 linkHouseBounce(vec3 p,vec3 normal){
 if(p.x<105.19||p.x>110.81||p.z<44.43||p.z>48.69||p.y<.96||p.y>4.7)return vec3(0.);
 vec3 delta=vec3(109.70,1.24,44.64)-p;
 float k=1./(1.+dot(delta*vec3(1.1,1.6,.91),delta*vec3(1.1,1.6,.91))*1.45);
 float facing=.30+.70*max(dot(normal,normalize(delta+vec3(.0002))),0.);
 float jitter=.96+.08*sin(sourceTime*7.9)+.035*sin(sourceTime*15.1);
 return vec3(.58,.277,.085)*k*facing*jitter;
}
"""
FLOOR = """if(kind>57.5&&kind<58.5){
 vec2 mapUV=(world.xz-connRect.xy)/connRect.zw;
 vec2 dim=vec2(224.,176.),px=mapUV*dim-.5;
 vec2 I=floor(px),uvs=fract(px);uvs=uvs*uvs*(3.-2.*uvs);
 vec2 a=(I+.5)/dim,incr=1./dim;
 vec3 AA=texture2D(connSampler,a).rgb,BA=texture2D(connSampler,a+vec2(incr.x,0.)).rgb;
 vec3 AB=texture2D(connSampler,a+vec2(0.,incr.y)).rgb,BB=texture2D(connSampler,a+incr).rgb;
 vec3 roomWood=mix(mix(AA,BA,uvs.x),mix(AB,BB,uvs.x),uvs.y);
 vec2 fibers=vec2(world.x*3.,world.z*39.+filteredNoise(world.xz*4.)*1.1);
 float grain=filteredNoise(fibers),wear=filteredNoise(world.xz*2.2);
 roomWood*=.90+.16*grain+.10*wear;
 gl_FragColor=vec4(clamp(roomWood*(1.+linkHouseBounce(world,N)),0.,1.),1.);return;
}"""

def apply(s):
    from importlib import import_module
    # Furnishings are an authoritative shared module, also in a rebuilt site.
    refresh=import_module((__package__+'.' if __package__ else '')+'link_home_furnish_patch').apply
    s=refresh(s)
    if 'function linkHomeRoofChimneyClearance(' not in s:
        a=s.index('// Shorten the follow rig only on the approach')
        b=s.index('function emitSpriteBuilding(',a)
        s=s[:a]+(HERE/'link_home_roof.js').read_text()+'\n'+s[b:]
    if 'vec3 linkHouseBounce(' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:115],s.count(a))
        s=s.replace(a,b,1)
    one('void main(){vec3 N=normalize(normal+vec3(.00001));',BOUNCE+'void main(){vec3 N=normalize(normal+vec3(.00001));')
    one('if(kind>59.5&&kind<61.5){',
        (HERE/'link_home_materials.glsl').read_text()+'\nif(kind>59.5&&kind<61.5){')
    one('if(kind>57.5&&kind<58.5){\n gl_FragColor=vec4(texture2D(connSampler,(world.xz-connRect.xy)/connRect.zw).rgb,1.);return;\n}',FLOOR)
    one('vec3 lit=albedo*(hemi*sky+warm*ndl*shadow*.77);',
        'vec3 lit=albedo*(hemi*sky+warm*ndl*shadow*.77+linkHouseBounce(world,N));')
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1]);path.write_text(apply(path.read_text()))
