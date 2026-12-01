"""Shared helpers for the scoped-rifle viewmodel generators (longshot_dmr.py, vector_marksman.py, halberd_50.py).

All guns are authored in the legacy gun-local space (metres, -z forward, y up) so the existing ADS, magazine and
hand maths register with them. Positions follow the legacy conventions of src/d10_guns.js:
  box(...)  centre x / centre z / base y        (here: box)
  cbox(...) the same, with chamfered edges      (here: box too, via kestrel_v7.cbox)
"""
import math
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K


def box(g, cx, y0, cz, sx, sy, sz, c=0.002):
    """legacy box semantics: centre x/z, base y"""
    K.cbox(g, cx - sx / 2, cx + sx / 2, y0, y0 + sy, cz - sz / 2, cz + sz / 2, c)


def cyl(g, p, q, r, sides=10, r2=None):
    """cylinder (or cone) from p to q"""
    p, q = np.asarray(p, float), np.asarray(q, float)
    r2 = r if r2 is None else r2
    d = q - p; d /= np.linalg.norm(d)
    up = np.array([0, 1, 0.0]) if abs(d[1]) < .9 else np.array([1, 0, 0.0])
    sv = np.cross(d, up); sv /= np.linalg.norm(sv); tv = np.cross(sv, d); tv /= np.linalg.norm(tv)
    ring = lambda b, k, rr: b + (sv * np.cos(k) + tv * np.sin(k)) * rr
    for i in range(sides):
        a0, a1 = (i + .5) / sides * 2 * np.pi, (i + 1.5) / sides * 2 * np.pi
        am = (i + 1) / sides * 2 * np.pi
        n = sv * np.cos(am) + tv * np.sin(am)
        g.quad(ring(p, a0, r), ring(q, a0, r2), ring(q, a1, r2), ring(p, a1, r), 1.0, n)
        g.tri(p, ring(p, a1, r), ring(p, a0, r), 0.0, -d)
        g.tri(q, ring(q, a0, r2), ring(q, a1, r2), 0.0, d)


def beam(g, p, q, w, w2=None):
    """square-section prism tapering from w to w2 between p and q (legacy beam)"""
    p, q = np.asarray(p, float), np.asarray(q, float)
    d = q - p; d /= np.linalg.norm(d)
    up = np.array([0, 1, 0.0]) if abs(d[1]) < .9 else np.array([1, 0, 0.0])
    sv = np.cross(d, up); sv /= np.linalg.norm(sv); tv = np.cross(sv, d); tv /= np.linalg.norm(tv)
    h1, h2 = w / 2, (w if w2 is None else w2) / 2
    corners = lambda b, h: [b + sv * h * i + tv * h * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    A, B = corners(p, h1), corners(q, h2)
    ctr = (p + q) / 2
    for k in range(4):
        j = (k + 1) % 4
        g.quad(A[k], A[j], B[j], B[k], 1.0, (A[k] + A[j] + B[j] + B[k]) / 4 - ctr)
    g.quad(A[0], A[3], A[2], A[1], 0.0, -d)
    g.quad(B[0], B[1], B[2], B[3], 0.0, d)


def trigger_guard(P, key_frame, key_steel, yb, zf, zr, steel_key=None):
    """legacy tguard: a block under the receiver, front post, bottom bar, rear post and a steel trigger"""
    D = .045
    y0 = yb - .028
    K.cbox(P[key_frame], -.025, .025, y0, y0 + .03, zf, zr, .008)
    box(P[key_frame], 0, y0 - D, zf, .012, D + .002, .012, .002)
    box(P[key_frame], 0, y0 - D - .008, (zf + zr) / 2 + .015, .012, .01, zr - zf + .03, .002)
    box(P[key_frame], 0, y0 - D * .75, zr + .02, .012, D * .75, .012, .002)
    beam(P[steel_key or key_steel], (0, y0, (zf + zr) / 2 + .01), (0, y0 - D * .6, (zf + zr) / 2 - .008), .008)


def mesh_for(J, BIN, geo, mat_index, name):
    P, N, _ = geo.arrays()
    return {'name': name, 'primitives': [{'attributes': {'POSITION': K.add_acc(J, BIN, P, 'VEC3', 34962),
                                                         'NORMAL': K.add_acc(J, BIN, N, 'VEC3', 34962)},
                                         'material': mat_index, 'mode': 4}]}


def write_gun(dst, *, generator, root_name, weapon, legacy_model, mats, parts, part_names, anchors, mag_geos,
              mag_offset, mag_lengths, flash, flash_lead=0.5, flash_over_hands=False, extras=None, mag_tilt=0.0):
    """Assemble and save the GLB.

    mats:       key -> (name, baseColor rgb, metallic, roughness[, emissive rgb])
    parts:      key -> Geo        part_names: key -> node name (the geometry nodes under root_name)
    anchors:    {'Sight': (x,y,z), 'SightFront': ..., 'Muzzle': ...}
    mag_geos:   {'mag': Geo, 'plate': Geo} hanging down from the Magazine node origin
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
    scene_extras = {'weapon': weapon, 'legacyModel': legacy_model, 'flash': list(flash), 'flashLead': flash_lead,
                    'magazine': list(mag_lengths), 'provenance': f'original, built by {generator}'}
    if flash_over_hands:
        scene_extras['flashOverHands'] = True
    scene_extras.update(extras or {})
    J['scenes'][0]['extras'] = scene_extras
    nodes = J['nodes']

    def add(node):
        nodes.append(node); return len(nodes) - 1
    root = add({'name': 'Viewmodel', 'children': []})
    gun = add({'name': root_name, 'children': []})
    nodes[root]['children'].append(gun)
    kids = nodes[gun]['children']
    for key, label in part_names.items():
        J['meshes'].append(mesh_for(J, BIN, parts[key], mi[key], label))
        kids.append(add({'name': label, 'mesh': len(J['meshes']) - 1}))
    for name, pos in anchors.items():
        kids.append(add({'name': name, 'translation': [float(v) for v in pos]}))
    rig = add({'name': 'MagazineRig', 'children': []})
    kids.append(rig)
    mag = {'name': 'Magazine', 'translation': list(mag_offset), 'children': []}
    if mag_tilt:
        mag['rotation'] = [math.sin(mag_tilt / 2), 0.0, 0.0, math.cos(mag_tilt / 2)]
    mag = add(mag)
    nodes[rig]['children'].append(mag)
    for key, label in (('mag', 'MagazineBody'), ('plate', 'MagazinePlate')):
        J['meshes'].append(mesh_for(J, BIN, mag_geos[key], mi[key], label))
        nodes[mag]['children'].append(add({'name': label, 'mesh': len(J['meshes']) - 1}))
    K.save(dst, J, BIN)
    tris = sum(J['accessors'][p['attributes']['POSITION']]['count'] // 3 for m in J['meshes'] for p in m['primitives'])
    size = len(open(dst, 'rb').read())
    print(f'{dst}: {tris} triangles, {size} bytes, {len(J["materials"])} materials, {len(nodes)} nodes')
    return tris, size
