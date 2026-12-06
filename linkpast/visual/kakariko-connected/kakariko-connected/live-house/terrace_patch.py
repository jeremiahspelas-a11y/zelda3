"""Close the original Grove loop through screen 50 using native entrances and grade."""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from collision.compile import compiler

here=Path(__file__).resolve().parent

def prepare_terrace(s,out):
    w=out.parent/'world';root=here.parents[1]
    rom,=root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    read=compiler(root/'kak-source',rom)
    before,after=read(42),read(50)
    g=np.frombuffer(after,np.uint8).reshape(64,64)
    regional=json.loads((w/'kakariko-combined.json').read_text())
    full=json.loads((w/'overworld-light.json').read_text())
    whole=Image.open(w/'overworld-light.png').convert('RGB')
    im=whole.crop((1024,3072,1536,3584))
    old=Image.open(w/regional['image']).convert('RGB')
    atlas=Image.new('RGB',(1536,2560),(20,32,24))
    atlas.paste(old.crop((0,0,1536,2048)),(0,0));atlas.paste(im,(1024,2048))
    atlas.save(w/regional['image'],optimize=True)
    regional['size']=[96,160]
    tile={'id':50,'origin':[32,64],'rect':[1024,2048,512,512],'name':'Haunted Terrace',
          'paletteInherited':True,'status':'playable'}
    regional['screens']=[a for a in regional['screens'] if a['id']!=50]+[tile]
    regional['checks']['50']=hashlib.sha256(im.tobytes()).hexdigest()
    full['screens'][50]['playable']=True
    full['matchedKakarikoCrops']=len(regional['screens'])
    routes=[]
    gates=[]
    for a,b,x,z,X,Z,k in full['edges']:
        if (a,b)!=(42,50):continue
        lo,hi=(x-1024)//8,(X-1024)//8
        for i in range(lo,hi):
            for d in range(3):
                assert before[(63-d)*64+i] in (0,0x48) and after[d*64+i] in (0,0x48)
        gates.append({'id':f'42-50-{len(routes)}','a':42,'b':50,'d':'s',
                      'window':[lo,hi],'seam':[32+(lo+hi)/4,64]})
        routes.append([lo,hi])
    assert len(routes)==2
    start=((routes[0][0]+routes[0][1])//2,1);goal=((routes[1][0]+routes[1][1])//2,1)
    stack=[start];visited=set(stack)
    for i,j in stack:
        for p in [(i-1,j),(i+1,j),(i,j-1),(i,j+1)]:
            u,v=p
            if 0<=u<64 and 0<=v<64 and p not in visited and g[v,u] in (0,0x48,0x4a,4,5,0x40):
                visited.add(p);stack.append(p)
    assert goal in visited and len(visited)==1651
    regional['trails']=[a for a in regional['trails'] if not (a['a']==42 and a['b']==50)]+gates
    for n,data in [('overworld-light',full),('kakariko-combined',regional)]:
        (w/(n+'.json')).write_text(json.dumps(data,separators=(',',':')))
    im.save(w/'a50.png',optimize=True)
    rgb=np.asarray(im,dtype=np.int16)
    R,G,B=np.moveaxis(rgb,-1,0)
    clay=(R>=100)&(G>=81)&(R-G>=10)&(R-G<=72)&(G-B>17)
    # Canyon surface, separated from the forest by the native cliff strip.
    # Use its original canyon palette, not unrelated dirt footsteps.
    sand=(R>=109)&(G>=93)&(G-B>=31)&(R-G<28)&(np.indices(R.shape)[0]>256)
    green=(G>R+25)&(G>B+21)
    loam=gaussian_filter((clay|sand).astype('float32'),4.6)
    cliff=np.zeros((64,64),dtype=float)
    for j,i in np.ndindex(g.shape):
        if g[j,i] in (0x18,0x1a,0x10,0x12,*range(0x28,0x30)):cliff[j,i]=1
    cliffPX=np.repeat(np.repeat(cliff,8,0),8,1)
    stone=gaussian_filter(cliffPX,5.9)
    x,z=np.meshgrid(np.arange(65)*.5,np.arange(65)*.5)
    # Lower terraces only beyond the western escarpment traced in the atlas.
    edge=np.interp(z,[0,9.2,10.6,13.7,16,17.5,20,23,27.5,32],[-5,-5,2.6,5.1,7.2,11.4,16.5,21,25.1,35])
    slope=np.clip((edge-x+.52)/1.6,0,1)
    h=-1.3*slope*slope*(3-2*slope)
    # Low-amplitude moss under the upper woods; exact north edge comes from Grove.
    h+=.052*np.sin(x*.46)*np.sin(z*.49)
    mask=np.stack([loam,stone,gaussian_filter(green.astype('float32'),3.8)],axis=-1)
    Image.fromarray(np.uint8(np.clip(mask*255,0,255))).resize((256,256),Image.Resampling.LANCZOS).save(w/'a50-material.png',optimize=True)
    shrubs=[]
    for j in range(0,64,2):
        for i in range(0,64,2):
            if np.all(np.isin(g[j:j+2,i:i+2],[0x50,0x51])):
                shrubs.append([i/2+.5,j/2+.5])
    assert len(shrubs)==31
    key='const CONNECTED_WORLD=';i=s.index(key)+len(key);d,n=json.JSONDecoder().raw_decode(s[i:])
    d['areas']['50']={'id':50,'name':tile['name'],'origin':tile['origin'],'image':'a50.png','grid':after.hex()}
    d['routes'].append([42,50,'s',routes])
    config={'stumps':[],'shrubs':shrubs,'reachable':len(visited),'heights':np.round(h*1000).astype(int).ravel().tolist()}
    return s[:i]+json.dumps(d,separators=(',',':'))+s[i+n:],config

def finish_terrace(s,cfg):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:140],s.count(a))
        s=s.replace(a,b,1)
    one('const GROVE_KIT=', 'const TERRACE_KIT='+json.dumps(cfg,separators=(',',':'))+';\nconst GROVE_KIT=')
    one(' function areaHeight(s,x,z){', ''' function terraceHeight(x,z){
  const X=Math.min(64,Math.max(0,(x-32)*2)),Z=Math.min(64,Math.max(0,(z-64)*2));
  const i=Math.floor(X),j=Math.floor(Z),u=Math.min(64,i+1),v=Math.min(64,j+1);
  const h=TERRACE_KIT.heights, f=X-i, g=Z-j;
  const a=h[j*65+i]*(1-f)+h[j*65+u]*f,b=h[v*65+i]*(1-f)+h[v*65+u]*f;
  const grade=(a*(1-g)+b*g)*.001,k=smooth((z-64)/1.55);
  return groveHeight(x,64)*(1-k)+grade*k;
 }
 function areaHeight(s,x,z){
  if(s.id===50)return terraceHeight(x,z);''')
    a='s.id===42||EAST_IDS.has(s.id)'
    assert s.count(a)==2
    s=s.replace(a,'s.id===42||s.id===50||EAST_IDS.has(s.id)')
    one('if(EAST_IDS.has(s.id)||s.id===42||','if(EAST_IDS.has(s.id)||s.id===42||s.id===50||')
    one('   drawSharedTrees(s,v);','   if(s.id===50)environmentKit(s,TERRACE_KIT,v,put,box).shrub();\n   drawSharedTrees(s,v);')
    one('s.type===\'area\'&&(EAST_IDS.has(s.id)||s.id===42)',"s.type==='area'&&(EAST_IDS.has(s.id)||s.id===42||s.id===50)")
    one('  if(connArea>41.5){','''  if(connArea==50.){
   vec3 turf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),noise(uv*.43))*(.87+.23*noise(uv*1.8)+.12*grit+.07*small);
   vec3 clay=mix(vec3(.42,.327,.215),vec3(.65,.51,.32),patches);
   col=mix(mix(turf,clay,dirt),vec3(.41,.328,.246),rock*.88);t=1.;
  }else if(connArea>41.5){''')
    one("  if(connArea==41.||connArea==42.){",'''  if(connArea==42.||connArea==50.){
   float edge=(1.-smoothstep(.015,1.42,abs(world.z-64.)));
   vec3 seamGrass=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),noise(uv*.43))*(.87+.23*noise(uv*1.8)+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.));
   col=mix(col,seamGrass,edge);
  }
  if(connArea==41.||connArea==42.){''')
    one("place==='grove'?openTrail('41-42-0'):","place==='grove'?openTrail('41-42-0'):place==='grove-loop'?openTrail('42-50-0'):")
    one("if(requestedPlay!==null&&gl)requestAnimationFrame", "if(new URLSearchParams(location.search).get('canopy')==='1'&&gl)requestAnimationFrame(()=>{setCameraMode('map');tx=47;tz=48;az=0;el=Math.PI/2;zoom=2.35;dirty=true;});\nif(requestedPlay!==null&&gl)requestAnimationFrame")
    return s
