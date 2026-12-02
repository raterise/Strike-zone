#!/usr/bin/env python3
"""Validate the remaining first-pass viewmodel GLBs.

  python3 tools/viewmodel/validate_assets.py [ASSET_DIR] [weapon ids...]     (default: prototype/assets, every listed weapon)

Per asset:
  structure  glTF 2.0, scene extras weapon id, unique node names, required anchors, props with ReloadGrip,
             moving parts with an axis and an open angle
  geometry   finite positions, unit normals, no degenerate triangles, triangle and byte budgets,
             muzzle at the front of the model
  arms       forearm length (Grip -> Elbow, gun units) close to the Kestrel rig, elbow behind, below and outboard of the
             grip (no backwards elbows), and where the elbow lands from the viewmodel camera
  contact    Grip_R / Grip_L / ReloadGrip within reach of a surface (no hand gaps); grips inside the bounds of the part
Exit status 0 when every check passes. Screen positions are reported, not asserted: the renderer decides framing.
"""
import json
import math
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K
import assetkit as A

GUN, MELEE = 'gun', 'melee'
SPEC = {  # id: (file, root, kind, hands, props needing ReloadGrip, moving parts, legacy muzzle z or melee tip z)
    'rev': ('szd-warden-44.glb', 'Warden', GUN, 1, ['SpeedLoader'], ['Cylinder'], -.25),
    'mpis': ('szd-hornet-mp.glb', 'HornetMP', GUN, 1, ['Magazine'], [], -.2),
    'bpis': ('szd-triad.glb', 'Triad', GUN, 1, ['Magazine'], [], -.16),
    'shorty': ('szd-stubby.glb', 'Stubby', GUN, 1, ['Shells'], ['Barrels'], -.27),
    'lmg': ('szd-bulwark-lmg.glb', 'Bulwark', GUN, 2, ['Magazine'], ['FeedCover'], -1.11),
    'lmg2': ('szd-hailstorm-lmg.glb', 'Hailstorm', GUN, 2, ['Drum'], ['FeedCover'], -1.11),
    'xbow': ('szd-nightshade-xbow.glb', 'Nightshade', GUN, 2, ['Bolt'], ['String'], -.56),
    'rpg': ('szd-warhammer.glb', 'Warhammer', GUN, 2, ['Rocket'], [], -.62),
    'kn': ('szd-combat-knife.glb', 'CombatKnife', MELEE, 1, [], [], -.4),
    'mach': ('szd-brush-machete.glb', 'BrushMachete', MELEE, 1, [], [], -.5),
    'bat': ('szd-slugger-bat.glb', 'SluggerBat', MELEE, 1, [], [], -.68),
    'axe': ('szd-fire-axe.glb', 'FireAxe', MELEE, 1, [], [], -.58),
    'katana': ('szd-ronin-blade.glb', 'RoninBlade', MELEE, 1, [], [], -.7),
    'knux': ('szd-iron-knuckles.glb', 'IronKnuckles', MELEE, 1, [], [], -.082),
}
TRI_BUDGET = {GUN: 6000, MELEE: 2500}
BYTE_BUDGET = 400 * 1024
FOREARM = (.38, .62)          # Kestrel rig: right .468, left .676 is long because the support arm reaches forward
FOREARM_L = (.45, .75)


def trs(node):
    M = np.eye(4)
    if 'matrix' in node:
        return np.array(node['matrix']).reshape(4, 4).T
    x, y, z, w = node.get('rotation', [0, 0, 0, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    S = np.diag(node.get('scale', [1, 1, 1]))
    M[:3, :3] = R @ S
    M[:3, 3] = node.get('translation', [0, 0, 0])
    return M


def walk(J):
    world, parent = {}, {}
    def go(i, P):
        world[i] = P @ trs(J['nodes'][i])
        for c in J['nodes'][i].get('children', []):
            parent[c] = i; go(c, world[i])
    for r in J['scenes'][J.get('scene', 0)]['nodes']:
        go(r, np.eye(4))
    return world, parent


def tris_of(J, BIN, world, i):
    """world-space triangles of node i's mesh"""
    n = J['nodes'][i]
    if 'mesh' not in n:
        return np.zeros((0, 3, 3))
    out = []
    for p in J['meshes'][n['mesh']]['primitives']:
        P = K.acc(J, BIN, p['attributes']['POSITION'])
        P = (np.c_[P, np.ones(len(P))] @ world[i].T)[:, :3]
        out.append(P.reshape(-1, 3, 3))
    return np.concatenate(out) if out else np.zeros((0, 3, 3))


def point_tri_dist(p, T):
    """distance from p to each triangle in T (n,3,3); Ericson's closest-point test, vectorised"""
    a, b, c = T[:, 0], T[:, 1], T[:, 2]
    ab, ac, ap = b - a, c - a, p - a
    d1, d2 = (ab * ap).sum(1), (ac * ap).sum(1)
    bp = p - b; d3, d4 = (ab * bp).sum(1), (ac * bp).sum(1)
    cp = p - c; d5, d6 = (ab * cp).sum(1), (ac * cp).sum(1)
    va, vb, vc = d3 * d6 - d5 * d4, d5 * d2 - d1 * d6, d1 * d4 - d3 * d2
    denom = va + vb + vc; denom[denom == 0] = 1e-12
    v, w = vb / denom, vc / denom
    q = a + ab * v[:, None] + ac * w[:, None]
    # regions
    m = (d1 <= 0) & (d2 <= 0); q[m] = a[m]
    m = (d3 >= 0) & (d4 <= d3); q[m] = b[m]
    m = (d6 >= 0) & (d5 <= d6); q[m] = c[m]
    m = (vc <= 0) & (d1 >= 0) & (d3 <= 0) & ~((d1 <= 0) & (d2 <= 0))
    t = np.where(m, d1 / np.where(d1 - d3 == 0, 1e-12, d1 - d3), 0); q[m] = (a + ab * t[:, None])[m]
    m = (vb <= 0) & (d2 >= 0) & (d6 <= 0) & ~((d1 <= 0) & (d2 <= 0))
    t = np.where(m, d2 / np.where(d2 - d6 == 0, 1e-12, d2 - d6), 0); q[m] = (a + ac * t[:, None])[m]
    m = (va <= 0) & ((d4 - d3) >= 0) & ((d5 - d6) >= 0)
    t = np.where(m, (d4 - d3) / np.where((d4 - d3) + (d5 - d6) == 0, 1e-12, (d4 - d3) + (d5 - d6)), 0)
    q[m] = (b + (c - b) * t[:, None])[m]
    return np.linalg.norm(q - p, axis=1)


def project(M, p):
    v = M @ np.array([*p, 1.0])
    if v[2] >= -.02:
        return None
    f = 1 / math.tan(A.VM_FOV / 2)
    return (f / (16 / 9) * v[0] / -v[2], f * v[1] / -v[2])   # NDC, x right, y up


def validate(path, wid):
    file, root, kind, hands, props, moving, front = SPEC[wid]
    out, ok = [], True
    def check(name, cond, detail=''):
        nonlocal ok
        ok &= bool(cond); out.append(('PASS ' if cond else 'FAIL ') + f'{wid}: {name}' + (f'  {detail}' if detail != '' else ''))
    J, BIN = K.load(path)
    size = len(open(path, 'rb').read())
    ex = J['scenes'][0].get('extras', {})
    check('glTF 2.0 with weapon id and first-pass status', J['asset']['version'] == '2.0' and ex.get('weapon') == wid and ex.get('status') == 'first-pass', ex.get('weapon'))
    names = [n.get('name') for n in J['nodes']]
    check('unique node names', len(names) == len(set(names)), [n for n in names if names.count(n) > 1][:4])
    byname = {n: i for i, n in enumerate(names)}
    world, parent = walk(J)
    pos = lambda n: world[byname[n]][:3, 3]
    need = [root, 'Grip_R', 'Elbow_R'] + (['Grip_L', 'Elbow_L'] if hands == 2 else [])
    need += ['Sight', 'SightFront', 'Muzzle'] if kind == GUN else ['SwingPivot', 'Tip']
    missing = [n for n in need if n not in byname]
    check('required anchors', not missing, missing)
    if missing:
        return ok, out
    def descendants(i):
        r = [i]
        for c in J['nodes'][i].get('children', []):
            r += descendants(c)
        return r
    for p in props:
        i = byname.get(p)
        has = i is not None and any(names[d] == 'ReloadGrip' or (names[d] or '').startswith('ReloadGrip') for d in descendants(i))
        check(f'prop {p} is its own node with a ReloadGrip', has)
    for m in moving:
        i = byname.get(m)
        e = (J['nodes'][i].get('extras') or {}) if i is not None else {}
        swap = e.get('moving') == 'swap' and e.get('with') in byname
        check(f'moving part {m} has a pivot node, axis and open angle (or a swap partner)', i is not None and (('axis' in e and 'open' in e) or swap), e)
    # geometry
    T_all, T_fixed, n_tris, bad = [], [], 0, 0
    in_prop = set()
    for i, n in enumerate(J['nodes']):
        if (n.get('extras') or {}).get('prop'):
            in_prop.update(descendants(i))
    for i in range(len(J['nodes'])):
        T = tris_of(J, BIN, world, i)
        if len(T):
            T_all.append(T); n_tris += len(T)
            if i not in in_prop:
                T_fixed.append(T)
            bad += int((np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) < 1e-10).sum())
    T_all = np.concatenate(T_all)
    finite = np.isfinite(T_all).all()
    normals_ok = True
    for m in J['meshes']:
        for p in m['primitives']:
            N = K.acc(J, BIN, p['attributes']['NORMAL'])
            normals_ok &= bool(np.isfinite(N).all() and np.abs(np.linalg.norm(N, axis=1) - 1).max() < 1e-3)
    check('finite positions, unit normals, no degenerate triangles', finite and normals_ok and bad == 0, f'degenerate {bad}')
    check(f'budget: < {TRI_BUDGET[kind]} triangles, < {BYTE_BUDGET // 1024} KB', n_tris < TRI_BUDGET[kind] and size < BYTE_BUDGET, f'{n_tris} tris, {size // 1024} KB')
    lo, hi = T_all.reshape(-1, 3).min(0), T_all.reshape(-1, 3).max(0)
    lo_fixed = np.concatenate(T_fixed).reshape(-1, 3).min(0)
    if kind == GUN:
        mz = pos('Muzzle')[2]
        check('muzzle at the front of the weapon (props such as a seated rocket may protrude), near the legacy muzzle', mz <= lo_fixed[2] + .03 and abs(mz - front) < .03, f'muzzle z {mz:.3f}, front {lo_fixed[2]:.3f}, legacy {front}')
        s, sf = pos('Sight'), pos('SightFront')
        check('sight line runs forward and level within 1 degree', sf[2] < s[2] and abs(math.atan2(s[1] - sf[1], s[2] - sf[2])) < math.radians(1.0), f'{s.round(3).tolist()} -> {sf.round(3).tolist()}')
    else:
        tz = pos('Tip')[2]
        td = point_tri_dist(pos('Tip'), T_all).min()
        check('Tip on the striking part (on a surface, at the legacy striking z)', td < .02 and abs(tz - front) < .04, f'tip z {tz:.3f}, surface {td:.3f}, model front {lo[2]:.3f}, expected {front}')
        hd = point_tri_dist(pos('HitCentre'), T_all).min() if 'HitCentre' in byname else 9
        check('HitCentre on or inside the striking part (within 5 cm of its surface)', hd < .05, f'{hd:.3f}')
    # arms
    pose = A.model_matrix(*(A.GUN_POSE if kind == GUN else A.MELEE_POSE))
    for side in ('R', 'L') if hands == 2 else ('R',):
        g, e = pos(f'Grip_{side}'), pos(f'Elbow_{side}')
        d = e - g; L = np.linalg.norm(d)
        lim = FOREARM if side == 'R' else FOREARM_L
        check(f'{side} forearm length {lim[0]}-{lim[1]}', lim[0] <= L <= lim[1], f'{L:.3f}')
        outward = d[0] > .05 if side == 'R' else d[0] < -.05
        check(f'{side} elbow behind, below and outboard of the grip (not backwards)', d[2] > .15 and d[1] < -.1 and outward, d.round(3).tolist())
        dist = point_tri_dist(g, T_all).min()
        check(f'Grip_{side} touches the weapon (no hand gap)', dist < .03, f'nearest surface {dist:.3f}')
        sg, se = project(pose, g), project(pose, e)
        out.append(f'INFO {wid}: Grip_{side} screen {None if sg is None else np.round(sg, 2).tolist()}, Elbow_{side} screen {None if se is None else np.round(se, 2).tolist()} (NDC, |x|,|y|<=1 on screen)')
    for p in props:
        i = byname[p]
        Tp = np.concatenate([tris_of(J, BIN, world, d) for d in descendants(i)] or [np.zeros((0, 3, 3))])
        rg = next(world[d][:3, 3] for d in descendants(i) if (names[d] or '').startswith('ReloadGrip'))
        dist = point_tri_dist(rg, Tp).min() if len(Tp) else 9
        check(f'{p} ReloadGrip on the prop', dist < .03, f'{dist:.3f}')
    if kind == MELEE:
        pv = pos('SwingPivot')
        check('SwingPivot at the legacy modelM origin', np.linalg.norm(pv) < 1e-6, pv.tolist())
    out.append(f'INFO {wid}: bounds x {lo[0]:.3f}..{hi[0]:.3f} y {lo[1]:.3f}..{hi[1]:.3f} z {lo[2]:.3f}..{hi[2]:.3f}, {n_tris} tris, {size} bytes')
    return ok, out


def main(argv):
    d = 'prototype/assets'
    ids = [a for a in argv if a in SPEC]
    for a in argv:
        if a not in SPEC:
            d = a.rstrip('/')
    allok = True
    for wid in ids or list(SPEC):
        try:
            ok, lines = validate(f'{d}/{SPEC[wid][0]}', wid)
        except FileNotFoundError:
            ok, lines = False, [f'FAIL {wid}: {SPEC[wid][0]} missing']
        allok &= ok
        print('\n'.join(lines))
    print('ALL ASSETS VALID' if allok else 'VALIDATION FAILED')
    return 0 if allok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
