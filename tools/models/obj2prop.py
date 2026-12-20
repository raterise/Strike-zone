#!/usr/bin/env python3
"""Pack an OBJ prop for the Ultra textured-prop path (src/c22_ultra.js, material 40).
  python3 tools/models/obj2prop.py NAME model.obj base.png normal.png rough.png metal.png ao.png [--drop-wheels]
Writes tex/prop_NAME.bin (Float32: count, then per vertex px py pz nx ny nz u v; triangles, unindexed) and
tex/prop_NAME.jpg: a 2048 atlas, colour top-left, normal (OpenGL) top-right, bottom-left R roughness G metallic B AO.
--drop-wheels leaves out parts that are wheels (44-triangle rings touching the ground): the game draws its own, smoother ones.
Prints the wheel centres, radii and widths it dropped (model units, y up)."""
import sys, struct, json, collections
from PIL import Image
name, obj = sys.argv[1], sys.argv[2]; texs = sys.argv[3:8]; drop = '--drop-wheels' in sys.argv
V, T, N, F = [], [], [], []
for ln in open(obj):
    p = ln.split()
    if not p: continue
    if p[0] == 'v': V.append(tuple(map(float, p[1:4])))
    elif p[0] == 'vt': T.append(tuple(map(float, p[1:3])))
    elif p[0] == 'vn': N.append(tuple(map(float, p[1:4])))
    elif p[0] == 'f':
        idx = [tuple(int(x) - 1 if x else -1 for x in (q.split('/') + ['', ''])[:3]) for q in p[1:]]
        for i in range(1, len(idx) - 1): F.append((idx[0], idx[i], idx[i + 1]))
par = list(range(len(V)))
def fnd(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for t in F:
    a = fnd(t[0][0])
    for c in t[1:]: par[fnd(c[0])] = a
comp = collections.defaultdict(list)
for i, t in enumerate(F): comp[fnd(t[0][0])].append(i)
skip, wheels = set(), []
if drop:
    for k, tris in comp.items():
        vs = {c[0] for i in tris for c in F[i]}
        b0 = [min(V[v][j] for v in vs) for j in range(3)]; b1 = [max(V[v][j] for v in vs) for j in range(3)]
        dy, dz, dx = b1[1] - b0[1], b1[2] - b0[2], b1[0] - b0[0]
        if len(tris) == 44 and b0[1] < .01 and abs(dy - dz) < .03 and dx < dy * .6:
            skip.update(tris); wheels.append({'c': [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, (b0[2] + b1[2]) / 2], 'r': dy / 2, 'w': dx})
out = []
for i, t in enumerate(F):
    if i in skip: continue
    for (vi, ti, ni) in t:
        p = V[vi]; n = N[ni] if ni >= 0 else (0, 1, 0); uv = T[ti] if ti >= 0 else (0, 0)
        out += [p[0], p[1], p[2], n[0], n[1], n[2], uv[0], 1 - uv[1]]
open(f'tex/prop_{name}.bin', 'wb').write(struct.pack('<I', len(out) // 8) + struct.pack(f'<{len(out)}f', *out))
S = 1024; at = Image.new('RGB', (2 * S, 2 * S), (128, 128, 255))
at.paste(Image.open(texs[0]).convert('RGB').resize((S, S), Image.LANCZOS), (0, 0))
at.paste(Image.open(texs[1]).convert('RGB').resize((S, S), Image.LANCZOS), (S, 0))
r = Image.open(texs[2]).convert('L').resize((S, S)); m = Image.open(texs[3]).convert('L').resize((S, S)); ao = Image.open(texs[4]).convert('L').resize((S, S), Image.BICUBIC)
at.paste(Image.merge('RGB', (r, m, ao)), (0, S))
at.save(f'tex/prop_{name}.jpg', quality=90)
print(json.dumps({'tris': len(out) // 24, 'wheels': wheels}))
