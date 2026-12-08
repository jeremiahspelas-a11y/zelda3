"""Resize only textures in the original Guardian GLB; keep geometry, rig, and clips."""
import argparse, hashlib, io, json, struct
from pathlib import Path
from PIL import Image

SOURCE='4408a91adfa7c34a0b401f4452e8476e20b3fb448ce0d9a4580f6affe9093bc9'
def mobile(in_file,out_file):
    source=in_file.read_bytes()
    if hashlib.sha256(source).hexdigest()!=SOURCE: raise ValueError('Not the verified original')
    magic,version,size,n,fmt=struct.unpack_from('<4sIIII',source)
    assert magic==b'glTF' and version==2 and size==len(source) and fmt==0x4e4f534a
    g=json.loads(source[20:20+n])
    _,fmt=struct.unpack_from('<II',source,20+n)
    assert fmt==0x004e4942 and len(g['buffers'])==1 and len(g['skins'][0]['joints'])==66 and len(g['animations'])==15
    payload=source[28+n:]
    images={i['bufferView']:i for i in g['images']}
    ranges=sorted((v.get('byteOffset',0),v.get('byteOffset',0)+v['byteLength']) for v in g['bufferViews'])
    assert all(b<=c for (_,b),(c,_) in zip(ranges,ranges[1:]))
    rebuilt=bytearray()
    for index,v in enumerate(g['bufferViews']):
        assert v['buffer']==0
        start=v.get('byteOffset',0); data=payload[start:start+v['byteLength']]
        if index in images:
            image=Image.open(io.BytesIO(data))
            image.thumbnail((1024,1024),Image.Resampling.LANCZOS)
            mem=io.BytesIO()
            if images[index]['mimeType']=='image/png':
                image.save(mem,'PNG',optimize=True)
            else:
                image.convert('RGB').save(mem,'JPEG',quality=91,optimize=True)
            data=mem.getvalue()
        rebuilt.extend(bytes(-len(rebuilt)%4))
        v.update(byteOffset=len(rebuilt),byteLength=len(data))
        rebuilt.extend(data)
    g['buffers'][0]['byteLength']=len(rebuilt)
    obj=json.dumps(g,separators=(',',':')).encode()
    obj+=b' '*(-len(obj)%4)
    rebuilt.extend(bytes(-len(rebuilt)%4))
    out_file.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(obj)+len(rebuilt),len(obj),0x4e4f534a)+
                         obj+struct.pack('<II',len(rebuilt),0x004e4942)+rebuilt)
    print(len(source),'→',out_file.stat().st_size,'bytes; all 66 joints and 15 clips preserved')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('master',type=Path);p.add_argument('out',type=Path)
    a=p.parse_args();mobile(a.master,a.out)
