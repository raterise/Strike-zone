#!/usr/bin/env python3
"""Build prototype/assets/szd-hornet-smg.glb: the Hornet SMG (weapon id 'smg') for the Three.js viewmodel preview.

  python3 tools/viewmodel/hornet_smg.py prototype/assets/szd-hornet-smg.glb

An MP5A2-style exterior for the existing Hornet game viewmodel. The asset uses the
game's gun-local coordinates and preserves its gameplay, muzzle and magazine setup.

Nodes the viewmodel probe needs: Hornet (scene extras: weapon id, flash size, magazine lengths),
Sight (rear sight: the aperture centre), SightFront (front post tip), Muzzle, and
MagazineRig (identity at rest; the probe animates it) > Magazine > MagazineBody, MagazinePlate.
The overlay poses the shared glove rigs against this model.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K
import sidearm_p9 as S

MATS = {  # key: (name, baseColor, metallic, roughness)
    'body': ('Hornet receiver', [.050, .054, .062], .55, .46),
    'poly': ('Hornet polymer furniture', [.020, .021, .024], 0.0, .78),
    'detail': ('Hornet exterior details', [.018, .018, .020], .30, .55),
    'iron': ('Hornet iron sights', [.025, .025, .028], .60, .45),
    'steel': ('Hornet steel', [.22, .23, .25], .85, .30),
    'mag': ('Hornet magazine', [.032, .033, .038], .30, .50),
    'plate': ('Hornet magazine base plate', [.025, .025, .028], .20, .60),
    'glow': ('Hornet sight dots', [.25, 1.0, .40], 0.0, .40, [.25, 1.0, .40]),
}

RAIL_Y = 0.082                      # legacy m.rail[0]: the top of the rail
IRON_H = 0.034                      # legacy IRON_H
SIGHT_Y = RAIL_Y + IRON_H           # legacy m.sightY (.116): the aiming line
SIGHT_Z = 0.14                      # legacy m.ironZ: rear aperture
FRONT = (0.0, SIGHT_Y, -0.389)      # front post in the hood, on the legacy aiming line
MUZZLE = (0.0, 0.010, -0.52)        # legacy m.muzzle
MAG_OFFSET = (0.0, -0.06, -0.16)    # legacy m.mag
MAG_LEN, MAG_LEN_EXT = 0.24, 0.36   # legacy m.mg / m.mgx lengths (straight, curve 0)
MAG_HX, MAG_HZ = 0.021, 0.030       # legacy mg width .042, depth .06


def box(g, cx, y0, cz, sx, sy, sz, c=0.002):
    """legacy box semantics: centre x/z, base y"""
    K.cbox(g, cx - sx / 2, cx + sx / 2, y0, y0 + sy, cz - sz / 2, cz + sz / 2, c)


def cyl(g, p, q, r, sides=8):
    p, q = np.asarray(p, float), np.asarray(q, float)
    d = q - p; d /= np.linalg.norm(d)
    up = np.array([0, 1, 0.0]) if abs(d[1]) < .9 else np.array([1, 0, 0.0])
    sv = np.cross(d, up); sv /= np.linalg.norm(sv); tv = np.cross(sv, d); tv /= np.linalg.norm(tv)
    ring = lambda b, k: b + (sv * np.cos(k) + tv * np.sin(k)) * r
    for i in range(sides):
        a0, a1 = (i + .5) / sides * 2 * np.pi, (i + 1.5) / sides * 2 * np.pi
        am = (i + 1) / sides * 2 * np.pi
        n = sv * np.cos(am) + tv * np.sin(am)
        g.quad(ring(p, a0), ring(q, a0), ring(q, a1), ring(p, a1), 1.0, n)
        g.tri(p, ring(p, a1), ring(p, a0), 0.0, -d)
        g.tri(q, ring(q, a0), ring(q, a1), 0.0, d)


def beam(g, p, q, w, w2=None):
    """legacy beam: square section tapering from w to w2 between p and q"""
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
        mid = (A[k] + A[j] + B[k] + B[j]) / 4 - ctr
        g.quad(A[k], A[j], B[j], B[k], 1.0, mid)
    g.quad(A[0], A[3], A[2], A[1], 0.0, -d)
    g.quad(B[0], B[1], B[2], B[3], 0.0, d)


def sight_ring(g, y, z, radius, inner, depth, sides=20):
    def point(a, r, dz):
        return (np.cos(a) * r, y + np.sin(a) * r, z + dz)
    for i in range(sides):
        a, b = 2*np.pi*i/sides, 2*np.pi*(i+1)/sides
        for dz, normal in ((-depth/2, (0,0,-1)), (depth/2, (0,0,1))):
            g.quad(point(a,radius,dz),point(b,radius,dz),point(b,inner,dz),point(a,inner,dz),0,normal)
        nx, ny = np.cos((a+b)/2), np.sin((a+b)/2)
        for r, direction in ((radius,1), (inner,-1)):
            g.quad(point(a,r,-depth/2),point(b,r,-depth/2),point(b,r,depth/2),point(a,r,depth/2),0,(direction*nx,direction*ny,0))


def poly_ring(g, y, z, radius, inner, depth, sides, phase=0.0, x=0.0):
    """a flat polygon ring in the x-y plane at z (sides=4, phase=pi/2 is a diamond; 6 a hexagon; 64 a circle)"""
    def point(a, r, dz):
        return (x + np.cos(a) * r, y + np.sin(a) * r, z + dz)
    for i in range(sides):
        a, b = phase + 2*np.pi*i/sides, phase + 2*np.pi*(i+1)/sides
        for dz, normal in ((-depth/2, (0,0,-1)), (depth/2, (0,0,1))):
            g.quad(point(a,radius,dz),point(b,radius,dz),point(b,inner,dz),point(a,inner,dz),0,normal)
        nx, ny = np.cos((a+b)/2), np.sin((a+b)/2)
        for r, direction in ((radius,1), (inner,-1)):
            g.quad(point(a,r,-depth/2),point(b,r,-depth/2),point(b,r,depth/2),point(a,r,depth/2),0,(direction*nx,direction*ny,0))


def build_parts():
    P = {k: K.Geo() for k in MATS}
    # Rounded stamped-steel upper and stepped lower housing.
    K.cbox(P['body'], -.034, .034, -.043, .081, -.242, .172, .015)
    K.cbox(P['poly'], -.032, .032, -.082, -.024, -.11, .151, .010)
    K.cbox(P['body'], -.027, .027, -.088, -.038, -.197, -.118, .006)
    for side in (-1,1):
        box(P['detail'], side*.034, .005, -.025, .004, .007, .333, .001)
        box(P['detail'], side*.033, -.062, .088, .004, .022, .027, .001)
        box(P['steel'], side*.031, -.047, .126, .005, .012, .012, .001)
    box(P['detail'], .035, .037, -.055, .004, .022, .097, .001)
    # Tapered fore-end, raised tube and short exposed muzzle silhouette.
    guard=[(-.423,.019),(-.378,.047),(-.233,.050),(-.219,.030),(-.221,-.045),(-.381,-.054),(-.420,-.026)]
    K.extrude(P['poly'], guard, -.037, .037, .009)
    cyl(P['body'], (0,.059,-.234), (0,.059,-.39), .014, 12)
    for side in (-1,1):
        box(P['detail'], side*.037, -.025, -.320, .004, .011, .146, .001)
    beam(P['steel'], (-.010,.061,-.335),(-.052,.061,-.335),.011,.009)
    cyl(P['steel'], (0,.01,-.411), MUZZLE, .016, 12)
    cyl(P['body'], (0,.01,-.487), (0,.01,-.519), .019, 12)
    # Fixed-stock profile: narrow at the receiver, fuller at the butt.
    stock=[(.163,.063),(.225,.064),(.425,.042),(.439,-.085),(.420,-.103),(.200,-.047),(.163,-.035)]
    K.extrude(P['poly'], stock, -.032, .032, .008)
    K.cbox(P['detail'], -.035,.035,-.103,.046,.417,.441,.006)
    beam(P['poly'], (0,-.077,.067), (0,-.219,.117), .052, .045)
    K.cbox(P['poly'], -.024,.024,-.13,-.119,-.067,.037,.004)
    beam(P['poly'], (0,-.074,-.069),(0,-.127,-.067),.012)
    beam(P['poly'], (0,-.083,.045),(0,-.125,.029),.012)
    beam(P['steel'], (0,-.08,-.007),(0,-.113,-.024),.008)
    # Low U-notch rear with a glow dot either side; a thin blade with one glow dot inside an open guard at the front.
    z=SIGHT_Z
    box(P['iron'],0,.076,z,.036,.010,.03,.003)                               # foot on the rail
    floor=SIGHT_Y-.004
    box(P['iron'],0,.084,z,.026,floor-.084,.008,.002)                         # notch plate below the notch
    for side in (-1,1):
        box(P['iron'],side*.0095,floor,z,.007,.010,.008,.0015)               # notch shoulders
        box(P['glow'],side*.0095,floor+.0035,z+.0045,.0035,.0035,.001,.0004)  # glow dots
    zf=FRONT[2]
    box(P['iron'],0,.050,zf,.016,.044,.016,.003)                              # front base
    for side in (-1,1):                                                      # open guard
        beam(P['iron'],(side*.006,.094,zf),(side*.0135,SIGHT_Y+.001,zf),.004,.003)
    box(P['iron'],0,.094,zf,.0042,SIGHT_Y-.004-.094,.0045,.0008)              # blade
    box(P['glow'],0,SIGHT_Y-.004,zf+.0026,.0035,.0035,.001,.0004)             # glow dot
    return P


def build_mag():
    """Curve the external game mesh while retaining the existing rig origin."""
    G = {'mag': K.Geo(), 'plate': K.Geo()}
    def curve(y):
        return -.074*(y/MAG_LEN)**2
    chamfer=.004
    profile=[(-MAG_HX+chamfer,-MAG_HZ),(MAG_HX-chamfer,-MAG_HZ),
             (MAG_HX,-MAG_HZ+chamfer),(MAG_HX,MAG_HZ-chamfer),
             (MAG_HX-chamfer,MAG_HZ),(-MAG_HX+chamfer,MAG_HZ),
             (-MAG_HX,MAG_HZ-chamfer),(-MAG_HX,-MAG_HZ+chamfer)]
    sections=[[(x,y,z+curve(y)) for x,z in profile]
              for y in (-MAG_LEN*i/12 for i in range(13))]
    for top,bottom in zip(sections,sections[1:]):
        for i,(x,z) in enumerate(profile):
            j=(i+1)%len(profile)
            x2,z2=profile[j]
            G['mag'].quad(top[i],top[j],bottom[j],bottom[i],0,(z2-z,0,x-x2))
    for section,normal in ((sections[0],(0,1,0)),(sections[-1],(0,-1,0))):
        for i in range(1,len(section)-1):
            G['mag'].tri(section[0],section[i],section[i+1],0,normal)
    box(G['plate'],0,-MAG_LEN-.004,curve(-MAG_LEN),2*MAG_HX+.004,.013,2*MAG_HZ+.004,.003)
    return G


def main(dst):
    J = {'asset': {'version': '2.0', 'generator': 'Strike Zone hornet_smg.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    BIN = bytearray()
    mi = {}
    for key, (name, col, met, rough, *emissive) in MATS.items():
        mi[key] = len(J['materials'])
        J['materials'].append({'name': name, 'pbrMetallicRoughness': {'baseColorFactor': col + [1.0], 'metallicFactor': met, 'roughnessFactor': rough}})
        if emissive:
            J['materials'][-1]['emissiveFactor'] = emissive[0]
    J['scenes'][0]['extras'] = {'weapon': 'smg', 'legacyModel': 'GUNB.smg', 'flash': [0.062, 0.062, 0.13], 'flashLead': 0.25, 'flashOverHands': True,
                                'magazine': [MAG_LEN, MAG_LEN_EXT],
                                'provenance': 'original, built by tools/viewmodel/hornet_smg.py'}
    nodes = J['nodes']

    def add(node):
        nodes.append(node); return len(nodes) - 1
    root = add({'name': 'Viewmodel', 'children': []})
    gun = add({'name': 'Hornet', 'children': []})
    nodes[root]['children'].append(gun)
    kids = nodes[gun]['children']
    parts = build_parts()
    names = {'body': 'Receiver', 'poly': 'Furniture', 'detail': 'Vents', 'iron': 'IronSights', 'steel': 'SteelParts', 'glow': 'SightGlow'}
    for key, label in names.items():
        J['meshes'].append(S.mesh_for(J, BIN, parts[key], mi[key], label))
        kids.append(add({'name': label, 'mesh': len(J['meshes']) - 1}))
    kids.append(add({'name': 'Sight', 'translation': [0.0, SIGHT_Y, SIGHT_Z]}))
    kids.append(add({'name': 'SightFront', 'translation': list(FRONT)}))
    kids.append(add({'name': 'Muzzle', 'translation': list(MUZZLE)}))
    rig = add({'name': 'MagazineRig', 'children': []})
    kids.append(rig)
    mag = add({'name': 'Magazine', 'translation': list(MAG_OFFSET), 'children': []})
    nodes[rig]['children'].append(mag)
    G = build_mag()
    for key, label in (('mag', 'MagazineBody'), ('plate', 'MagazinePlate')):
        J['meshes'].append(S.mesh_for(J, BIN, G[key], mi[key], label))
        nodes[mag]['children'].append(add({'name': label, 'mesh': len(J['meshes']) - 1}))
    K.save(dst, J, BIN)
    tris = sum(J['accessors'][p['attributes']['POSITION']]['count'] // 3 for m in J['meshes'] for p in m['primitives'])
    size = len(open(dst, 'rb').read())
    print(f'{dst}: {tris} triangles, {size} bytes, {len(J["materials"])} materials, {len(nodes)} nodes')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets/szd-hornet-smg.glb')
