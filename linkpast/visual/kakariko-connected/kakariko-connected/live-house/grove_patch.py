"""Connect the existing Annex to screen 42 at its one verified native border opening."""
from pathlib import Path
import hashlib
import json

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from collision.compile import compiler

here=Path(__file__).resolve().parent

def prepare_grove(s,out):
    w=out.parent/'world'
    root=here.parents[1]
    rom,=root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    read=compiler(root/'kak-source',rom)
    before,after=read(41),read(42)
    region=json.loads((w/'kakariko-combined.json').read_text())
    full=json.loads((w/'overworld-light.json').read_text())
    feature=next(a for a in region['screens'] if a['id']==42)
    x,z,W,H=feature['rect']
    im=Image.open(w/region['image']).convert('RGB').crop((x,z,x+W,z+H))
    assert hashlib.sha256(im.tobytes()).hexdigest()==region['checks']['42']
    assert im.tobytes()==Image.open(w/'overworld-light.png').convert('RGB').crop((1024,2560,1536,3072)).tobytes()
    edge,= [e for e in full['edges'] if e[:2]==[41,42]]
    lo,hi=[(v-2560)//8 for v in (edge[3],edge[5])]
    ok={0,0x48,0x4a,0x40,0x04,0x05}
    for j in range(lo,hi):
        for t in range(3):
            assert before[j*64+63-t] in ok and after[j*64+t] in ok,(j,t)
    # Do not use the visual image alone as a walkability mask.
    q=[(1,(lo+hi)//2)]; seen=set(q)
    for i,j in q:
        for u,v in ((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
            if 0<=u<64 and 0<=v<64 and (u,v) not in seen and after[v*64+u] in ok:
                seen.add((u,v));q.append((u,v))
    assert len(seen)==171 and any(j==63 for _,j in seen), len(seen)

    feature.update(status='playable',name='Haunted Grove')
    full['screens'][42].update(playable=True)
    gate={'id':'41-42-0','a':41,'b':42,'d':'e','window':[lo,hi],'seam':[32,32+(lo+hi)/4]}
    region['trails']=[u for u in region['trails'] if u['id']!=gate['id']]+[gate]
    for n,obj in [('kakariko-combined',region),('overworld-light',full)]:
        (w/(n+'.json')).write_text(json.dumps(obj,separators=(',',':')))
    im.save(w/'a42.png',optimize=True)
    r,g,b=np.moveaxis(np.asarray(im).astype('int16'),-1,0)
    # Bake a semantic material mask, not the sprite artwork, into the world terrain kit.
    palette=(r>=99)&(g>=75)&(r>g+6)&(r<b+104)
    soil=(gaussian_filter(palette.astype('float32'),8)>.62)&(np.indices(r.shape)[1]<36)
    meadow=gaussian_filter(((g>r+23)&(g>b+23)).astype('float32'),9)
    bloom=gaussian_filter(((r>123)&(g>153)&(b>105)&(np.abs(g-r)<67)).astype('float32'),6)
    mask=np.stack([gaussian_filter(soil.astype('float32'),4),bloom,meadow],axis=-1)
    Image.fromarray(np.uint8(np.clip(mask*255,0,255))).resize((256,256),Image.Resampling.LANCZOS).save(w/'a42-material.png',optimize=True)
    # Confirm the large stump east of the entrance by both its sprite and its native blocker.
    stump=[15,15.0]
    assert any(after[i*64+j] in (1,2,0x27,0x57) for i in range(29,33) for j in range(28,32))
    key='const CONNECTED_WORLD='
    i=s.index(key)+len(key); state,n=json.JSONDecoder().raw_decode(s[i:])
    state['areas']['42']={'id':42,'name':feature['name'],'origin':feature['origin'],'image':'a42.png','grid':after.hex()}
    state['routes'].append([41,42,'e',[[lo,hi]]])
    return s[:i]+json.dumps(state,separators=(',',':'))+s[i+n:],{'stumps':[stump],'shrubs':[],'reachable':len(seen)}

def finish_grove(s,config):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:140],s.count(a))
        s=s.replace(a,b,1)
    one('const OUTDOOR_FORMS=','const GROVE_KIT='+json.dumps(config,separators=(',',':'))+';\nconst OUTDOOR_FORMS=')
    one(' function areaHeight(s,x,z){', ''' function groveHeight(x,z){
  const X=x-32,Z=z-32,w=1-smooth(X/2.15),n=1-smooth(Z/2.15);
  const ground=(.028*Math.sin(X*.34)+.033*Math.sin(Z*.41+X*.16))*smooth(X/4)*smooth(Z/4);
  const west=annexHeight(32,z),north=smithyHeight(x,32);
  // The west join preserves the Annex exactly. The north blend stops at the corner
  // where the existing western neighbor sets the shared vertex elevation.
  return west*w+(1-w)*(north*n+ground*(1-n));
 }
 function areaHeight(s,x,z){
  if(s.id===42)return groveHeight(x,z);''')
    a='s.id===41||EAST_IDS.has(s.id)'
    assert s.count(a)==2,s.count(a)
    s=s.replace(a,'s.id===41||s.id===42||EAST_IDS.has(s.id)')
    one('if(EAST_IDS.has(s.id)||s.id===34||','if(EAST_IDS.has(s.id)||s.id===42||s.id===34||')
    one('   drawSharedTrees(s,v);','   if(s.id===42)environmentKit(s,GROVE_KIT,v,put,box).stump();\n   drawSharedTrees(s,v);')
    one("s.type==='area'&&EAST_IDS.has(s.id)&&(k===9","s.type==='area'&&(EAST_IDS.has(s.id)||s.id===42)&&(k===9")
    one('  if(connArea<18.){','''  if(connArea>41.5){
   float meadow=noise(uv*.43),wear=noise(uv*1.8);
   vec3 turf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),meadow)*(.87+.23*wear+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.));
   vec3 loam=mix(vec3(.52,.423,.288),vec3(.646,.53,.34),patches)*(.91+.19*grit);
   float flowers=smoothstep(.06,.31,mask.g)*smoothstep(.70,.93,filteredNoise(uv*42.));
   col=mix(mix(turf,loam,dirt*.84),vec3(.64,.72,.50),flowers*.57);t=1.;
  }else if(connArea<18.){''')
    one('  col=mix(col,shared,ramp);','''  col=mix(col,shared,ramp);
  if(connArea==41.||connArea==42.){
   float join=1.-smoothstep(.025,1.36,abs(world.x-32.));
   float trace=1.-smoothstep(.30,.90,abs(world.z-57.)+.10*noise(uv*2.2));
   vec3 grass=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),noise(uv*.43));
   grass*=.87+.23*noise(uv*1.8)+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
   col=mix(col,mix(grass,shared,trace),join);
  }''')
    one("place==='woods'?openTrail('18-26-0'):set", "place==='woods'?openTrail('18-26-0'):place==='grove'?openTrail('41-42-0'):place==='oak'?set(null,find(null,-8,-18.2,1.15),0):set")
    one("['3D overview',()=>setCameraMode('map')]", "['Green trunk close-up',()=>readyExplore('oak')],['Walk into Haunted Grove',()=>readyExplore('grove')],['3D overview',()=>setCameraMode('map')]")
    one('Village · Northern Pond · West Woods · Maze · South Annex · Smithy.','Village · Northern Pond · West Woods · Maze · South Annex · Smithy · Haunted Grove.')
    return s
