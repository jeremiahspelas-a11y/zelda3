"""Install two connected north-east map modules without changing the existing world foundation."""
from pathlib import Path
import json,sys
here=Path(__file__).resolve().parent
atlas=here.parent/'atlas'
sys.path.insert(0,str(atlas))
from east_chunks import install_source

def prepare_east(s,out):
    evidence=json.loads((atlas/'east-evidence.json').read_text())
    terrain=install_source(out.parent/'world',evidence)
    mark='const CONNECTED_WORLD='
    i=s.index(mark)+len(mark)
    old,n=json.JSONDecoder().raw_decode(s[i:])
    for k in set(old['areas']) & set(evidence['areas']):
        assert old['areas'][k]['grid']==evidence['areas'][k]['grid'] and old['areas'][k]['origin']==evidence['areas'][k]['origin']
    old['areas'].update(evidence['areas']);old['routes'].extend(evidence['routes'])
    encode=lambda x:json.dumps(x,separators=(',',':'))
    return s[:i]+encode(old)+s[i+n:], terrain

def place_east(s,terrain):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:125],s.count(a))
        s=s.replace(a,b,1)
    one('const OUTDOOR_FORMS=', 'const EAST_TERRAIN='+json.dumps(terrain,separators=(',',':'))+';\nconst EAST_IDS=new Set([18,26]), EAST_WATER_Y=1.46;\nconst OUTDOOR_FORMS=')
    one(' function areaHeight(s,x,z){', (here/'environment/east-water.js').read_text()+'\n function areaHeight(s,x,z){\n  if(EAST_IDS.has(s.id))return eastHeight(x,z);')
    key='(s.id===16||s.id===17||s.id===34||s.id===40||s.id===41)'
    assert s.count(key)==2
    s=s.replace(key,'('+key[1:-1]+'||EAST_IDS.has(s.id))')
    one('   drawSharedTrees(s,v);', '''   if(EAST_IDS.has(s.id)) {
    const ecological=environmentKit(s,EAST_TERRAIN.kit[s.id],v,put,box);
    ecological.shrub();ecological.stump();eastDetails(s,v,put,box);
   }
   drawSharedTrees(s,v);''')
    one('if(s.id===34||s.id===MAZE_MODULE.id||s.id===ANNEX_MODULE.id)continue;', 'if(EAST_IDS.has(s.id)||s.id===34||s.id===MAZE_MODULE.id||s.id===ANNEX_MODULE.id)continue;')
    # Restricted to new chunks: native rock-face diagonals and ledges are
    # blocked until their traversal has been authored, including player radius.
    one('function free(s,x,z,r=.16){', '''function eastBlocked(s,k){
  return s.type==='area'&&EAST_IDS.has(s.id)&&(k===9||k>=16&&k<=19||k>=24&&k<=27||k>=40&&k<=47);
 }
 function free(s,x,z,r=.16){''')
    one("if(hard(tile(s,x+dx,z+dz),s.type==='room'))return null;", "{const k=tile(s,x+dx,z+dz);if(hard(k,s.type==='room')||eastBlocked(s,k))return null;}")
    one("if(s&&hard(tile(s,x,z),false))return {...q,reason:'Trail edge'};","if(s&&(hard(tile(s,x,z),false)||eastBlocked(s,tile(s,x,z))))return {...q,reason:'Trail edge'};")
    one('  }else if(connArea<35.){', '''  }else if(connArea<27.){
    float wear=noise(uv*1.8),meadow=noise(uv*.43);
    vec3 turf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),meadow);
    turf*=.87+.23*wear+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
    turf=mix(turf,vec3(.36,.35,.22),.17*smoothstep(.54,.82,wear));
    float retain=(connArea<19.)?smoothstep(.025,1.85,world.x-connRect.x):1.;
    col=mix(turf,col,max(rock,dirt)*retain);
  }else if(connArea<35.){''')
    one("Village · Maze · South Annex · Smithy refined. Fortune Teller and Lost Woods remain earlier blockouts.","Village · Northern Pond · West Woods · Maze · South Annex · Smithy. Follow the gold trails on the combined sprite map.")
    return s
