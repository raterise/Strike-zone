"""Cap the texture size inside a .glb (in place or to a new file), re-encoding only the images that are larger.

  python3 -I cap_glb_textures.py <in.glb> <out.glb> [max_px=2048] [jpeg_quality=88]

The weapon art is meant to sit with the maps: the 4096 px source sets (M4 body, MP5, P90 normal map) read as sharper
than the world around them, so the viewmodel guns are capped at 2048 px. Mipmaps make this a slight softening up close
and no change at a distance. Run after build_vk12.py / build_mp5.py / build_p90.py.
"""
import io, json, struct, sys
from PIL import Image

SRC, DST = sys.argv[1], sys.argv[2]
CAP = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
Q = int(sys.argv[4]) if len(sys.argv) > 4 else 88

b = open(SRC, 'rb').read()
jlen = struct.unpack('<I', b[12:16])[0]
gltf = json.loads(b[20:20 + jlen])
bin_start = 20 + jlen + 8
blob = b[bin_start:bin_start + struct.unpack('<I', b[20 + jlen:24 + jlen])[0]]
views = gltf['bufferViews']
data = [blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]

changed = 0
for im in gltf.get('images', []):
    i = im['bufferView']
    img = Image.open(io.BytesIO(data[i]))
    if max(img.size) <= CAP: continue
    k = CAP / max(img.size)
    small = img.resize((round(img.size[0] * k), round(img.size[1] * k)), Image.LANCZOS)
    out = io.BytesIO()
    if im['mimeType'] == 'image/jpeg':
        small.convert('RGB').save(out, 'JPEG', quality=Q)
    else:
        small.save(out, 'PNG')
    print(f"{im.get('name', i)}: {img.size[0]} -> {small.size[0]}")
    data[i] = out.getvalue(); changed += 1

# repack the binary chunk, 4-byte aligned
packed = bytearray()
for v, d in zip(views, data):
    while len(packed) % 4: packed.append(0)
    v['byteOffset'] = len(packed); v['byteLength'] = len(d)
    packed += d
while len(packed) % 4: packed.append(0)
gltf['buffers'][0]['byteLength'] = len(packed)
js = json.dumps(gltf, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
total = 12 + 8 + len(js) + 8 + len(packed)
with open(DST, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total))
    f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(packed), b'BIN\x00')); f.write(packed)
print(f'{changed} images capped at {CAP}px; {len(b) / 1e6:.1f} MB -> {total / 1e6:.1f} MB')
