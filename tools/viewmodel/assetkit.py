"""Shared kit for the remaining first-pass viewmodel assets (sidearms, LMGs, special weapons, melee).

Generators: sidearms_lmg.py, special_weapons.py, melee_weapons.py. Validation: validate_assets.py.
Preview from the viewmodel camera: fp_preview.py.

Coordinates are the legacy gun-local space of src/d10_guns.js / src/d18_perks_melee.js (metres, -z forward, y up);
the game draws guns with modelM(gx, gy, gz, ry, rx, .75) and melee with modelM(.24, -.24, -.5, .25, .15, .95)
(src/e_render.js), so a node placed here lines up with the legacy mesh it replaces.

Helper semantics follow the legacy JS so silhouettes can be transcribed directly:
  box / cbox(g, x, y, z, sx, sy, sz)  centre x, base y, centre z
  cyl(g, p, q, r[, sides, r2])        legacy gcyl / ncyl
  beam(g, p, q, w[, w2])              legacy beam
  tguard(g, yb, zf, zr)               legacy trigger housing, guard and trigger

GLB layout written by write_asset():
  Viewmodel > <Root> > geometry nodes, anchors (empty nodes) and prop rigs (nested node specs)
Scene extras carry the weapon id and integration notes; every prop and moving part carries node extras.
"""
import math
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K
import gunkit as G

Geo = K.Geo
cyl, beam = G.cyl, G.beam

# Arm convention, measured from the Kestrel rig (gun space, joint world positions):
#   wrist_R (.052,-.108,.145) -> elbow_R (.205,-.304,.545)     grip hand
#   Grip_L  (0,-.087,-.401)   -> elbow_L (-.251,-.321,.183)    support hand
RIGHT_FOREARM = np.array([.153, -.196, .400])
LEFT_FOREARM = np.array([-.251, -.234, .584])

# Viewmodel camera (src/e_render.js): persp(60deg, aspect, .02, 10), camera at the origin looking down -z.
VM_FOV = math.radians(60)
GUN_POSE = (.2, -.2, -.62, 0.0, 0.0, .75)      # modelM at the hip with no bob, recoil or reload
MELEE_POSE = (.24, -.24, -.5, .25, .15, .95)   # modelM for melee at rest (meleeT = 0)


def model_matrix(x, y, z, ry, rx, s):
    """src/b_engine.js modelM as a 4x4 row-major numpy matrix"""
    cy, sy, cx, sx = math.cos(ry), math.sin(ry), math.cos(rx), math.sin(rx)
    cols = [[cy * s, 0, -sy * s], [sy * sx * s, cx * s, cy * sx * s], [sy * cx * s, -sx * s, cy * cx * s], [x, y, z]]
    M = np.eye(4)
    for i in range(4):
        M[:3, i] = cols[i]
    return M


def box(g, x, y, z, sx, sy, sz, c=.002):
    K.cbox(g, x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2, c)


cbox = box


def tguard(P, frame, steel, yb, zf, zr):
    """legacy tguard: housing under the receiver, front post, bottom bar, rear post, trigger"""
    D = .045
    y0 = yb - .028
    box(P[frame], 0, y0, (zf + zr) / 2, .05, .03, zr - zf, .008)
    box(P[frame], 0, y0 - D, zf, .012, D + .002, .012)
    box(P[frame], 0, y0 - D - .008, (zf + zr + .03) / 2, .012, .01, zr - zf + .03)
    box(P[frame], 0, y0 - D * .75, zr + .02, .012, D * .75, .012)
    beam(P[steel], (0, y0, (zf + zr) / 2 + .01), (0, y0 - D * .6, (zf + zr) / 2 - .008), .008)


def rail_top(g, teeth, y, z0, z1):
    box(g, 0, y, (z0 + z1) / 2, .03, .012, z1 - z0, .004)
    z = z1 - .02
    while z > z0 + .01:
        box(teeth, 0, y + .012, z, .034, .007, .014, .001)
        z -= .033


def mag_box(g, length, wx, dz, curve=0.0, segs=6, plate=None):
    """a magazine hanging from y=0 down to -length, optionally curving forward (legacy curvedMag)"""
    hx, hz = wx / 2, dz / 2
    def centre(t): return np.array([0, -length * t, -curve * t * t])
    rings = []
    for i in range(segs + 1):
        t = i / segs
        c = centre(t)
        tan = np.array([0, -length, -2 * curve * t]); tan /= np.linalg.norm(tan)
        n2 = np.array([0, -tan[2], tan[1]])
        rings.append([c + np.array([u, 0, 0]) + n2 * v for u, v in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))])
    for i in range(segs):
        for k in range(4):
            k2 = (k + 1) % 4
            mid = (centre((i + .5) / segs))
            a, b, c, d = rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]
            g.quad(a, b, c, d, 1.0, (a + b + c + d) / 4 - mid)
    g.quad(*rings[0], 0.0, np.array([0, 1.0, 0]))
    end = rings[-1]
    if plate is not None:
        c = centre(1.0)
        box(plate, 0, c[1] - .012, c[2], wx + .006, .014, dz + .008, .003)
    g.quad(*end, 0.0, np.array([0, -1.0, 0]))


def elbow_for(grip, side='R', drop=0.0, out=0.0):
    """an elbow consistent with the Kestrel rig: forearm vector from the grip (palm) anchor"""
    base = RIGHT_FOREARM if side == 'R' else LEFT_FOREARM
    v = base + np.array([out * (1 if side == 'R' else -1), -drop, 0.0])
    return tuple(float(a) for a in np.asarray(grip) + v)


def quat_axis(axis, angle):
    axis = np.asarray(axis, float); axis = axis / np.linalg.norm(axis)
    s = math.sin(angle / 2)
    return [float(axis[0] * s), float(axis[1] * s), float(axis[2] * s), float(math.cos(angle / 2))]


# ------------------------------------------------------------------ GLB writer

def write_asset(dst, *, generator, weapon, root_name, mats, body, anchors, nodes=(), extras=None):
    """Write one weapon GLB.

    mats:    key -> (name, rgb, metallic, roughness[, emissive])
    body:    key -> Geo, merged into one mesh node <root_name>_Body (one primitive per material)
    anchors: name -> (x, y, z), empty nodes under the root
    nodes:   nested node specs under the root:
             {'name', 'translation'?, 'rotation'?, 'geo': {matkey: Geo}?, 'anchors': {name: xyz}?, 'children': [...]?, 'extras'?}
             geometry of a node spec is authored in that node's local space.
    """
    J = {'asset': {'version': '2.0', 'generator': generator}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    BIN = bytearray()
    mi = {}
    for key, spec in mats.items():
        name, col, met, rough = spec[:4]
        mi[key] = len(J['materials'])
        m = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': list(col) + [1.0], 'metallicFactor': met, 'roughnessFactor': rough}}
        if len(spec) > 4:
            m['emissiveFactor'] = list(spec[4])
        J['materials'].append(m)
    J['scenes'][0]['extras'] = {'weapon': weapon, 'provenance': f'original, built by {generator}', 'status': 'first-pass', **(extras or {})}

    def add(node):
        J['nodes'].append(node); return len(J['nodes']) - 1

    def mesh(name, geos):
        prims = []
        for key, g in geos.items():
            if not g.P:
                continue
            P, N, _ = g.arrays()
            prims.append({'attributes': {'POSITION': K.add_acc(J, BIN, P, 'VEC3', 34962), 'NORMAL': K.add_acc(J, BIN, N, 'VEC3', 34962)},
                          'material': mi[key], 'mode': 4})
        if not prims:
            return None
        J['meshes'].append({'name': name, 'primitives': prims})
        return len(J['meshes']) - 1

    def build(spec):
        node = {'name': spec['name']}
        if spec.get('translation') is not None:
            node['translation'] = [float(v) for v in spec['translation']]
        if spec.get('rotation') is not None:
            node['rotation'] = [float(v) for v in spec['rotation']]
        if spec.get('extras'):
            node['extras'] = spec['extras']
        idx = add(node)
        kids = []
        if spec.get('geo'):
            m = mesh(spec['name'] + 'Mesh', spec['geo'])
            if m is not None:
                kids.append(add({'name': spec['name'] + 'Mesh', 'mesh': m}))
        for aname, pos in (spec.get('anchors') or {}).items():
            kids.append(add({'name': aname, 'translation': [float(v) for v in pos]}))
        for child in spec.get('children') or ():
            kids.append(build(child))
        if kids:
            J['nodes'][idx]['children'] = kids
        return idx

    root = add({'name': 'Viewmodel'})
    gun = build({'name': root_name, 'geo': None, 'anchors': anchors,
                 'children': [{'name': root_name + '_Body', 'geo': body}] + list(nodes)})
    J['nodes'][root]['children'] = [gun]
    K.save(dst, J, BIN)
    tris = sum(J['accessors'][p['attributes']['POSITION']]['count'] // 3 for m in J['meshes'] for p in m['primitives'])
    size = len(open(dst, 'rb').read())
    print(f'{dst}: {weapon}, {tris} triangles, {size} bytes, {len(J["materials"])} materials, {len(J["nodes"])} nodes')
    return tris, size


def run(builders, argv):
    """CLI shared by the batch generators: python3 <gen>.py [OUTDIR] [weapon ids...]"""
    outdir = 'prototype/assets'
    ids = []
    for a in argv:
        if a in builders:
            ids.append(a)
        else:
            outdir = a.rstrip('/')
    for wid in ids or list(builders):
        fn, filename = builders[wid]
        fn(f'{outdir}/{filename}')
