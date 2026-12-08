"""Create the WebGL guard derivative without editing the supplied GLB."""
import io
import json
import struct
from pathlib import Path

from PIL import Image

def optimize_sentinel(original, target):
    source = original.read_bytes()
    json_size = struct.unpack_from("<I", source, 12)[0]
    gltf = json.loads(source[20:20 + json_size])
    binary = source[28 + json_size:]
    images = {image["bufferView"]: image for image in gltf["images"]}
    out = bytearray()

    for index, view in enumerate(gltf["bufferViews"]):
        offset = view.get("byteOffset", 0)
        chunk = binary[offset:offset + view["byteLength"]]
        if index in images:
            image = Image.open(io.BytesIO(chunk)).convert("RGB")
            image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
            stream = io.BytesIO()
            mime = images[index]["mimeType"]
            if mime == "image/png":
                image.save(stream, "PNG", optimize=True)
            else:
                image.save(stream, "JPEG", quality=88, subsampling=0, optimize=True)
            chunk = stream.getvalue()
        out.extend(b"\0" * (-len(out) % 4))
        view["byteOffset"] = len(out)
        view["byteLength"] = len(chunk)
        out.extend(chunk)
    out.extend(b"\0" * (-len(out) % 4))
    gltf["buffers"][0]["byteLength"] = len(out)
    payload = json.dumps(gltf, separators=(",", ":")).encode()
    payload += b" " * (-len(payload) % 4)
    target.write_bytes(
        struct.pack("<4sII", b"glTF", 2, 28 + len(payload) + len(out)) +
        struct.pack("<I4s", len(payload), b"JSON") + payload +
        struct.pack("<I4s", len(out), b"BIN\0") + out
    )
    return target

if __name__ == '__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('original',type=Path)
    parser.add_argument('output',type=Path)
    a=parser.parse_args()
    print(optimize_sentinel(a.original,a.output))
