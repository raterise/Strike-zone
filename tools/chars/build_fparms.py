"""First-person arms cut from a character model and re-rigged onto the first-person skeleton.

  python3 -I tools/chars/build_fparms.py CHARACTER.glb FP_RIG.glb OUT_NAME --diffuse mat=png,... --normals mat=png,...

The first-person overlay (prototype/class-viewmodel) animates an arm rig from the M4 pack (bones LeftArm, LeftForeArm, LeftHand,
LeftHandIndex1..4 and so on). This takes the forearms (sleeves and arm armour, from just above the elbow to the wrist) from a
Mixamo character. The hands stay the rig's own, dressed in the character's colours (arm-skins.js): every grip was posed around
them, and a different hand shape clips the guns and kinks the wrist. The sleeve narrows into the rig's glove cuff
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

DEBUG = os.environ.get('FPDEBUG') == '1'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = iu.spec_from_file_location('build_char', os.path.join(HERE, 'build_char.py'))
_argv = sys.argv; sys.argv = [sys.argv[0]]; bc = iu.module_from_spec(_spec); _spec.loader.exec_module(bc); sys.argv = _argv

DIGITS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
WRIST = 1.02   # forearm cloth kept up to here (share of its length), well inside the rig's glove cuff (it starts about .9)
CUFF_FROM, CUFF_AT, CUFF_FILL = .64, .86, 1.0   # the sleeve flares from here to fill the cuff by here, to this share of its opening
WRIST_HARD = .84   # forearm armour stops here, so no plate edge pokes out past the cuff
ELBOW_HARD = .14   # and starts here
ELBOW_CLOTH = -.06   # sleeve cloth starts here (share of the forearm below the elbow)
CLOTH_OUT = 1.1   # sleeve cloth further out than this times the rig arm's surface is pulled in to it
STICK_OUT = 1.2   # armour further from the bone than this times the rig arm's own surface (straps, loops) is dropped
CUT = .12   # kept above the elbow, as a share of the forearm (the rig's own arms reach about .17)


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
    ap.add_argument('src'); ap.add_argument('fprig'); ap.add_argument('out'); ap.add_argument('--rig-mesh', default='Hand_Mesh'); ap.add_argument('--glove-mat', default='Glove'); ap.add_argument('--armour', action='store_true', help='keep forearm armour pieces (straps, plates)'); ap.add_argument('--cloth', default='Ch15_body', help='material of the sleeve cloth (armour is everything else)')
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

    # the rig's own arms (the mesh its animations and grips were made for): shape and skin weights to fit to
    fnode = [n for n in fg.j['nodes'] if n.get('name') == a.rig_mesh][0]; AP, AJ, AW, AG = [], [], [], []
    for pr in fg.j['meshes'][fnode['mesh']]['primitives']:
        at = pr['attributes']; AP.append(fg.acc(at['POSITION']).astype(np.float64)); AJ.append(fg.acc(at['JOINTS_0']).astype(int)); AW.append(fg.acc(at['WEIGHTS_0']).astype(np.float64))
        AG.append(np.full(len(AP[-1]), a.glove_mat in fg.j['materials'][pr['material']]['name']))
    AP, AJ, AW, AG = np.concatenate(AP), np.concatenate(AJ), np.concatenate(AW), np.concatenate(AG)
    adom = np.array([fn[AJ[v][np.argmax(AW[v])]] for v in range(len(AP))])

    NB = lambda b: 5 if b.endswith('ForeArm') else 3 if b.endswith('Hand') else 1   # slices along the bone

    def extents(Pts, dom, names_ok, fr, fr_of):
        """per bone, per slice along it: half-size across the bone (across the palm, and the other way) and where the
        middle of the part sits off the bone (10th-90th percentile)"""
        out = {}
        for b in names_ok:
            sel = dom == b
            if sel.sum() < 6: continue
            o, R, L = fr[b]; rel = (Pts[sel] - o) @ R; t = rel[:, 0] / L; nb = NB(b); sl = []
            for k in range(nb):
                a0, a1 = (k / nb, (k + 1) / nb) if nb > 1 else (-9, 9)
                m = (t >= a0 - .05) & (t <= a1 + .05)
                if m.sum() < 6: continue
                lo, hi = np.percentile(rel[m, 1:], 10, axis=0), np.percentile(rel[m, 1:], 90, axis=0)
                sl.append(((a0 + a1) / 2 if nb > 1 else .5, (hi - lo) / 2, (hi + lo) / 2))
            if sl: out[b] = sl
        return out

    A_ext = extents(AP, adom, keepset, F, None)
    # the glove cuff's opening on each arm: the sleeve's end fills it instead of leaving it hollow
    CUFF = {}
    for sd in ('Left', 'Right'):
        o, R, L = F[sd + 'ForeArm']; q = (AP[AG] - o) @ R; m = (q[:, 0] > .86 * L) & (q[:, 0] < .96 * L) & np.char.startswith(adom[AG].astype(str), sd)
        lo, hi = np.percentile(q[m, 1:], 2, axis=0), np.percentile(q[m, 1:], 98, axis=0)   # the rim, outer edge
        CUFF[sd] = ((hi - lo) / 2, (hi + lo) / 2)

    P_all, N_all, UV_all, J_all, Wt_all, I_all, parts = [], [], [], [], [], [], []
    base = 0
    mesh = j['meshes'][[n for n in j['nodes'] if 'mesh' in n][0]['mesh']]
    VP, Vd = [], []
    for prim in mesh['primitives']:
        at = prim['attributes']; pp = g.acc(at['POSITION']).astype(np.float64); jj = g.acc(at['JOINTS_0']).astype(int); ww = g.acc(at['WEIGHTS_0'])
        VP.append(pp); Vd.append(np.array([sn[jj[v][np.argmax(ww[v])]] for v in range(len(pp))]))
    V_ext = extents(np.concatenate(VP), np.concatenate(Vd), keepset, S, None)
    # sleeves sit a little proud of the bare arm they replace; hands and fingers match it exactly so grips don't clip
    PROUD = lambda b: 1.0 if b.endswith('ForeArm') or b.endswith('Arm') else 1.0 if b.endswith('Hand') else .96
    XS, XO = {}, {}   # per bone: list of (slice centre along the bone, scale across, offset across)
    for b in keepset:
        if b not in A_ext or b not in V_ext: continue
        out = []
        for (ta, ha, ma) in A_ext[b]:
            tv, hv, mv = min(V_ext[b], key=lambda e: abs(e[0] - ta))
            r = np.clip(ha / np.maximum(hv, 1e-9), .004, .02)
            # palms: width and thickness fitted separately; arms and fingers evenly, so armour and finger shapes aren't warped
            r = (r if b.endswith('Hand') else np.full(2, np.sqrt(r[0] * r[1]))) * PROUD(b)
            out.append((ta, r, np.clip(ma - mv * r, -.03, .03)))
        if len(out) > 2:   # smooth the slices (hardware makes single slices noisy) and keep them near the bone's middle value
            med = np.median([r for _, r, _ in out], axis=0)
            rs = [np.clip(np.mean([out[max(0, k - 1)][1], out[k][1], out[min(len(out) - 1, k + 1)][1]], axis=0), med * .85, med * 1.15) for k in range(len(out))]
            os_ = [np.mean([out[max(0, k - 1)][2], out[k][2], out[min(len(out) - 1, k + 1)][2]], axis=0) for k in range(len(out))]
            out = [(out[k][0], rs[k], os_[k]) for k in range(len(out))]
        XS[b] = out
    for sd in ('Left', 'Right'):   # the rig's arms barely reach the upper arm: it takes the forearm's elbow-end fit
        if sd + 'ForeArm' in XS: XS[sd + 'Arm'] = [XS[sd + 'ForeArm'][0]]
    for b in keepset:   # bones without enough vertices of their own: their parent's fit
        if b not in XS:
            par = b[:-1] + str(int(b[-1]) - 1) if b[-1].isdigit() and b[-1] != '1' else ('Left' if b.startswith('Left') else 'Right') + 'Hand'
            XS[b] = [(.5, XS[par][-1][1], np.zeros(2))] if par in XS else [(.5, np.array([.01, .01]), np.zeros(2))]

    def fit(b, t):
        """scale and offset across bone b at fraction t along it, blended between slices; the forearm narrows over its last
        stretch so the sleeve tucks inside the glove cuff"""
        r, o = fit0(b, t)
        if False:   # (the flare into the glove cuff is done on the built sleeve, see fill_cuff)
            sd = 'Left' if b.startswith('Left') else 'Right'; ch, cm = CUFF[sd]
            tv, hv, mv = min(V_ext[b], key=lambda e: abs(e[0] - t))
            rc = ch * CUFF_FILL / np.maximum(hv, 1e-9); oc = cm - mv * rc
            k = min(1, (t - CUFF_FROM) / (CUFF_AT - CUFF_FROM)); k = k * k * (3 - 2 * k)
            r, o = r + (rc - r) * k, o + (oc - o) * k
        return r, o

    def fit0(b, t):
        sl = XS[b]
        if len(sl) == 1 or t <= sl[0][0]: return sl[0][1], sl[0][2]
        if t >= sl[-1][0]: return sl[-1][1], sl[-1][2]
        for (t0, r0, o0), (t1, r1, o1) in zip(sl, sl[1:]):
            if t0 <= t <= t1: k = (t - t0) / (t1 - t0); return r0 + (r1 - r0) * k, o0 + (o1 - o0) * k
    for b in ('RightForeArm', 'RightHand'):
        print(b, 'slices (t, scale x100, offset cm):', [(round(t, 2), np.round(r * 100, 2).tolist(), np.round(o * 100, 1).tolist()) for t, r, o in XS[b]], file=sys.stderr)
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
            hw = sum(we[v, k] for k in range(4) if we[v, k] > 0 and sn[jo[v, k]].startswith(side + 'Hand'))
            if hw >= .5: continue                                   # hands: the rig's own (see arm-skins.js)
            o, R, L = S[side + 'ForeArm']; ta = np.dot(pos[v] - o, R[:, 0])
            if ta < -CUT * L: continue                              # the rig's arms stop just above the elbow: so do these
            if ta > (WRIST if mat == a.cloth else WRIST_HARD) * L: continue   # and under the rig's glove cuff (armour stops sooner)
            if mat != a.cloth and (not a.armour or ta < ELBOW_HARD * L): continue   # armour off by default (the forearm strap read as a wristwatch); no elbow armour either way
            if mat == a.cloth and ta < ELBOW_CLOTH * L: continue   # the sleeve bunches at the elbow: start just below it
            keep[v] = True; tw = 0.
            for k in range(4):
                if we[v, k] <= 0: continue
                nm = sn[jo[v, k]]
                if nm not in keepset: nm = side + 'Arm'   # shoulder and spine weights ride with the upper arm
                o, R, L = S[nm]; fo, fR, fL = F[nm]
                rel = R.T @ (pos[v] - o)                    # offset in the bone's frame:
                xs, xo = fit(nm, rel[0] / L if L > 1e-6 else .5)
                rel = rel * np.array([fL / L if L > 1e-6 else .01, xs[0], xs[1]])  # along: the rig's bone length; across: the rig arm's shape here
                rel[1:] += xo
                newP[v] += we[v, k] * (fo + fR @ rel)
                newN[v] += we[v, k] * (fR @ (R.T @ nor[v]))
                bj[v, k] = fn.index(nm); bw[v, k] = we[v, k]; tw += we[v, k]
            newP[v] /= max(tw, 1e-9); bw[v] /= max(tw, 1e-9)
            # against the rig arm's outline at this point along the forearm: armour standing well proud (straps, loops) is
            # dropped; cloth folds standing proud are pulled in to just outside it
            fo, fR, fL = F[side + 'ForeArm']; q = fR.T @ (newP[v] - fo); t_ = q[0] / fL
            sl = min(A_ext[side + 'ForeArm'], key=lambda e: abs(e[0] - t_)); off = (q[1:] - sl[2]) / np.maximum(sl[1], 1e-6); nrm_ = np.linalg.norm(off)
            if mat != a.cloth and nrm_ > STICK_OUT: keep[v] = False
            elif mat == a.cloth and nrm_ > CLOTH_OUT:
                q[1:] = sl[2] + off * (CLOTH_OUT / nrm_) * sl[1]; newP[v] = fo + fR @ q
        # skin weights from the rig's own arms at the wrist and forearm, where the first-person animations twist and bend
        # hardest: each vertex takes the blended weights of its nearest rig-arm vertices on the same arm (fingers keep their own)
        from scipy.spatial import cKDTree
        if not hasattr(main, 'trees'):
            main.trees = {}
            for sd in ('Left', 'Right'):
                m = np.char.startswith(adom.astype(str), sd) & np.isin(adom, [sd + 'ForeArm', sd + 'Hand', sd + 'Arm'])
                main.trees[sd] = (cKDTree(AP[m]), AJ[m], AW[m])
        for v in np.where(keep)[0]:
            dn = sn[jo[v][np.argmax(we[v])]]
            if not (dn.endswith('ForeArm') or dn.endswith('Hand') or dn.endswith('Arm') or dn.endswith('Shoulder')): continue
            sd = 'Left' if 'Left' in dn else 'Right'; tr, tj, tw_ = main.trees[sd]
            d, ii = tr.query(newP[v], k=6); wq = 1 / np.maximum(d, 1e-4) ** 2; acc = {}
            for q, wqq in zip(ii, wq):
                for k in range(4):
                    if tw_[q, k] > 0: acc[tj[q, k]] = acc.get(tj[q, k], 0) + wqq * tw_[q, k]
            top = sorted(acc.items(), key=lambda kv: -kv[1])[:4]; tot = sum(x for _, x in top)
            bj[v] = 0; bw[v] = 0
            for k, (jb, x) in enumerate(top): bj[v, k] = jb; bw[v, k] = x / tot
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

    # fill the glove cuff: near the wrist, slice by slice, widen and centre the built sleeve (cloth sets the size, armour moves
    # with it) so it fills the cuff's opening, and nothing hollow or pinched shows between sleeve and glove
    PP = np.concatenate(P_all); JJ = np.concatenate(J_all); WW = np.concatenate(Wt_all)
    cloth = np.concatenate([np.full(n, m == a.cloth) for m, n in parts])
    vside = np.array(['Left' if fn[JJ[v][np.argmax(WW[v])]].startswith('Left') else 'Right' for v in range(len(PP))])
    for sd in ('Left', 'Right'):
        o, R, L = F[sd + 'ForeArm']; ch, cm = CUFF[sd]; vs = np.where(vside == sd)[0]; q = (PP[vs] - o) @ R; t = q[:, 0] / L
        knots = np.arange(-.08, 1.1, .04); S_, C0, C1 = [], [], []
        # the sleeve's own outline along the forearm, slice by slice (cloth only)
        H, M_ = [], []
        for t0 in knots:
            m = cloth[vs] & (np.abs(t - t0) < .06)
            if m.sum() < 3: H.append(None); M_.append(None); continue
            lo, hi = np.percentile(q[m, 1:], 6, axis=0), np.percentile(q[m, 1:], 94, axis=0); H.append((hi - lo) / 2); M_.append((hi + lo) / 2)
        for i in range(len(H)):   # gaps take the nearest slice
            if H[i] is None:
                j = min((j for j in range(len(H)) if H[j] is not None), key=lambda j: abs(j - i)); H[i], M_[i] = H[j], M_[j]
        H, M_ = np.array(H), np.array(M_)
        # where it was cinched (under a strap) or bunched, the outline follows the upper envelope, smoothed: the fabric flows
        # straight from elbow to wrist
        ENV = np.array([H[max(0, i - 3):i + 4].max(axis=0) for i in range(len(H))])
        ENV = np.array([ENV[max(0, i - 2):i + 3].mean(axis=0) for i in range(len(ENV))])
        MS = np.array([M_[max(0, i - 2):i + 3].mean(axis=0) for i in range(len(M_))])
        for i, t0 in enumerate(knots):
            h, mm = H[i], M_[i]
            k = np.clip((t0 - CUFF_FROM) / (CUFF_AT - CUFF_FROM), 0, 1); k = k * k * (3 - 2 * k)
            want = ENV[i] + (ch * CUFF_FILL - ENV[i]) * k             # smooth outline, then into the glove cuff
            S_.append(want / np.maximum(h, 1e-6)); C0.append(mm); C1.append(MS[i] + (cm - MS[i]) * k)
        S_, C0, C1 = np.array(S_), np.array(C0), np.array(C1)
        if DEBUG: print(sd, 'cuff', np.round(ch * 100, 1), np.round(cm * 100, 1), 'scales', np.round(S_, 2).tolist(), file=sys.stderr)
        for i, v in enumerate(vs):
            if t[i] < knots[0]: continue
            sc = np.array([np.interp(t[i], knots, S_[:, a_]) for a_ in (0, 1)]); c0 = np.array([np.interp(t[i], knots, C0[:, a_]) for a_ in (0, 1)])
            c1 = np.array([np.interp(t[i], knots, C1[:, a_]) for a_ in (0, 1)])
            qq = q[i].copy(); qq[1:] = c1 + (qq[1:] - c0) * sc; PP[v] = o + R @ qq
    P_all = [PP]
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
