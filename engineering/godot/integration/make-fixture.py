#!/usr/bin/env python3
"""Generate an original planar indexed mesh as a self-contained glTF binary."""
import json, pathlib, struct, sys
out = pathlib.Path(sys.argv[1])
n = 24
vertices = [(float(x), 0.0, float(z)) for z in range(n+1) for x in range(n+1)]
indices = []
for z in range(n):
    for x in range(n):
        a = z*(n+1)+x
        indices.extend([a,a+n+1,a+1,a+1,a+n+1,a+n+2])
pos = b"".join(struct.pack("<3f",*v) for v in vertices)
idx = struct.pack("<"+"H"*len(indices),*indices)
payload = pos+idx
payload += b"\x00"*((-len(payload))%4)
doc = {"asset":{"version":"2.0","generator":"CP033 original test fixture"},
       "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":"TestPlane","mesh":0}],
       "meshes":[{"primitives":[{"attributes":{"POSITION":0},"indices":1,"material":0}]}],
       "materials":[{"name":"TestStone","pbrMetallicRoughness":{"baseColorFactor":[0.5,0.5,0.5,1],"metallicFactor":0,"roughnessFactor":1}}],
       "buffers":[{"byteLength":len(payload)}],"bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":len(pos),"target":34962},{"buffer":0,"byteOffset":len(pos),"byteLength":len(idx),"target":34963}],
       "accessors":[{"bufferView":0,"componentType":5126,"count":len(vertices),"type":"VEC3","min":[0,0,0],"max":[n,0,n]},{"bufferView":1,"componentType":5123,"count":len(indices),"type":"SCALAR","min":[0],"max":[len(vertices)-1]}]}
raw=json.dumps(doc,separators=(",",":")).encode()
raw+=b" "*((-len(raw))%4)
blob=struct.pack("<III",0x46546c67,2,12+8+len(raw)+8+len(payload))+struct.pack("<II",len(raw),0x4e4f534a)+raw+struct.pack("<II",len(payload),0x004e4942)+payload
with out.open("xb") as f:f.write(blob)
print("CP033_FIXTURE",len(indices)//3,"triangles",len(blob),"bytes")
