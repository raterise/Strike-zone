"""Bake a weapon model (glb, barrel along -Z, origin at the grip) into a light textured mesh for third-person use.

python3 -I tools/chars/build_gun.py SRC.glb OUT_NAME [--target TRIS] [--skip REGEX] [--size PX]

Writes chars/OUT_NAME.szw (mesh + named points such as Grip_L, Grip_R, Muzzle) and chars/OUT_NAME.jpg (colour sheet).
--skip leaves out nodes (and everything under them) whose name matches, e.g. optional parts like a bipod or iron sights.
"""
import sys, os, re, json, struct, math
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from build_char import GLB, worlds, simplify, clean  # noqa: E402

POINTS = ('Grip_L', 'Grip_R', 'Muzzle', 'Sight', 'SightFront', 'ReloadGrip', 'Magazine')


def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def main():
    src, name = sys.argv[1], sys.argv[2]
    target = int(arg('--target', 5000)); size = int(arg('--size', 1024)); skip = re.compile(arg('--skip', r'^$'))
    g = GLB(src); j = g.j; W, par = worlds(j)

    def skipped(i):
        while True:
            if skip.search(clean(j['nodes'][i].get('name')) or ''): return True
            if i not in par: return False
            i = par[i]

    prims = []
    for ni, node in enumerate(j['nodes']):
        if 'mesh' not in node or skipped(ni): continue
        M = W[ni]; R = np.linalg.inv(M[:3, :3]).T
        for p in j['meshes'][node['mesh']]['primitives']:
            a = p['attributes']; pos = g.acc(a['POSITION']).astype(np.float64)
            nrm = g.acc(a['NORMAL']).astype(np.float64) if 'NORMAL' in a else np.zeros_like(pos)
            uv = g.acc(a['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in a else np.zeros((len(pos), 2))
            idx = (g.acc(p['indices'])[:, 0] if 'indices' in p else np.arange(len(pos))).astype(np.uint32)
            pw = (np.c_[pos, np.ones(len(pos))] @ M.T)[:, :3]; nw = nrm @ R.T
            nw /= np.maximum(np.linalg.norm(nw, axis=1, keepdims=True), 1e-9)
            prims.append(dict(mat=p.get('material', 0), pos=pw, nrm=nw, uv=uv, idx=idx))
    total = sum(len(p['idx']) // 3 for p in prims)

    # repeating textures: each material's tile holds its image repeated over the whole range its UVs cover, so nothing has to wrap
    mats = sorted({p['mat'] for p in prims}); rng = {}
    for mi in mats:
        uv = np.vstack([p['uv'] for p in prims if p['mat'] == mi]); lo = np.floor(uv.min(0)); hi = np.maximum(np.ceil(uv.max(0)), lo + 1)
        rng[mi] = (lo, np.minimum(hi, lo + 8))
    # colour sheet: one square tile per material (textured: its image times its colour factor; plain: the colour)
    k = math.ceil(math.sqrt(len(mats))); ts = size // k
    sheet = Image.new('RGB', (size, size), (90, 90, 90)); tile = {}
    for n, mi in enumerate(mats):
        m = j['materials'][mi]; pbr = m.get('pbrMetallicRoughness', {}); f = pbr.get('baseColorFactor', [1, 1, 1, 1])
        if 'baseColorTexture' in pbr:
            img = g.image(j['textures'][pbr['baseColorTexture']['index']]['source']).convert('RGB')
            if f[:3] != [1, 1, 1]: img = Image.fromarray((np.asarray(img) * np.array(f[:3])).clip(0, 255).astype(np.uint8))
        else:
            img = Image.new('RGB', (8, 8), tuple(int(255 * min(1, v ** (1 / 2.2))) for v in f[:3]))
        lo, hi = rng[mi]; rep_ = (hi - lo).astype(int)
        if (rep_ > 1).any(): a_ = np.asarray(img); img = Image.fromarray(np.tile(a_, (rep_[1], rep_[0], 1)))
        x, y = (n % k) * ts, (n // k) * ts; gpad = 4
        sheet.paste(Image.fromarray(np.pad(np.asarray(img.resize((ts - 2 * gpad, ts - 2 * gpad), Image.LANCZOS)), ((gpad, gpad), (gpad, gpad), (0, 0)), mode='edge')), (x, y))
        tile[mi] = (x + gpad, y + gpad, ts - 2 * gpad)

    P, N, UV, IDX = [], [], [], []; base = 0; wrapped = 0
    for p in prims:
        idx = p['idx']
        if total > target: idx = simplify(p['pos'], idx, target / total)
        if not len(idx): continue
        used = np.unique(idx); remap = np.full(len(p['pos']), -1, np.int64); remap[used] = np.arange(len(used))
        lo, hi = rng[p['mat']]; uv = np.clip((p['uv'][used] - lo) / (hi - lo), 0, 1); wrapped += int((hi - lo > 1).any())
        x, y, s = tile[p['mat']]
        P.append(p['pos'][used]); N.append(p['nrm'][used]); UV.append(np.c_[(x + uv[:, 0] * s) / size, (y + uv[:, 1] * s) / size]); IDX.append(remap[idx] + base); base += len(used)
    P, N, UV, IDX = np.vstack(P).astype(np.float32), np.vstack(N).astype(np.float32), np.vstack(UV).astype(np.float32), np.concatenate(IDX)
    if base > 65535: raise SystemExit(f'{base} vertices: too many for 16-bit indices, lower --target')

    pts = {}
    for ni, node in enumerate(j['nodes']):
        nm = clean(node.get('name'))
        if nm in POINTS: pts[nm] = [round(float(v), 5) for v in W[ni][:3, 3]]

    blob = bytearray(); hdr = {'verts': base, 'tris': len(IDX) // 3, 'points': pts, 'bounds': [P.min(0).tolist(), P.max(0).tolist()]}
    def put(key, a):
        a = np.ascontiguousarray(a); hdr[key] = [len(blob), a.dtype.str, list(a.shape)]; blob.extend(a.tobytes()); blob.extend(b'\0' * (-len(blob) % 4))
    put('pos', P); put('nrm', N); put('uv', UV); put('idx', IDX.astype(np.uint16))
    js = json.dumps(hdr).encode(); js += b' ' * (-len(js) % 4)
    out = os.path.join(ROOT, 'chars', name + '.szw')
    open(out, 'wb').write(b'SZW1' + struct.pack('<I', len(js)) + js + bytes(blob))
    sheet.save(os.path.join(ROOT, 'chars', name + '.jpg'), quality=88)
    print(f'{name}: {total} -> {len(IDX)//3} tris, {base} verts, {len(mats)} materials, points {sorted(pts)}, repeating-texture parts {wrapped}')
    print(f'{out}: {os.path.getsize(out)//1024} KB, sheet {os.path.getsize(os.path.join(ROOT, "chars", name + ".jpg"))//1024} KB, bounds {hdr["bounds"]}')


if __name__ == '__main__':
    main()
