"""Very light detail levels for a skinned character, for when it's only a few dozen pixels tall on screen.

python3 -I tools/chars/cluster_lod.py chars/vet_c5.szc chars/vet_k1.szc 900

The ordinary simplifier (build_char.py, meshoptimizer) keeps every separate piece's outline, so a model made of many small
pieces (the exo suit) can't go much below a few thousand triangles. This one snaps the vertices to a grid instead and merges
the ones that share a cell (vertex clustering), whatever they're connected to, so it reaches a few hundred. Only vertices that
bend with the same bone are merged (so an arm never gets glued to the chest), and each cell keeps one of its real vertices
(the one nearest the cell's centre) with its texture position and skin weights. The grid size is searched to land near the
target triangle count. Reads and writes the game's .szc format (build_char.py); clips are dropped (mesh-only level)."""
import sys, json, struct, numpy as np

src, dst, target = sys.argv[1], sys.argv[2], int(sys.argv[3])
SHEET = sys.argv[4] if len(sys.argv) > 4 else None   # the colour sheet (chars/vet_a.jpg): mends smeared triangles, see below
d = open(src, 'rb').read(); n = struct.unpack('<I', d[4:8])[0]; H = json.loads(d[8:8 + n]); B = d[8 + n:]


def get(k):
    o, t, sh = H[k]; return np.frombuffer(B, dtype=np.dtype(t), count=int(np.prod(sh)), offset=o).reshape(sh)


pos, nrm, uv, ji, jw, idx = (get(k).copy() for k in ('pos', 'nrm', 'uv', 'ji', 'jw', 'idx'))
V = len(pos); T = idx.reshape(-1, 3).astype(np.int64)
J4, W4 = ji.reshape(V, -1), jw.reshape(V, -1)
top = J4[np.arange(V), W4.argmax(1)].astype(np.int64)          # each vertex's strongest bone


def cluster(cell):
    q = np.floor(pos / cell).astype(np.int64)
    key = (q[:, 0] * 73856093) ^ (q[:, 1] * 19349663) ^ (q[:, 2] * 83492791) ^ (top * 2654435761)
    _, cid = np.unique(key, return_inverse=True); cid = cid.reshape(-1)
    nc = cid.max() + 1
    cen = np.zeros((nc, 3)); np.add.at(cen, cid, pos); cen /= np.bincount(cid, minlength=nc)[:, None]
    dd = np.linalg.norm(pos - cen[cid], axis=1)
    rep = np.full(nc, -1)
    # representative: the vertex nearest its cell's centre
    srt = np.lexsort((dd, cid)); first = np.r_[True, cid[srt][1:] != cid[srt][:-1]]
    rep[cid[srt][first]] = srt[first]
    t = rep[cid[T]]
    ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
    t = t[ok]
    t = np.unique(np.sort(t, 1), axis=0, return_index=True)[1]   # drop duplicate triangles (keep one winding)
    return rep[cid[T]][ok][np.sort(t)]


lo, hi = 1e-3, 60.0                                            # model units (cm)
best = None; CELL = None
for _ in range(28):
    mid = (lo * hi) ** .5; t = cluster(mid)
    if best is None or abs(len(t) - target) < abs(len(best) - target): best, CELL = t, mid
    if len(t) > target: lo = mid
    else: hi = mid
t = best
used = np.unique(t); remap = np.full(V, -1); remap[used] = np.arange(len(used))
P, N_, UV, JI, JW = pos[used], nrm[used], uv[used], J4[used], W4[used]; TT = remap[t]
COL = None
if SHEET:
    # colour per vertex: the average colour of the original vertices merged into it (sampled from a blurred colour sheet).
    # These levels are drawn with that colour instead of texture lookups (material 61 in b_engine.js): a merged triangle often
    # spans separate pieces of the sheet, and a texture stretched across them shows as dark streaks
    import cv2
    sh = cv2.GaussianBlur(cv2.imread(SHEET), (0, 0), 3)[:, :, ::-1].astype(np.float32) / 255; SH, SW = sh.shape[:2]
    tc = sh[np.clip((uv[:, 1] * SH).astype(int), 0, SH - 1), np.clip((uv[:, 0] * SW).astype(int), 0, SW - 1)]
    q = np.floor(pos / CELL).astype(np.int64)
    key = (q[:, 0] * 73856093) ^ (q[:, 1] * 19349663) ^ (q[:, 2] * 83492791) ^ (top * 2654435761)
    _, cid = np.unique(key, return_inverse=True); cid = cid.reshape(-1)
    acc = np.zeros((cid.max() + 1, 3)); np.add.at(acc, cid, tc); acc /= np.bincount(cid)[:, None]
    COL = acc[cid[used]].astype(np.float32)
out = {'col': COL, 'pos': P.astype(np.float32), 'nrm': N_.astype(np.float32), 'uv': UV.astype(np.float32),
       'ji': JI.astype(np.uint8), 'jw': JW.astype(np.uint8), 'idx': TT.reshape(-1).astype(np.uint16)}
used = P
hdr = {k: v for k, v in H.items() if k not in ('pos', 'nrm', 'uv', 'ji', 'jw', 'idx', 'col', 'clips', 'rest_t', 'rest_r', 'ibm')}
hdr['verts'] = len(P); hdr['tris'] = len(TT); hdr['clips'] = []
blob = bytearray()


def put(key, arr):
    hdr[key] = [len(blob), arr.dtype.str, list(arr.shape)]; blob.extend(arr.tobytes()); blob.extend(b'\0' * (-len(blob) % 4))


for k in ('pos', 'nrm', 'uv', 'ji', 'jw', 'idx', 'col'):
    if out[k] is not None: put(k, out[k])
for k in ('rest_t', 'rest_r', 'ibm'): put(k, get(k).copy())
js = json.dumps(hdr).encode(); js += b' ' * (-len(js) % 4)
open(dst, 'wb').write(b'SZC1' + struct.pack('<I', len(js)) + js + bytes(blob))
print(f'{dst}: {len(P)} verts, {len(TT)} tris (from {V} verts, {len(T)} tris)')
