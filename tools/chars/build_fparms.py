"""First-person arms cut from a character model and re-rigged onto the first-person skeleton.

  python3 -I tools/chars/build_fparms.py CHARACTER.glb FP_RIG.glb OUT_NAME --diffuse mat=png,... --normals mat=png,...

The first-person overlay (prototype/class-viewmodel) animates an arm rig from the M4 pack (bones LeftArm, LeftForeArm, LeftHand,
LeftHandIndex1..4 and so on). This takes the forearms, gloves and the lower half of the upper arms from a Mixamo character
and moves every vertex into that rig's rest pose: each vertex rides with the bones it is weighted to, keeping its offset from
the bone in the bone's own frame (along the bone, across the palm), scaled to the rig's bone lengths. The result binds straight
onto the rig's skeleton, so every existing first-person animation, grip and reload drives it unchanged.

Writes chars/OUT_NAME.sza and chars/OUT_NAME.jpg (colour) and chars/OUT_NAME_nm.jpg (bump: RG normal, B unused), with the arm
part of each material's texture cropped and packed side by side.

.sza: 'SZA1', uint32 JSON length, JSON {V, I, bones:[names], parts}, then float32 pos[V*3] nrm[V*3] uv[V*2],
uint8 joints[V*4] (index into bones), float32 weights[V*4], uint16 idx[I]. Positions are in the rig mesh's space.
"""
import sys, os, json, struct, argparse
import numpy as np
from PIL import Image
import importlib.util as iu

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = iu.spec_from_file_location('build_char', os.path.join(HERE, 'build_char.py'))
_argv = sys.argv; sys.argv = [sys.argv[0]]; bc = iu.module_from_spec(_spec); _spec.loader.exec_module(bc); sys.argv = _argv

DIGITS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
KEEP_UPPER = .6   # share of the upper arm kept, measured from the elbow


def rig(g):
    j = g.j; sk = j['skins'][0]
    names = [j['nodes'][k]['name'].replace('mixamorig', '').replace(':', '') for k in sk['joints']]
    ibm = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    W = np.linalg.inv(ibm)
    return names, {n: W[i] for i, n in enumerate(names)}


def chain(side):
    b = [side + 'Arm', side + 'ForeArm', side + 'Hand']
    for d in DIGITS: b += [side + 'Hand' + d + str(k) for k in range(1, 5)]
    return b


def child(b):
    side = 'Left' if b.startswith('Left') else 'Right'
    if b == side + 'Arm': return side + 'ForeArm'
    if b == side + 'ForeArm': return side + 'Hand'
    if b == side + 'Hand': return side + 'HandMiddle1'
    d, k = b[:-1], int(b[-1])
    return d + str(k + 1) if k < 4 else None


def frames(W):
    """per chain bone: origin, rotation (columns: along the bone, across the palm, third) and length"""
    P = {n: m[:3, 3] for n, m in W.items()}; out = {}
    for side in ('Left', 'Right'):
        lat0 = P[side + 'HandIndex1'] - P[side + 'HandPinky1']
        for b in chain(side):
            c = child(b)
            if c is None: c0 = b[:-1] + '3'; u = P[b] - P[c0]; L = np.linalg.norm(u)  # finger tip: carries on from the last joint
            else: u = P[c] - P[b]; L = np.linalg.norm(u)
            u = u / max(L, 1e-9)
            l = lat0 - u * np.dot(lat0, u); l /= np.linalg.norm(l)
            out[b] = (P[b], np.stack([u, l, np.cross(u, l)], 1), L)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('fprig'); ap.add_argument('out')
    ap.add_argument('--diffuse', default=''); ap.add_argument('--normals', default='')
    ap.add_argument('--density', type=float, default=.75, help='sheet pixels per source texel'); ap.add_argument('--width', type=int, default=2048)
    a = ap.parse_args()
    over = lambda s: dict(kv.split('=', 1) for kv in s.split(',') if kv)
    dif, nrm = over(a.diffuse), over(a.normals)

    g = bc.GLB(a.src); j = g.j
    sn, SW = rig(g)
    fg = bc.GLB(a.fprig); fn, FW = rig(fg)
    S, F = frames(SW), frames(FW)
    keepset = set(chain('Left') + chain('Right'))

    P_all, N_all, UV_all, J_all, Wt_all, I_all, parts = [], [], [], [], [], [], []
    base = 0
    mesh = j['meshes'][[n for n in j['nodes'] if 'mesh' in n][0]['mesh']]
    for prim in mesh['primitives']:
        mat = j['materials'][prim['material']]['name']; at = prim['attributes']
        pos = g.acc(at['POSITION']).astype(np.float64); nor = g.acc(at['NORMAL']).astype(np.float64)
        uv = g.acc(at['TEXCOORD_0']).astype(np.float64); jo = g.acc(at['JOINTS_0']).astype(int); we = g.acc(at['WEIGHTS_0']).astype(np.float64)
        idx = g.acc(prim['indices']).astype(int).reshape(-1, 3)
        V = len(pos); newP = np.zeros((V, 3)); newN = np.zeros((V, 3)); keep = np.zeros(V, bool)
        bj = np.zeros((V, 4), int); bw = np.zeros((V, 4))
        for v in range(V):
            wsum = 0.; low = 0.; side = None
            for k in range(4):
                if we[v, k] <= 0: continue
                nm = sn[jo[v, k]]
                if nm in keepset:
                    wsum += we[v, k]; side = 'Left' if nm.startswith('Left') else 'Right'
                    if not nm.endswith('Arm') or nm.endswith('ForeArm'): low += we[v, k]
            if wsum < .5: continue
            if low < .05:  # upper arm: keep only the part next to the elbow
                o, R, L = S[side + 'Arm']
                if np.dot(pos[v] - o, R[:, 0]) < L * (1 - KEEP_UPPER): continue
            keep[v] = True; tw = 0.
            for k in range(4):
                if we[v, k] <= 0: continue
                nm = sn[jo[v, k]]
                if nm not in keepset: nm = side + 'Arm'   # shoulder and spine weights ride with the upper arm
                o, R, L = S[nm]; fo, fR, fL = F[nm]
                sc = fL / L if L > 1e-6 else 1.
                rel = R.T @ (pos[v] - o) * sc              # offset in the bone's frame, scaled to the rig's bone length
                newP[v] += we[v, k] * (fo + fR @ rel)
                newN[v] += we[v, k] * (fR @ (R.T @ nor[v]))
                bj[v, k] = fn.index(nm); bw[v, k] = we[v, k]; tw += we[v, k]
            newP[v] /= max(tw, 1e-9); bw[v] /= max(tw, 1e-9)
        tri = idx[keep[idx].all(1)]
        used = np.unique(tri)
        if not len(used): continue
        remap = -np.ones(V, int); remap[used] = np.arange(len(used)) + base
        P_all.append(newP[used]); N_all.append(newN[used] / np.linalg.norm(newN[used], axis=1, keepdims=True))
        UV_all.append(uv[used]); J_all.append(bj[used]); Wt_all.append(bw[used]); I_all.append(remap[tri])
        parts.append((mat, len(used)))
        base += len(used)
        print(mat, 'verts kept', len(used), 'of', V, 'tris', len(tri), file=sys.stderr)

    # texture: crop each part's UV box (with a margin) and pack the crops side by side on one sheet
    imgs = {}
    for i, (mat, _) in enumerate(parts):
        m = [mm for mm in j['materials'] if mm['name'] == mat][0]
        if mat in dif: col = Image.open(dif[mat]).convert('RGB')
        else: col = g.image(j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).convert('RGB')
        nm = Image.open(nrm[mat]).convert('RGB') if mat in nrm else Image.new('RGB', col.size, (128, 128, 255))
        imgs[mat] = (col, nm)
    # pack the arm's UV islands (not the whole texture) at a fixed texel density onto one sheet, so the arms get far more
    # pixels than they have on the full-body texture
    dens = a.density; PAD = 6; SW = a.width; isl = []
    for i, (mat, _) in enumerate(parts):
        col, nm = imgs[mat]; Wd, Ht = col.size; uv = UV_all[i]; tri = I_all[i] - I_all[i].min() if False else None
        loc = I_all[i] - sum(n for _, n in parts[:i])
        par = list(range(len(uv)))
        def f(x):
            while par[x] != x: par[x] = par[par[x]]; x = par[x]
            return x
        for t in loc:
            for k in (1, 2):
                ra, rb = f(t[0]), f(t[k])
                if ra != rb: par[ra] = rb
        # vertices split on UV seams but sharing a texel spot join too
        key = {}
        for v in range(len(uv)):
            kk = (round(uv[v, 0] * Wd), round(uv[v, 1] * Ht))
            if kk in key:
                ra, rb = f(v), f(key[kk])
                if ra != rb: par[ra] = rb
            else: key[kk] = v
        roots = np.array([f(v) for v in range(len(uv))])
        for r in np.unique(roots):
            vs = np.where(roots == r)[0]
            lo = uv[vs].min(0) * [Wd, Ht]; hi = uv[vs].max(0) * [Wd, Ht]
            isl.append(dict(part=i, mat=mat, vs=vs, lo=lo, hi=hi, w=int(np.ceil((hi[0] - lo[0]) * dens)) + 2 * PAD, h=int(np.ceil((hi[1] - lo[1]) * dens)) + 2 * PAD))
    isl.sort(key=lambda d: -d['h'])
    x = y = rowh = 0
    for d in isl:
        if x + d['w'] > SW: x = 0; y += rowh; rowh = 0
        d['x'], d['y'] = x, y; x += d['w']; rowh = max(rowh, d['h'])
    TH = y + rowh; TH = int(np.ceil(TH / 16) * 16); TW = SW
    sheet = Image.new('RGB', (TW, TH), (40, 40, 42)); nsheet = Image.new('RGB', (TW, TH), (128, 128, 255))
    newUV = [u.copy() for u in UV_all]
    for d in isl:
        col, nm = imgs[d['mat']]; Wd, Ht = col.size
        pd = PAD / dens
        box = (int(np.floor(d['lo'][0] - pd)), int(np.floor(d['lo'][1] - pd)), int(np.ceil(d['hi'][0] + pd)), int(np.ceil(d['hi'][1] + pd)))
        bw, bh = d['w'], d['h']
        sheet.paste(col.crop(box).resize((bw, bh), Image.LANCZOS), (d['x'], d['y']))
        sx, sy = nm.size[0] / Wd, nm.size[1] / Ht
        nsheet.paste(nm.crop((int(box[0] * sx), int(box[1] * sy), int(box[2] * sx), int(box[3] * sy))).resize((bw, bh), Image.LANCZOS), (d['x'], d['y']))
        uv = UV_all[d['part']][d['vs']] * [Wd, Ht]
        u = d['x'] + (uv[:, 0] - box[0]) / (box[2] - box[0]) * bw; v = d['y'] + (uv[:, 1] - box[1]) / (box[3] - box[1]) * bh
        newUV[d['part']][d['vs']] = np.stack([u / TW, v / TH], 1)
    UV_all = newUV
    print('islands', len(isl), 'sheet', TW, 'x', TH, file=sys.stderr)
    out = os.path.join(ROOT, 'chars', a.out)
    sheet.save(out + '.jpg', quality=90); nsheet.save(out + '_nm.jpg', quality=92)

    P = np.concatenate(P_all).astype(np.float32); N = np.concatenate(N_all).astype(np.float32); UV = np.concatenate(UV_all).astype(np.float32)
    J = np.concatenate(J_all).astype(np.uint8); Wt = np.concatenate(Wt_all).astype(np.float32); I = np.concatenate(I_all).reshape(-1).astype(np.uint16)
    assert len(P) < 65536
    hdr = json.dumps({'V': len(P), 'I': len(I), 'bones': fn, 'parts': [[m, n] for m, n in parts], 'sheet': [TW, TH]}).encode()
    hdr += b' ' * ((4 - len(hdr) % 4) % 4)
    with open(out + '.sza', 'wb') as f:
        f.write(b'SZA1' + struct.pack('<I', len(hdr)) + hdr)
        for arr in (P, N, UV, J, Wt, I): f.write(arr.tobytes())
    print('wrote', out + '.sza', len(P), 'verts', len(I) // 3, 'tris, sheet', TW, 'x', TH, file=sys.stderr)


main()
