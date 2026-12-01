#!/usr/bin/env python3
"""Build prototype/assets/szd-sidearm-p9.glb: the default sidearm (weapon id 'pis', SIDEARM P9) for the
Three.js viewmodel preview.

  python3 tools/viewmodel/sidearm_p9.py prototype/assets/szd-sidearm-p9.glb

Original 1911-inspired art in the legacy model's gun-local space (metres, -z forward, y up).
The grip, sights, muzzle and magazine placement retain the prototype's alignment.

Nodes the viewmodel probe needs: Sidearm (extras: weapon id and flash size), Sight (rear sight top),
SightFront (front sight top), Muzzle, MagazineRig (identity at rest; the probe animates it) with Magazine.
No gloves or arms are included.
"""
import sys, math
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K

MATS = {  # key: (name, baseColor, metallic, roughness)
    'slide': ('P9 blued steel slide', [.056, .066, .082], .66, .39),
    'frame': ('P9 satin gunmetal frame', [.094, .100, .106], .56, .52),
    'grip': ('P9 dark grip core', [.035, .031, .029], 0.0, .78),
    'panel': ('P9 walnut grip panels', [.135, .055, .022], 0.0, .74),
    'detail': ('Sidearm sights and serrations', [.022, .022, .025], .30, .55),
    'steel': ('Sidearm trigger steel', [.36, .37, .38], .85, .30),
    'mag': ('Sidearm magazine', [.075, .077, .082], .25, .52),
    'plate': ('Sidearm magazine base plate', [.030, .030, .034], .20, .60),
}

SIGHT_TOP = 0.062          # sight blocks span y .05 .. .062 on the slide
MUZZLE = (0.0, 0.025, -0.160)
MAG_OFFSET = (0.0, -0.03, 0.07)   # legacy m.mag
MAG_TILT = -0.22                  # legacy magTilt rotation about x (radians)


def build_parts():
    P = {k: K.Geo() for k in MATS}
    # slide: x +-.022, y 0..0.05, z -.15..+.07
    K.cbox(P['slide'], -.022, .022, 0.0, 0.05, -.150, .070, .0045)
    # Rear cocking serrations and a fine side seam read from both camera angles.
    for x0, x1 in ((-.023, -.0219), (.0219, .023)):
        for k in range(6):
            z = .056 - k * .0075
            K.cbox(P['detail'], x0, x1, .009, .041, z-.0014, z+.0014, .0002)
        K.cbox(P['detail'], x0, x1, .002, .005, -.136, .066, .0002)
    # barrel stub at the muzzle
    K.cbox(P['steel'], -.009, .009, .016, .034, -.162, -.150, .003)
    # frame: x +-.02, y -.025..+.005, z -.14..+.06
    K.cbox(P['frame'], -.020, .020, -.025, .005, -.140, .060, .006)
    # grip: slanted prism, top (z .028..0.072 at y -.02) to bottom (z .058..0.102 at y -.15), x +-.023
    poly = [(.028, -.020), (.072, -.020), (.102, -.150), (.058, -.150)]
    K.extrude(P['grip'], poly, -.023, .023, .005)
    panel = [(.036,-.031),(.066,-.031),(.090,-.136),(.061,-.141)]
    for x0, x1 in ((-.026,-.022),(.022,.026)):
        K.extrude(P['panel'], panel, x0, x1, .002)
        for y,z in ((-.051,.058),(-.121,.075)):
            K.cbox(P['detail'], x0-.0005, x1+.0005, y-.002,y+.002,z-.003,z+.003,.0004)
    # Small hammer and rear tang set the sidearm's profile below the sight line.
    K.bar(P['detail'], (.068,.008), (.093,.030), .014, -.007, .007, .002)
    K.cbox(P['frame'], -.013,.013,-.016,.002,.066,.088,.003)
    # trigger guard: lower bar and front bar
    K.cbox(P['frame'], -.005, .005, -.072, -.064, -.070, .000, .0015)
    K.cbox(P['frame'], -.005, .005, -.072, -.022, -.075, -.065, .0015)
    # trigger
    K.bar(P['steel'], (-.010, -.025), (-.020, -.055), .008, -.004, .004, .0015)
    # sights, on top of the slide
    K.cbox(P['detail'], -.003, .003, .050, SIGHT_TOP, -.144, -.136, .0008)    # front post
    K.cbox(P['detail'], -.010, .010, .050, SIGHT_TOP, .046, .054, .0008)      # rear block
    return P


def build_mag():
    """magazine in its own space: hangs down from the origin; legacy curvedMag(len .15, curve 0, wx .034, dz .048)"""
    G = {'mag': K.Geo(), 'plate': K.Geo()}
    K.cbox(G['mag'], -.017, .017, -.150, 0.0, -.024, .024, .004)
    K.cbox(G['plate'], -.019, .019, -.160, -.150, -.027, .027, .003)
    return G


def mesh_for(J, BIN, geo, mat_index, name):
    P, N, _ = geo.arrays()
    return {'name': name, 'primitives': [{'attributes': {'POSITION': K.add_acc(J, BIN, P, 'VEC3', 34962),
                                                         'NORMAL': K.add_acc(J, BIN, N, 'VEC3', 34962)},
                                         'material': mat_index, 'mode': 4}]}


def main(dst):
    J = {'asset': {'version': '2.0', 'generator': 'Strike Zone sidearm_p9.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    BIN = bytearray()
    mi = {}
    for key, (name, col, met, rough) in MATS.items():
        mi[key] = len(J['materials'])
        J['materials'].append({'name': name, 'pbrMetallicRoughness': {'baseColorFactor': col + [1.0], 'metallicFactor': met, 'roughnessFactor': rough}})
    J['scenes'][0]['extras'] = {'weapon': 'pis', 'legacyModel': 'GUNB.pis', 'flash': [0.034, 0.034, 0.056], 'provenance': 'original, built by tools/viewmodel/sidearm_p9.py'}

    nodes = J['nodes']
    def add(node):
        nodes.append(node); return len(nodes) - 1
    root = add({'name': 'Viewmodel', 'children': []})
    side = add({'name': 'Sidearm', 'children': []})
    nodes[root]['children'].append(side)
    kids = nodes[side]['children']

    parts = build_parts()
    names = {'slide': 'Slide', 'frame': 'Frame', 'grip': 'Grip', 'panel': 'GripPanels', 'detail': 'Sights', 'steel': 'SteelDetails'}
    for key, label in names.items():
        J['meshes'].append(mesh_for(J, BIN, parts[key], mi[key], label))
        kids.append(add({'name': label, 'mesh': len(J['meshes']) - 1}))
    kids.append(add({'name': 'Sight', 'translation': [0.0, SIGHT_TOP, .050]}))
    kids.append(add({'name': 'SightFront', 'translation': [0.0, SIGHT_TOP, -.140]}))
    kids.append(add({'name': 'Muzzle', 'translation': list(MUZZLE)}))

    # magazine: rig (identity at rest, animated by the probe) > Magazine (legacy offset and tilt) > body + base plate
    rig = add({'name': 'MagazineRig', 'children': []})
    kids.append(rig)
    s, c = math.sin(MAG_TILT / 2), math.cos(MAG_TILT / 2)
    mag = add({'name': 'Magazine', 'translation': list(MAG_OFFSET), 'rotation': [s, 0.0, 0.0, c], 'children': []})
    nodes[rig]['children'].append(mag)
    for key, label in (('mag', 'MagazineBody'), ('plate', 'MagazinePlate')):
        g = build_mag()[key]
        J['meshes'].append(mesh_for(J, BIN, g, mi[key], label))
        nodes[mag]['children'].append(add({'name': label, 'mesh': len(J['meshes']) - 1}))
    K.save(dst, J, BIN)
    tris = sum(J['accessors'][p['attributes']['POSITION']]['count'] // 3 for m in J['meshes'] for p in m['primitives'])
    print(f'{dst}: {tris} triangles, {len(open(dst, "rb").read())} bytes, {len(J["materials"])} materials, {len(J["nodes"])} nodes')


if __name__ == '__main__':
    main(sys.argv[1])
