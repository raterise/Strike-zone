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
    'iron': ('Hornet iron sights', [.050, .054, .060], .18, .82),
    'ironEdge': ('Hornet iron sight edges', [.105, .112, .122], .22, .70),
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


def _prism(g, outline, z0, z1, normal_hint=None):
    """a straight prism of an (x, y) outline between z0 and z1 (outline counter-clockwise seen from +z)"""
    n = len(outline)
    P0 = [np.array([x, y, z0]) for x, y in outline]
    P1 = [np.array([x, y, z1]) for x, y in outline]
    c = np.mean(outline, axis=0)
    for i in range(1, n - 1):
        g.tri(P1[0], P1[i], P1[i + 1], 0.0, np.array([0, 0, 1.0]))
        g.tri(P0[0], P0[i + 1], P0[i], 0.0, np.array([0, 0, -1.0]))
    for i in range(n):
        j = (i + 1) % n
        mid = (np.array(outline[i]) + np.array(outline[j])) / 2 - c
        g.quad(P0[i], P0[j], P1[j], P1[i], 0.0, np.array([mid[0], mid[1], 0.0]))


def _bar(face, edge, p, q, t, d, z, c):
    """a bevelled flat bar in the x-y plane from p to q: width t in the plane, depth d along z, chamfer c on the
    four long edges (drawn in the edge material so the bevels catch the light). Ends are extended by t/2 so two bars
    meeting at a right angle close into a clean square tip."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    a = q - p; L = np.linalg.norm(a); a /= L
    p = p - a * t / 2; q = q + a * t / 2
    u = np.array([-a[1], a[0]])
    sec = [(t / 2, d / 2 - c), (t / 2 - c, d / 2), (-t / 2 + c, d / 2), (-t / 2, d / 2 - c),
           (-t / 2, -d / 2 + c), (-t / 2 + c, -d / 2), (t / 2 - c, -d / 2), (t / 2, -d / 2 + c)]
    def pt(base, s):
        return np.array([base[0] + u[0] * s[0], base[1] + u[1] * s[0], z + s[1]])
    A = [pt(p, s) for s in sec]; B = [pt(q, s) for s in sec]
    for i in range(8):
        j = (i + 1) % 8
        mid = np.array([u[0] * (sec[i][0] + sec[j][0]) / 2, u[1] * (sec[i][0] + sec[j][0]) / 2, (sec[i][1] + sec[j][1]) / 2])
        (edge if i % 2 == 0 else face).quad(A[i], A[j], B[j], B[i], 1.0, mid)
    for k in range(1, 7):
        face.tri(A[0], A[k + 1], A[k], 0.0, np.array([-a[0], -a[1], 0]))
        face.tri(B[0], B[k], B[k + 1], 0.0, np.array([a[0], a[1], 0]))


def _ccw(outline):
    pts = [np.asarray(p, float) for p in outline]
    area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    return pts if area > 0 else pts[::-1]


def _inset_simple(pts, c):
    """mitred inset of a simple counter-clockwise polygon (convex or not)"""
    n, out = len(pts), []
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        def inward(a, b):
            d = (b - a) / np.linalg.norm(b - a)
            return np.array([-d[1], d[0]])                    # left of the edge is inside for a CCW polygon
        n1, n2 = inward(p0, p1), inward(p1, p2)
        m = n1 + n2
        out.append(p1 + c * m / max(.25, 1 + float(np.dot(n1, n2))))
    return out


def _earcut(pts):
    """triangulate a simple counter-clockwise polygon by ear clipping; returns index triples"""
    idx, tris = list(range(len(pts))), []
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    guard = 0
    while len(idx) > 3 and guard < 10000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            a, b, c = pts[i0], pts[i1], pts[i2]
            if cross(a, b, c) <= 1e-12:
                continue
            if any(cross(a, b, pts[j]) >= 0 and cross(b, c, pts[j]) >= 0 and cross(c, a, pts[j]) >= 0
                   for j in idx if j not in (i0, i1, i2)):
                continue
            tris.append((i0, i1, i2)); idx.pop(k); break
    tris.append(tuple(idx))
    return tris


def _bevel_prism(face, edge, outline, z0, z1, c):
    """an (x, y) outline extruded between z0 and z1 with a chamfer c all round both faces; the chamfers use the edge
    material so the part reads as one machined piece. Works for non-convex outlines."""
    P = _ccw(outline)
    I = _inset_simple(P, c)
    n = len(P)
    v = lambda p, z: np.array([p[0], p[1], z])
    for (a, b, cc) in _earcut(I):
        face.tri(v(I[a], z1), v(I[b], z1), v(I[cc], z1), 0.0, np.array([0, 0, 1.0]))
        face.tri(v(I[a], z0), v(I[cc], z0), v(I[b], z0), 0.0, np.array([0, 0, -1.0]))
    for i in range(n):
        j = (i + 1) % n
        d = P[j] - P[i]; out = np.array([d[1], -d[0], 0.0]); out /= np.linalg.norm(out)
        face.quad(v(P[i], z0 + c), v(P[j], z0 + c), v(P[j], z1 - c), v(P[i], z1 - c), 0.0, out)
        edge.quad(v(I[i], z1), v(I[j], z1), v(P[j], z1 - c), v(P[i], z1 - c), 1.0, out + np.array([0, 0, 1.0]))
        edge.quad(v(I[i], z0), v(I[j], z0), v(P[j], z0 + c), v(P[i], z0 + c), 1.0, out - np.array([0, 0, 1.0]))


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
    # Refined U-notch: a clamp on the rail; two shoulder bodies and a bridge under the notch, bevelled shoulder tops,
    # green dots set into the shoulders' rear faces. Front: a tapered tower on the handguard, a thin post, two guard
    # ears standing on the tower top, a green dot set into the post. Everything is supported.
    F, E, z, y = P['iron'], P['ironEdge'], SIGHT_Z, SIGHT_Y
    _prism(F, [(-.018, .076), (.018, .076), (.016, .0865), (-.016, .0865)], z - .012, z + .012)        # rail clamp
    cyl(E, (.018, .0805, z), (.023, .0805, z), .0040, 8)                                         # clamp screw
    for s in (-1, 1):
        _prism(F, [(s * .0125, .084), (s * .0088, .084), (s * .0088, y + .003), (s * .0125, y + .003)], z - .005, z + .005)   # upright
        _prism(F, [(s * .0125, y - .006), (s * .0045, y - .006), (s * .0045, y + .003), (s * .0125, y + .003)], z - .005, z + .005)  # shoulder
        _bar(F, E, (s * .0125, y + .003), (s * .0045, y + .003), .0015, .0105, z, .0004)            # shoulder edge
        box(P['glow'], s * .0085, y - .0025, z + .005, .0030, .0030, .0008, .0002)                # set-in dot
    _prism(F, [(-.0045, y - .013), (.0045, y - .013), (.0045, y - .006), (-.0045, y - .006)], z - .005, z + .005)   # bridge
    zf = FRONT[2]
    _prism(F, [(-.012, .048), (.012, .048), (.009, y - .018), (-.009, y - .018)], zf - .008, zf + .008)        # tower
    _prism(F, [(-.002, y - .0185), (.002, y - .0185), (.0016, y), (-.0016, y)], zf - .0025, zf + .0025)       # post
    for s in (-1, 1):
        _prism(F, [(s * .0045, y - .0185), (s * .0088, y - .0185), (s * .0088, y - .003), (s * .0062, y + .002)], zf - .0045, zf + .0045)
    box(P['glow'], 0, y - .0050, zf + .0025, .0024, .0034, .0008, .0002)                       # set-in dot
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
    names = {'body': 'Receiver', 'poly': 'Furniture', 'detail': 'Vents', 'iron': 'IronSights', 'ironEdge': 'IronSightEdges', 'steel': 'SteelParts', 'glow': 'SightGlow'}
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
