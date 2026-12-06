"""One approved Kakariko rock material across the original wall and new atlas banks."""
from pathlib import Path
import json
from environment.kakariko_recipe import bank_pass
here=Path(__file__).resolve().parent

def apply_recipe(s,out,base):
    i=s.index('const HYDRO=')+len('const HYDRO=')
    d,n=json.JSONDecoder().raw_decode(s[i:])
    d=bank_pass(out.parent/'world',base,d)
    s=s[:i]+json.dumps(d,separators=(',',':'))+s[i+n:]
    # Use one GLSL rock function for the established wall and the sculpted banks.
    match="else if(kind<11.5&&kind>10.5){vec2 q=vec2(world.x+world.z*.67,world.y);float coarse=noise(q*vec2(1.8,2.7));float grit=noise(q*34.0);float stratum=noise(vec2(q.x*.7,q.y*5.5+noise(q*1.2)*1.9));t=.66+.25*coarse+.17*stratum+.15*grit;col=mix(col,vec3(.40,.28,.16),.13*noise(q*4.0));}"
    assert s.count(match)==1 and s.count('void main(){vec3 N=')==1
    s=s.replace(match,"else if(kind<11.5&&kind>10.5){vec4 rockKak=kakarikoBank(world,col);col=rockKak.rgb;t=rockKak.a;}",1)
    body=match.split('{',1)[1][:-1].replace(';t=', ';float t=',1)
    s=s.replace('void main(){vec3 N=', 'vec4 kakarikoBank(vec3 world,vec3 col){'+body+'return vec4(col,t);}\nvoid main(){vec3 N=',1)
    # Author the skin on the single terrain mesh. Bank placement comes from the
    # full atlas pixels keyed to the actual ROM water, not from chunk borders.
    marker='  col=mix(col,shared,ramp);'
    assert s.count(marker)==1
    rgb=','.join(f'{n/255:.8f}' for n in d['style']['bank'])
    s=s.replace(marker,marker+'''
  if(connArea==18.||connArea==26.||connArea==34.){
    float wall=smoothstep(.10,.47,mask.g)*smoothstep(.035,.39,1.-N.y);
    if(wall>.01){vec4 kak=kakarikoBank(world,vec3('''+rgb+'''));
    col=mix(col,kak.rgb*kak.a,wall);}
  }''',1)
    # Soft normals come from the actual shared support, not a high-poly
    # overlay. Neighboring faces no longer tint as separate square patches.
    key="    const p=y(x,z),nx=2*(p-y(x+.5,z)),nz=2*(p-y(x,z+.5)),d=Math.hypot(nx,1,nz);"
    assert s.count(key)==1
    s=s.replace(key,"""    if(EAST_IDS.has(s.id)){
     const pts=[[x,z],[x,z+.5],[x+.5,z+.5],[x+.5,z]];
     const vertices=pts.map(([X,Z])=>{
      const nx=y(X-.25,Z)-y(X+.25,Z),nz=y(X,Z-.25)-y(X,Z+.25),m=Math.hypot(nx,.5,nz);
      return [X,y(X,Z),Z,1,1,1,MAZE_PIXELS?29:32,nx/m,.5/m,nz/m];
     });
     for(const k of [0,1,2,0,2,3])v.push(...vertices[k]);
     continue;
    }
"""+key,1)
    return s
