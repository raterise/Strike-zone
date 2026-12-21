"""Turn a rigged character .glb (Mixamo skeleton) into a compact Strike Zone character asset.

  python3 tools/chars/build_char.py SOURCE.glb OUT_NAME [--clips clips.glb ...]

Writes chars/OUT_NAME.szc (mesh, skeleton, animation clips) and chars/OUT_NAME_a.jpg (one colour atlas).
Simplifying parts needs node + meshoptimizer in tools/chars:  (cd tools/chars && npm i --no-save meshoptimizer@0.22)

The game bends the mesh on the CPU each frame (see src/d39_chars.js), so the asset keeps:
  - mesh-space positions and normals, atlas UVs, 4 bone influences per vertex, 16-bit triangle indices
  - per joint: parent, rest translation/rotation, inverse bind matrix
  - a root matrix that scales the model to game units (1.82 m tall), stands it on y=0 and faces it down -Z
  - clips sampled at 30 fps (rotations for every joint, translation for the hips only, root motion removed)
"""
import json, struct, sys, os, re, subprocess, tempfile
import numpy as np
from PIL import Image
import io

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
HEAD_Y = 1.75  # head joint height: 12% over the box operators' scale (head 1.42-1.75); the game scales hitboxes to match (SKC.HB)
FPS = 30

# triangles kept per part (by material name); parts not listed keep everything
SIMPLIFY = {'Headphones': .22, 'gloves': .4, 'plate': .6, 'ShoulderPads': .7, 'boots': .7, 'jumpsuit': .85}
# atlas tiles (x, y, size) on a 2048 x 2048 sheet, by material name
TILES = {'jumpsuit': (0, 0, 1024), 'plate': (1024, 0, 1024), 'Head': (0, 1024, 512), 'Headphones': (512, 1024, 512),
         'gloves': (1024, 1024, 512), 'boots': (1536, 1024, 512), 'ShoulderPads': (0, 1536, 512), 'material': (512, 1536, 512)}
SOLID_TILE = (1024, 1536, 512)  # parts with only a colour, no texture
ATLAS = 2048
# sheet size and slot size for --target builds (one slot per material): --atlas 4096x2048 --slot 2048 gives each part 2048 px
AW, AH, SLOT = 2048, 2048, 1024


class GLB:
    def __init__(s, path):
        d = open(path, 'rb').read()
        L = struct.unpack('<I', d[12:16])[0]
        s.j = json.loads(d[20:20 + L])
        s.B = d[20 + L + 8:]

    def acc(s, i):
        a = s.j['accessors'][i]; bv = s.j['bufferViews'][a['bufferView']]
        dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', dt.itemsize * n)
        raw = np.frombuffer(s.B, dtype=np.uint8, count=st * (a['count'] - 1) + dt.itemsize * n, offset=off)
        out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], dt.itemsize * n), strides=(st, 1)).copy().view(dt).reshape(a['count'], n)
        if a.get('normalized'): out = out.astype(np.float32) / np.iinfo(dt).max
        return out

    def image(s, i):
        bv = s.j['bufferViews'][s.j['images'][i]['bufferView']]
        o = bv.get('byteOffset', 0)
        return Image.open(io.BytesIO(s.B[o:o + bv['byteLength']])).convert('RGB')


def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1 - 2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1 - 2*(x*x+y*y)]])


def local(n):
    if 'matrix' in n: return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    M = np.eye(4); M[:3, :3] = qmat(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1]))
    M[:3, 3] = n.get('translation', [0, 0, 0]); return M


def clean(name):
    return re.sub(r'_\d+$', '', re.sub(r'^mixamorig[:_]?', '', name or ''))


def worlds(j, rot=None):
    par = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
    W = {}
    def w(i):
        n = j['nodes'][i]
        if rot and i in rot: n = dict(n, rotation=rot[i]); n.pop('matrix', None)
        if i not in W: W[i] = (w(par[i]) if i in par else np.eye(4)) @ local(n)
        return W[i]
    for i in range(len(j['nodes'])): w(i)
    return W, par


def clips_from(g, joint_names, rest_t):
    """Sample every animation in a glb at FPS. Returns list of (name, frames, rot[f][joint][4], hips_t[f][3])."""
    j = g.j; out = []
    idx = {clean(n.get('name')): i for i, n in enumerate(j['nodes'])}
    for a in j.get('animations', []):
        T = max(float(g.acc(s['input']).max()) for s in a['samplers'])
        nf = max(2, int(round(T * FPS)) + 1); ts = np.linspace(0, T, nf)
        rot = np.zeros((nf, len(joint_names), 4), np.float32); rot[..., 3] = 1
        for ji, nm in enumerate(joint_names):
            node = j['nodes'][idx[nm]] if nm in idx else {}
            rot[:, ji] = node.get('rotation', [0, 0, 0, 1])
        hips = np.tile(rest_t[joint_names.index('Hips')], (nf, 1)).astype(np.float32)
        for c in a['channels']:
            nm = clean(j['nodes'][c['target']['node']].get('name'))
            if nm not in joint_names: continue
            ji = joint_names.index(nm); s = a['samplers'][c['sampler']]; ti = g.acc(s['input'])[:, 0]; v = g.acc(s['output'])
            if c['target']['path'] == 'rotation':
                q = np.stack([np.interp(ts, ti, v[:, k]) for k in range(4)], 1)
                rot[:, ji] = q / np.linalg.norm(q, axis=1, keepdims=True)
            elif c['target']['path'] == 'translation' and nm == 'Hips':
                hips = np.stack([np.interp(ts, ti, v[:, k]) for k in range(3)], 1).astype(np.float32)
        hips = in_place(hips)
        out.append(('Walk' if 'mixamo' in (a.get('name') or '') else a.get('name') or 'clip', nf, rot, hips))
    return out


def in_place(hips, drift_out=None):
    """Remove forward/sideways travel (the game moves the player); keep height so falls and crouches still drop.
    drift_out (a list) receives the travel removed per loop, so the game can rebuild the original travel for distance matching."""
    hips = hips.copy(); d = hips[-1] - hips[0]; hips[:, 0] -= np.linspace(0, 1, len(hips)) * d[0]; hips[:, 2] -= np.linspace(0, 1, len(hips)) * d[2]
    if drift_out is not None: drift_out[:] = [float(d[0]), 0.0, float(d[2])]
    return hips


def clips_from_json(path, joint_names, rest_t, rest_r):
    """Clips written by fbx_clips.mjs (Mixamo FBX). Hips travel is scaled from the clip's skeleton to this one."""
    out = []; hi = joint_names.index('Hips')
    for c in json.load(open(path))['clips']:
        T = c['duration']; nf = max(2, int(round(T * FPS)) + 1); ts = np.linspace(0, T, nf)
        tr = {clean(k): v for k, v in c['tracks'].items()}
        rot = np.tile(rest_r, (nf, 1, 1)).astype(np.float32)
        for ji, nm in enumerate(joint_names):
            r = tr.get(nm, {}).get('r')
            if not r: continue
            ti = np.array(r['times']); v = np.array(r['values']).reshape(-1, 4)
            for k in range(1, len(v)):  # keep neighbouring keys on the same side so interpolation takes the short way
                if np.dot(v[k], v[k - 1]) < 0: v[k] = -v[k]
            q = np.stack([np.interp(ts, ti, v[:, k]) for k in range(4)], 1); rot[:, ji] = q / np.linalg.norm(q, axis=1, keepdims=True)
        hips = np.tile(rest_t[hi], (nf, 1)).astype(np.float32); t = tr.get('Hips', {}).get('t')
        if t:
            ti = np.array(t['times']); v = np.array(t['values']).reshape(-1, 3) * (rest_t[hi][1] / c['hipsRestY'] if c.get('hipsRestY') else 1)
            hips = np.stack([np.interp(ts, ti, v[:, k]) for k in range(3)], 1).astype(np.float32)
        dr = [0, 0, 0]; hp = in_place(hips, dr); out.append((c['name'], nf, rot, hp, dr))
    return out


# --error E: how far (fraction of the part's size) the simplified surface may stray (default .02); --sloppy: ignore seams (shadow meshes)
ERROR = float(sys.argv[sys.argv.index('--error') + 1]) if '--error' in sys.argv else .02
SLOPPY = '--sloppy' in sys.argv
FREE = '--free-borders' in sys.argv   # far meshes: piece outlines may move too
# --drop-small M: leave out separate pieces whose size (box diagonal, model units) is under M: straps, buckles and rings that
# vanish at a distance anyway, and that the simplifier can't shrink (it keeps each piece's outline)
DROP = float(sys.argv[sys.argv.index('--drop-small') + 1]) if '--drop-small' in sys.argv else 0


def drop_small(pos, idx, lim):
    if not lim or not len(idx): return idx
    t = idx.reshape(-1, 3); _, inv = np.unique(np.round(pos * 1e4).astype(np.int64), axis=0, return_inverse=True); inv = inv.reshape(-1)
    par = np.arange(inv.max() + 1)
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for a, b, c in inv[t]:
        ra, rb, rc = find(a), find(b), find(c); par[rb] = ra; par[find(rc)] = ra
    root = np.array([find(v) for v in inv[t[:, 0]]])
    keep = np.ones(len(t), bool)
    for r in np.unique(root):
        m = root == r; p = pos[t[m].reshape(-1)]
        if np.linalg.norm(p.max(0) - p.min(0)) < lim: keep[m] = False
    return t[keep].reshape(-1)


def simplify(pos, idx, ratio):
    with tempfile.TemporaryDirectory() as td:
        pos.astype(np.float32).tofile(td + '/p.f32'); idx.astype(np.uint32).tofile(td + '/i.u32')
        json.dump({'pos': td + '/p.f32', 'idx': td + '/i.u32', 'ratio': ratio, 'error': ERROR, 'sloppy': SLOPPY, 'free': FREE}, open(td + '/a.json', 'w'))
        subprocess.run(['node', HERE + '/simplify.mjs', td + '/a.json', td + '/o.u32'], check=True, cwd=HERE)
        return np.fromfile(td + '/o.u32', np.uint32)


def tile_paste(atlas, img, tile):
    x, y, s = tile; g = 8 if s <= 512 else 16
    inner = img.resize((s - 2*g, s - 2*g), Image.LANCZOS)
    big = Image.fromarray(np.pad(np.asarray(inner), ((g, g), (g, g), (0, 0)), mode='edge'))
    atlas.paste(big, (x, y))
    return lambda uv: np.stack([(x + g + uv[:, 0] * (s - 2*g)) / AW, (y + g + uv[:, 1] * (s - 2*g)) / AH], 1)


def main():
    global AW, AH, SLOT
    src, name = sys.argv[1], sys.argv[2]
    if '--atlas' in sys.argv: AW, AH = map(int, sys.argv[sys.argv.index('--atlas') + 1].split('x'))
    if '--slot' in sys.argv: SLOT = int(sys.argv[sys.argv.index('--slot') + 1])
    # --normals mat=file.png,mat2=file2.png: tangent-space normal maps, packed into a second sheet (OUT_NAME_nm.jpg) with the same layout
    # --diffuse mat=file.png: use this colour map for a material instead of the model's own (e.g. with details painted out)
    diffuse = dict(kv.split('=', 1) for kv in sys.argv[sys.argv.index('--diffuse') + 1].split(',')) if '--diffuse' in sys.argv else {}
    # --mesh-only: just the mesh (a detail level for an existing character): no clips, sheets left alone
    mesh_only = '--mesh-only' in sys.argv
    normals = dict(kv.split('=', 1) for kv in sys.argv[sys.argv.index('--normals') + 1].split(',')) if '--normals' in sys.argv else {}
    extra = [a for a in sys.argv[sys.argv.index('--clips') + 1:] if not a.startswith('--')][:999] if '--clips' in sys.argv else []
    target = int(sys.argv[sys.argv.index('--target') + 1]) if '--target' in sys.argv else None  # total triangles to aim for
    skip = set(sys.argv[sys.argv.index('--skip') + 1].split(',')) if '--skip' in sys.argv else set()  # material names to leave out
    g = GLB(src); j = g.j; W, par = worlds(j)
    skin = j['skins'][0]; sj = skin['joints']; ibm_all = g.acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    names_all = [clean(j['nodes'][i].get('name')) for i in sj]
    FINGER = re.compile(r'^(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)')
    # fingers are baked into the hands in their rifle-grip pose (fewer bones, so the graphics card can do the bending)
    keep = [k for k, n in enumerate(names_all) if n != '_rootJoint' and not n.lower().endswith('_end') and not FINGER.match(n)]
    grip = None
    for path in extra:
        if path.endswith('.json'):
            cl = [c for c in json.load(open(path))['clips'] if c['name'] == 'Rifle_Idle']
            if cl:
                tr = {clean(k): v for k, v in cl[0]['tracks'].items()}
                grip = {sj[k]: tr[n]['r']['values'][:4] for k, n in enumerate(names_all) if n in tr and 'r' in tr[n]}
    Wg = worlds(j, grip)[0] if grip else None
    hand_of = {k: names_all.index(FINGER.match(n).group(1) + 'Hand') for k, n in enumerate(names_all) if FINGER.match(n)}
    remap = {}
    hips_k = keep[[names_all[k] for k in keep].index('Hips')]
    for k in range(len(sj)):  # dropped joints hand their weight to the nearest kept ancestor (Hips if none)
        i = sj[k]
        while i in sj and sj.index(i) not in keep and i in par: i = par[i]
        remap[k] = keep.index(sj.index(i)) if i in sj and sj.index(i) in keep else keep.index(hips_k)
    jn = [names_all[k] for k in keep]; jnode = [sj[k] for k in keep]
    jpar = [jnode.index(par[n]) if par.get(n) in jnode else -1 for n in jnode]
    root_parent = par[jnode[0]]  # node above the Hips; its world matrix carries Sketchfab/FBX scale and axis changes
    ibm = ibm_all[keep]

    # gather parts
    if '--target' in sys.argv: TILES.clear()
    # --pieces FILE --keep s|e: build only the soldier ('s') or only the exo suit ('e'). FILE maps each material to one letter
    # per vertex (tools/chars/vet_pieces.json, made by sorting the model's separate pieces); a triangle goes with its first vertex.
    # The atlas is laid out per material, so the soldier and the suit share one colour sheet.
    PIECES = json.load(open(sys.argv[sys.argv.index('--pieces') + 1])) if '--pieces' in sys.argv else None
    KEEP = sys.argv[sys.argv.index('--keep') + 1] if '--keep' in sys.argv else None
    def keep_tris(mn, idx):
        if PIECES is None or KEEP is None or mn not in PIECES: return idx
        lab = PIECES[mn]; t = idx.reshape(-1, 3); m = np.array([lab[int(v)] == KEEP for v in t[:, 0]], bool); return t[m].reshape(-1)
    total_tris = sum(len(keep_tris(j['materials'][p['material']]['name'], g.acc(p['indices'])[:, 0].astype(np.uint32))) // 3 for n in j['nodes'] if 'mesh' in n for p in j['meshes'][n['mesh']]['primitives'])
    atlas = Image.new('RGB', (AW, AH), (128, 128, 128)); mapper = {}
    natlas = Image.new('RGB', (AW, AH), (128, 128, 255)) if normals else None
    P, N, UV, JI, JW, IDX = [], [], [], [], [], []; base = 0; report = []
    for ni, node in enumerate(j['nodes']):
        if 'mesh' not in node: continue
        for p in j['meshes'][node['mesh']]['primitives']:
            mat = j['materials'][p['material']]; mn = mat['name']; pbr = mat.get('pbrMetallicRoughness', {})
            if mn in skip: continue
            if mn not in mapper:
                if 'baseColorTexture' in pbr:
                    img = Image.open(diffuse[mn]).convert('RGB') if mn in diffuse else g.image(j['textures'][pbr['baseColorTexture']['index']]['source'])
                    f = pbr.get('baseColorFactor', [1, 1, 1, 1])
                    if f[:3] != [1, 1, 1]: img = Image.fromarray((np.asarray(img) * np.array(f[:3])).clip(0, 255).astype(np.uint8))
                    if mn not in TILES:  # unknown material names: 1024 slots in order
                        used_t = {v[:2] for v in TILES.values()}; slots = [(x, y) for y in range(0, AH, SLOT) for x in range(0, AW, SLOT)]
                        slot = next(x for x in slots if x not in used_t); TILES[mn] = slot + (SLOT,)
                    mapper[mn] = tile_paste(atlas, img, TILES[mn])
                    if natlas is not None and mn in normals: tile_paste(natlas, Image.open(normals[mn]).convert('RGB'), TILES[mn])
                else:
                    c = tuple(int(255 * min(1, v ** (1 / 2.2))) for v in pbr.get('baseColorFactor', [.5, .5, .5, 1])[:3])
                    mapper[mn] = tile_paste(atlas, Image.new('RGB', (64, 64), c), SOLID_TILE)
            a = p['attributes']; pos = g.acc(a['POSITION']); idx = keep_tris(mn, g.acc(p['indices'])[:, 0].astype(np.uint32))
            if not len(idx): continue
            n0 = len(idx) // 3
            if DROP: idx = drop_small(pos, idx, DROP)
            if os.environ.get('SZDBG'): print('  part size', mn, pos.min(0).round(2), pos.max(0).round(2))
            if target: idx = simplify(pos, idx, min(1, target / total_tris)) if target < total_tris else idx
            elif mn in SIMPLIFY: idx = simplify(pos, idx, SIMPLIFY[mn])
            used = np.unique(idx); rm = -np.ones(len(pos), np.int64); rm[used] = np.arange(len(used))
            jo = g.acc(a['JOINTS_0']).astype(np.int64); wo = g.acc(a['WEIGHTS_0']).astype(np.float64)
            if Wg is not None:  # move finger-weighted vertices into the grip pose, relative to their hand
                pos = pos.astype(np.float64).copy(); nrm = g.acc(a['NORMAL']).astype(np.float64).copy()
                for v in used:
                    dp = np.zeros(3); dn = np.zeros(3)
                    for k in range(4):
                        jk = jo[v, k]
                        if wo[v, k] <= 0 or jk not in hand_of: continue
                        h = hand_of[jk]; X = np.linalg.inv(Wg[sj[h]] @ ibm_all[h]) @ (Wg[sj[jk]] @ ibm_all[jk])
                        dp += wo[v, k] * ((X[:3, :3] @ pos[v] + X[:3, 3]) - pos[v]); dn += wo[v, k] * (X[:3, :3] @ nrm[v] - nrm[v])
                    pos[v] += dp; nrm[v] += dn
            else: nrm = g.acc(a['NORMAL'])
            jo = np.vectorize(remap.get)(jo)
            # merge duplicate joints after remapping, keep 4 strongest
            J4 = np.zeros((len(pos), 4), np.int64); W4 = np.zeros((len(pos), 4))
            for v in used:
                acc = {}
                for k in range(4):
                    if wo[v, k] > 0: acc[jo[v, k]] = acc.get(jo[v, k], 0) + wo[v, k]
                top = sorted(acc.items(), key=lambda t: -t[1])[:4]; s = sum(t[1] for t in top) or 1
                for k, (jj, ww) in enumerate(top): J4[v, k] = jj; W4[v, k] = ww / s
            P.append(pos[used]); N.append(nrm[used]); UV.append(mapper[mn](g.acc(a['TEXCOORD_0'])[used]))
            JI.append(J4[used]); JW.append(W4[used]); IDX.append(rm[idx] + base); base += len(used)
            report.append(f'{mn:14s} {n0:6d} -> {len(idx)//3:6d} tris')
    P = np.concatenate(P); N = np.concatenate(N); UV = np.concatenate(UV); JI = np.concatenate(JI); JW = np.concatenate(JW); IDX = np.concatenate(IDX)
    assert base < 65536, 'too many vertices for 16-bit indices'

    # rest pose in world space, to fit the model to game units
    Wj = np.array([W[n] for n in jnode]); S = Wj @ ibm
    ph = np.c_[P, np.ones(len(P))]
    vw = np.einsum('vk,vkij,vj->vi', JW, S[JI], ph)[:, :3]
    # size from the skeleton (a badly placed part can't throw it off): head joint at HEAD_Y, toe tips on the ground
    byname = {clean(n.get('name')).lower(): i for i, n in enumerate(j['nodes'])}
    toe = min(W[byname[k]][1, 3] for k in ('lefttoe_end', 'righttoe_end'))
    head = Wj[jn.index('Head')][1, 3]; sc = HEAD_Y / (head - toe); lo = np.array([0, toe, 0])
    hip = Wj[jn.index('Hips')][:3, 3]; rs = Wj[jn.index('RightArm')][:3, 3] - Wj[jn.index('LeftArm')][:3, 3]
    ang = np.arctan2(-rs[2], rs[0])  # turn so the right shoulder sits on +X (model faces -Z)
    Ry = np.eye(4); c, s_ = np.cos(ang), np.sin(ang); Ry[0, 0], Ry[0, 2], Ry[2, 0], Ry[2, 2] = c, s_, -s_, c
    G = np.diag([sc, sc, sc, 1.]) @ Ry @ np.array([[1, 0, 0, -hip[0]], [0, 1, 0, -lo[1]], [0, 0, 1, -hip[2]], [0, 0, 0, 1.]])
    R = G @ W[root_parent]
    chk = (G @ np.c_[vw, np.ones(len(vw))].T).T
    e = chk.max(0)[:3] - chk.min(0)[:3]; print('fitted: height %.2f  width %.2f  depth %.2f' % (e[1], e[0], e[2]))

    rest_t = np.array([j['nodes'][n].get('translation', [0, 0, 0]) for n in jnode], np.float32)
    rest_r = np.array([j['nodes'][n].get('rotation', [0, 0, 0, 1]) for n in jnode], np.float32)
    clips = [] if mesh_only else clips_from(g, jn, rest_t)
    for path in ([] if mesh_only else extra):
        if path.endswith('.json'): clips += clips_from_json(path, jn, rest_t, rest_r); continue
        nm = os.path.splitext(os.path.basename(path))[0]
        for c_ in clips_from(GLB(path), jn, rest_t): clips.append((nm,) + c_[1:])

    # pack: json header + binary blocks (each 4-byte aligned)
    blob = bytearray(); hdr = {'joints': jn, 'parent': jpar, 'root': R.T.flatten().tolist(), 'verts': base, 'tris': len(IDX) // 3, 'clips': [], 'credit': j['asset'].get('extras', {})}
    def put(key, arr, into=hdr):
        into[key] = [len(blob), arr.dtype.str, list(arr.shape)]; blob.extend(arr.tobytes()); blob.extend(b'\0' * (-len(blob) % 4))
    put('pos', P.astype(np.float32)); put('nrm', N.astype(np.float32)); put('uv', UV.astype(np.float32))
    put('ji', JI.astype(np.uint8)); put('jw', (JW * 255 + .5).astype(np.uint8)); put('idx', IDX.astype(np.uint16))
    put('rest_t', rest_t); put('rest_r', rest_r); put('ibm', ibm.transpose(0, 2, 1).astype(np.float32))
    for cl in clips:
        nm, nf, rot, hips = cl[:4]; c = {'name': nm, 'frames': nf, 'fps': FPS, 'drift': cl[4] if len(cl) > 4 else [0, 0, 0]}; put('rot', (rot * 32767).round().astype(np.int16), c); put('hips', hips.astype(np.float32), c); hdr['clips'].append(c)
    js = json.dumps(hdr).encode(); js += b' ' * (-len(js) % 4)
    os.makedirs(os.path.join(ROOT, 'chars'), exist_ok=True)
    out = os.path.join(ROOT, 'chars', name + '.szc')
    open(out, 'wb').write(b'SZC1' + struct.pack('<I', len(js)) + js + bytes(blob))
    if not mesh_only: atlas.save(os.path.join(ROOT, 'chars', name + '_a.jpg'), quality=88)
    # bump sheet at half size (fine detail holds up well; a quarter of the download)
    if natlas is not None and not mesh_only: natlas.resize((AW // 2, AH // 2), Image.LANCZOS).save(os.path.join(ROOT, 'chars', name + '_nm.jpg'), quality=90)
    print('\n'.join(report))
    print(f'{base} verts, {len(IDX)//3} tris, {len(jn)} joints, clips {[c["name"] for c in hdr["clips"]]}')
    print(f'{out}: {os.path.getsize(out)//1024} KB' + ('' if mesh_only else f', atlas {os.path.getsize(os.path.join(ROOT, "chars", name + "_a.jpg"))//1024} KB'))


if __name__ == '__main__':
    main()
