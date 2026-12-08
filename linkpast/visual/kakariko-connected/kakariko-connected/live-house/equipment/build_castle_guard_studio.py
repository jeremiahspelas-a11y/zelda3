"""Private palette and variant generation for the already-approved Sentinel."""
from pathlib import Path
import io,json,struct,sys,shutil,hashlib
import numpy as np
from PIL import Image

def decode(raw):
    magic,version,total=struct.unpack_from('<4sII',raw)
    assert (magic,version,total)==(b'glTF',2,len(raw))
    n=struct.unpack_from('<I',raw,12)[0]
    return json.loads(raw[20:20+n]),raw[28+n:]

def slices(doc,bin):
    return [bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in doc['bufferViews']]

def encode(doc,chunks):
    out=bytearray()
    for v,d in zip(doc['bufferViews'],chunks):
        out.extend(bytes(-len(out)%4));v.update(byteOffset=len(out),byteLength=len(d));out.extend(d)
    out.extend(bytes(-len(out)%4));doc['buffers'][0]['byteLength']=len(out)
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    return struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(out),len(j),0x4e4f534a)+j+struct.pack('<II',len(out),0x004e4942)+out

DESIGNS={
 'green-soldier':{'shade':(0,156,57),'bright':(140,222,49),'height':1.92,'sword':1,'shield':True,'id':'$42'},
 'blue-soldier':{'shade':(82,115,206),'bright':(181,148,255),'height':1.92,'sword':1,'shield':True,'id':'$41'},
 'knife-guard':{'shade':(0,156,57),'bright':(140,222,49),'height':1.58,'sword':.50,'shield':False,'id':'$4B'},
}

def recolor(image,design):
    src=np.asarray(image.convert('RGB')).copy()
    hsv=np.asarray(Image.fromarray(src).convert('HSV')).astype(float)
    rgb=src.astype(float)
    h,s,v=[x for x in np.moveaxis(hsv,-1,0)]
    ease=lambda z:np.clip(z,0,1)**2*(3-2*np.clip(z,0,1))
    # Suppress red/orange leather, low-value interior seams, and non-gold
    # plate accents. Smooth feathered weights avoid JPEG edge halos.
    mix=ease((h-18)/12)*ease((59-h)/11)*ease((s-40)/32)*ease((v-83)/36)
    shade,bright=(np.array(design[k],float) for k in ('shade','bright'))
    stops=np.array([68,155,226,255])
    rgb_stops=np.array([shade*.23,shade,bright,bright*.47+255*.53])
    target=np.stack([np.interp(v,stops,rgb_stops[:,i]) for i in range(3)],axis=-1)
    result=np.rint(rgb*(1-mix[...,None])+target*mix[...,None]).astype(np.uint8)
    return Image.fromarray(result),{'platePixels':int(np.count_nonzero(mix>.5)),'preservedPixels':int(np.count_nonzero(mix==0))}

def repack(src,out,design,name):
    doc,bin=decode(src);chunks=slices(doc,bin)
    old=[x for x in chunks]
    skin=doc['skins'][0];assert len(skin['joints'])==58
    tex=doc['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    view=doc['images'][doc['textures'][tex]['source']]['bufferView']
    pic,data=recolor(Image.open(io.BytesIO(chunks[view])),design)
    buf=io.BytesIO();pic.save(buf,'JPEG',quality=92,subsampling=0,optimize=True);chunks[view]=buf.getvalue()
    prim=doc['meshes'][0]['primitives'][0]
    if name=='knife-guard':
        a=doc['accessors'][prim['attributes']['POSITION']]
        pos=np.frombuffer(chunks[a['bufferView']],dtype='<f4',count=a['count']*3,offset=a.get('byteOffset',0)).reshape(-1,3).copy()
        t=pos[:,1]/1.70
        w=np.interp(t,[0,.23,.53,.74,.91,1],[.97,.94,.89,.89,.92,.92])
        # Keep hand sockets aligned relative to the skeleton in the source
        # T-pose; narrow helmet, torso, and limb thickness, not hand reach.
        m=np.clip((np.abs(pos[:,0])-.40)/.27,0,1)
        pos[:,0]*=w+(1-w)*m;pos[:,2]*=np.interp(t,[0,.53,.74,1],[.92,.84,.86,.92])
        a['min']=pos.min(axis=0).tolist();a['max']=pos.max(axis=0).tolist()
        off=a.get('byteOffset',0);q=chunks[a['bufferView']];size=pos.nbytes
        chunks[a['bufferView']]=q[:off]+pos.tobytes()+q[off+size:]
        # Make the smaller proportions part of the downloaded GLB, too.
        # The wrapper sits above the original skel and never renumbers joints.
        for scene in doc['scenes']:
            factor=design['height']/DESIGNS['green-soldier']['height']
            root=len(doc['nodes'])
            doc['nodes'].append({'name':'Knife guard sized root','scale':[factor]*3,'children':scene['nodes']})
            scene['nodes']=[root]

    assert (skin, [c['name'] for c in doc['animations']])==(decode(src)[0]['skins'][0],[c['name'] for c in decode(src)[0]['animations']])
    delta=[i for i,(a,b) in enumerate(zip(old,chunks)) if a!=b]
    assert len(delta)==(2 if name=='knife-guard' else 1)
    doc.setdefault('extras',{})['castleGuardStudio']={'sprite':design['id'],'scaleHeight':design['height'],'separateGearInViewer':True}
    out.write_bytes(encode(doc,chunks))
    return {'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'bodyBytes':out.stat().st_size,'jointCount':58,'animationCount':len(doc['animations']),**data,**design}

def main():
    src,root=sys.argv[1:];root=Path(root);root.mkdir(parents=True,exist_ok=True)
    src=Path(src).read_bytes()
    manifest={k:repack(src,root/(k+'.glb'),v,k) for k,v in DESIGNS.items()}
    here=Path(__file__).parent
    for name in ('castle-guard-studio.html','castle-guard-studio.js'):
        shutil.copyfile(here/name,root/('index.html' if name.endswith('.html') else 'studio.js'))
    actor=(here/'palace-guard-actor.js').read_text()
    actor=actor.replace("'../young/vendor/GLTFLoader.js'","'../connected-village/young/vendor/GLTFLoader.js'")
    for a,b in [
        ('export function rigSentinel(asset){','export function rigSentinel(asset,gearBuilder=buildGear){'),
        ('const {sword,shield}=buildGear();','const {sword,shield}=gearBuilder();'),
        ('function pose(t,watching){','function pose(t,watching,studioClip){'),
        ('  idle.enabled=true;alert.enabled=true;\n  idle.setEffectiveWeight(watching?0:1);alert.setEffectiveWeight(watching?1:0);','''  if(studioClip){
   const active=mix.clipAction(clip(studioClip));active.enabled=true;active.setEffectiveWeight(1).play();
   for(const a of asset.animations)if(a.name!==studioClip)mix.existingAction(a)?.stop();
  }else{
   idle.enabled=true;alert.enabled=true;
   idle.setEffectiveWeight(watching?0:1);alert.setEffectiveWeight(watching?1:0);
  }'''),
    ]:
        assert actor.count(a)==1,a
        actor=actor.replace(a,b)
    (root/'studio-actor.js').write_text(actor)
    (root/'variants.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps(manifest,indent=2))
if __name__=='__main__':main()
