#!/usr/bin/env python3
"""Kestrel v7 art pass, built reproducibly from v6.

  python3 tools/viewmodel/kestrel_v7.py prototype/assets/szd-kestrel-v6.glb prototype/assets/szd-kestrel-v7.glb

Only the rifle body mesh ("Upper receiver" on node RifleBody) and rifle material values change.
Hands, sleeves, skins, the magazine, sights, foregrip and every anchor node are copied untouched.

What the pass does
- Replaces the two flat-faced slate shells with chamfered versions of the same outlines, so the
  envelope, rail height and grip clearances stay where they were.
- Splits them into two materials: coated-metal receiver and moulded-polymer handguard.
- Layers a few purposeful parts where the first-person camera sees them: a side panel with four
  screws on the receiver, a slanted clamp bar on the receiver/handguard seam, a rear end cap with a
  sling socket, raised handguard panels framing the vents, a front cap, and a small original
  Kestrel wing mark.
- Bakes edge highlights and subtle wear into vertex colours (COLOR_0): chamfers read lighter,
  flat faces get gentle low-frequency variation. No textures, so download size barely changes.
"""
import json, struct, sys
import numpy as np

# ---------------------------------------------------------------- glb io
CT = {5126: ('f', 4), 5123: ('H', 2), 5125: ('I', 4), 5121: ('B', 1)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def load(p):
    b = open(p, 'rb').read(); assert b[:4] == b'glTF'
    L = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + L]); o = 20 + L
    BL = struct.unpack('<I', b[o:o + 4])[0]
    return J, bytearray(b[o + 8:o + 8 + BL])


def acc(J, BIN, i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; t, s = CT[a['componentType']]; n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', s * n)
    assert st == s * n
    return np.frombuffer(bytes(BIN[off:off + a['count'] * st]), dtype='<' + t).reshape(a['count'], n).copy()


def add_acc(J, BIN, arr, kind, target):
    while len(BIN) % 4: BIN.append(0)
    raw = arr.tobytes(); off = len(BIN); BIN += raw
    J['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw), 'target': target})
    a = {'bufferView': len(J['bufferViews']) - 1, 'componentType': 5126 if arr.dtype == np.float32 else 5125 if arr.dtype == np.uint32 else 5123,
         'count': int(arr.shape[0]) if kind != 'SCALAR' else int(arr.size), 'type': kind}
    if kind == 'VEC3' and target == 34962:
        a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    J['accessors'].append(a); return len(J['accessors']) - 1


def add_color(J, BIN, rgb):
    # normalized UNSIGNED_BYTE RGBA: a quarter of float RGB's size, 4-byte aligned per vertex
    q = np.clip(np.round(np.asarray(rgb, np.float64) * 255), 0, 255).astype(np.uint8)
    q = np.concatenate([q, np.full((len(q), 1), 255, np.uint8)], 1)
    while len(BIN) % 4: BIN.append(0)
    raw = q.tobytes(); off = len(BIN); BIN += raw
    J['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw), 'target': 34962})
    J['accessors'].append({'bufferView': len(J['bufferViews']) - 1, 'componentType': 5121, 'normalized': True,
                           'count': int(len(q)), 'type': 'VEC4'})
    return len(J['accessors']) - 1


def save(p, J, BIN):
    """write a compact GLB, dropping buffer data no accessor uses any more"""
    used = sorted({a['bufferView'] for a in J['accessors']})
    remap, out = {}, bytearray()
    for i in used:
        bv = J['bufferViews'][i]
        while len(out) % 4: out.append(0)
        o = bv.get('byteOffset', 0); seg = BIN[o:o + bv['byteLength']]
        nb = dict(bv); nb['byteOffset'] = len(out); out += seg; remap[i] = nb
    order = {old: k for k, old in enumerate(used)}
    J['bufferViews'] = [remap[i] for i in used]
    for a in J['accessors']: a['bufferView'] = order[a['bufferView']]
    while len(out) % 4: out.append(0)
    J['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(J, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    open(p, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js +
                        struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out))


# ---------------------------------------------------------------- geometry kit (flat shaded, tagged edges)
class Geo:
    def __init__(self): self.P, self.N, self.E = [], [], []  # positions, normals, edge flag per vertex

    def tri(self, a, b, c, edge=0.0, n=None):
        a, b, c = map(np.asarray, (a, b, c))
        nn = np.cross(b - a, c - a); L = np.linalg.norm(nn)
        if L < 1e-12: return
        nn = nn / L
        if n is not None and np.dot(nn, n) < 0: b, c = c, b; nn = -nn
        for v in (a, b, c): self.P.append(v); self.N.append(nn); self.E.append(edge)

    def quad(self, a, b, c, d, edge=0.0, n=None):
        self.tri(a, b, c, edge, n); self.tri(a, c, d, edge, n)

    def arrays(self):
        return np.array(self.P, np.float32), np.array(self.N, np.float32), np.array(self.E, np.float32)


def inset(poly, c):
    """offset a convex polygon (z,y) inwards by c using mitred vertex offsets"""
    poly = np.asarray(poly, float); n = len(poly); ctr = poly.mean(0); out = []
    for i in range(n):
        p0, p1, p2 = poly[i - 1], poly[i], poly[(i + 1) % n]
        def inn(a, b):
            d = b - a; nn = np.array([-d[1], d[0]]); nn /= np.linalg.norm(nn)
            return nn if np.dot(nn, ctr - a) > 0 else -nn
        n1, n2 = inn(p0, p1), inn(p1, p2); m = n1 + n2
        out.append(p1 + c * m / max(1e-6, (1 + np.dot(n1, n2))))
    return np.array(out)


def extrude(g, poly, xa, xb, c, faces=(True, True), edge=1.0):
    """prism of the (z,y) outline between x=xa..xb with chamfer c on both side faces"""
    poly = np.asarray(poly, float); n = len(poly); ins = inset(poly, c); ctr = poly.mean(0)
    P = lambda x, q: (x, q[1], q[0])
    for side, x_out, x_in, want in ((-1, xa, xa + c, faces[0]), (1, xb, xb - c, faces[1])):
        nrm = np.array([side, 0, 0.0])
        if want:
            for i in range(1, n - 1): g.tri(P(x_out, ins[0]), P(x_out, ins[i]), P(x_out, ins[i + 1]), 0.0, nrm)
        for i in range(n):  # chamfer strip
            j = (i + 1) % n; mid = (poly[i] + poly[j]) / 2; d = poly[j] - poly[i]; wn = np.array([-d[1], d[0]])
            if np.dot(wn, mid - ctr) < 0: wn = -wn
            wn = wn / np.linalg.norm(wn); cn = np.array([side, wn[1], wn[0]]); cn /= np.linalg.norm(cn)
            g.quad(P(x_out, ins[i]), P(x_out, ins[j]), P(x_in, poly[j]), P(x_in, poly[i]), edge, cn)
    for i in range(n):  # perimeter walls
        j = (i + 1) % n; mid = (poly[i] + poly[j]) / 2; d = poly[j] - poly[i]; wn = np.array([-d[1], d[0]])
        if np.dot(wn, mid - ctr) < 0: wn = -wn
        g.quad(P(xa + c, poly[i]), P(xa + c, poly[j]), P(xb - c, poly[j]), P(xb - c, poly[i]), 0.0, np.array([0, wn[1], wn[0]]))


def cbox(g, x0, x1, y0, y1, z0, z1, c, edge=1.0):
    """chamfered box: a rectangle outline in (z,y) extruded along x with all edges chamfered"""
    c = min(c, (y1 - y0) / 3, (z1 - z0) / 3, (x1 - x0) / 3)
    poly = [(z0 + c, y0), (z1 - c, y0), (z1, y0 + c), (z1, y1 - c), (z1 - c, y1), (z0 + c, y1), (z0, y1 - c), (z0, y0 + c)]
    extrude(g, poly, x0, x1, c, edge=edge)


def screw(g, x, y, z, r, h, side=-1, sides=6):
    """hex socket screw head standing out of a face whose outward normal is (side,0,0)"""
    a0 = np.pi / sides; ring = [(np.cos(a0 + k * 2 * np.pi / sides) * r, np.sin(a0 + k * 2 * np.pi / sides) * r) for k in range(sides)]
    top = x + side * h
    for k in range(sides):
        j = (k + 1) % sides
        A = (x, y + ring[k][1], z + ring[k][0]); Bv = (x, y + ring[j][1], z + ring[j][0])
        C = (top, y + ring[j][1] * .8, z + ring[j][0] * .8); D = (top, y + ring[k][1] * .8, z + ring[k][0] * .8)
        mid = np.array([0, (ring[k][1] + ring[j][1]) / 2, (ring[k][0] + ring[j][0]) / 2])
        g.quad(A, Bv, C, D, 1.0, mid + np.array([side * .02, 0, 0]))
        g.tri((top, y, z), D, C, 0.0, np.array([side, 0, 0.0]))


def bar(g, a, b, w, x0, x1, c, edge=1.0):
    """slanted bar in the (z,y) plane from a to b (points are (z,y)), width w, extruded x0..x1"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = (b - a) / np.linalg.norm(b - a); nn = np.array([-d[1], d[0]]) * w / 2
    extrude(g, [a - nn, b - nn, b + nn, a + nn], x0, x1, c, edge=edge)


# ---------------------------------------------------------------- the pass
RECEIVER = [(0.204, 0.033), (0.204, 0.088), (0.190, 0.100), (-0.272, 0.100), (-0.296, 0.064), (-0.250, 0.025), (0.190, 0.025)]
HANDGUARD = [(-0.201, 0.021), (-0.254, 0.091), (-0.646, 0.084), (-0.676, 0.056), (-0.671, 0.025), (-0.618, -0.011), (-0.253, -0.022)]


def build():
    g = {k: Geo() for k in ('receiver', 'handguard', 'panel', 'hgpanel', 'metal', 'hardware', 'marks')}
    # main shells: same outlines and widths as v6, now chamfered
    extrude(g['receiver'], RECEIVER, -0.044, 0.044, 0.0045)
    extrude(g['handguard'], HANDGUARD, -0.046, 0.046, 0.0065)
    for s in (-1, 1):
        xo = 0.044 * s
        # receiver side panel (layered over the coated shell), with four screws
        x0, x1 = sorted((xo - 0.002 * s, xo + 0.0025 * s))
        extrude(g['panel'], [(-0.165, 0.042), (0.058, 0.042), (0.066, 0.050), (0.066, 0.086), (-0.150, 0.086), (-0.180, 0.064)], x0, x1, 0.0016)
        for zz, yy in ((-0.150, 0.048), (-0.150, 0.080), (0.054, 0.048), (0.054, 0.080)):
            screw(g['hardware'], xo + 0.0025 * s, yy, zz, 0.0032, 0.0012, s)
        # seam clamp: a slanted bar following the receiver/handguard joint
        x0, x1 = sorted((0.0435 * s, 0.0495 * s))
        bar(g['metal'], (-0.204, 0.024), (-0.258, 0.094), 0.010, x0, x1, 0.0018)
        screw(g['hardware'], 0.0495 * s, 0.040, -0.214, 0.0030, 0.0012, s)
        screw(g['hardware'], 0.0495 * s, 0.078, -0.243, 0.0030, 0.0012, s)
        # handguard: raised lower panel and thin upper strip framing the vent row
        xh = 0.046 * s; x0, x1 = sorted((xh - 0.003 * s, xh + 0.003 * s))
        extrude(g['hgpanel'], [(-0.282, -0.010), (-0.598, -0.002), (-0.612, 0.010), (-0.606, 0.032), (-0.296, 0.032), (-0.272, 0.010)], x0, x1, 0.0022)
        extrude(g['hgpanel'], [(-0.282, 0.068), (-0.604, 0.066), (-0.612, 0.073), (-0.292, 0.076)], x0, x1, 0.0016)
        # original Kestrel wing mark on the receiver panel (three swept bars)
        x0, x1 = sorted((xo + 0.0024 * s, xo + 0.0032 * s))
        for k in range(3):
            bar(g['marks'], (-0.118 + k * 0.007, 0.062 - k * 0.004), (-0.094 + k * 0.005, 0.072 - k * 0.002), 0.0022, x0, x1, 0.0003, edge=0.0)
    # rear end cap with a sling socket, and the handguard front cap
    cbox(g['metal'], -0.038, 0.038, 0.036, 0.090, 0.200, 0.209, 0.0025)
    screw(g['hardware'], -0.040, 0.050, 0.180, 0.0055, 0.003, -1, 8)
    cbox(g['metal'], -0.043, 0.043, 0.020, 0.080, -0.684, -0.668, 0.004)
    return g


MAT = {  # name: (baseColor at worn edges, metallic, roughness, face/edge brightness ratio)
    'receiver': ('Coated receiver metal', [0.235, 0.270, 0.290], 0.28, 0.44, 0.66),
    'panel': ('Bead-blasted receiver panels', [0.170, 0.195, 0.208], 0.22, 0.62, 0.72),
    'handguard': ('Moulded handguard polymer', [0.052, 0.056, 0.058], 0.0, 0.70, 0.74),
    'hgpanel': ('Textured polymer panels', [0.070, 0.073, 0.072], 0.0, 0.86, 0.78),
    'metal': ('Machined gunmetal', [0.075, 0.085, 0.092], 0.70, 0.38, 0.62),
    'hardware': ('Brushed hardware', [0.40, 0.41, 0.40], 0.88, 0.30, 0.62),
    'marks': ('Subdued identification marks', [0.30, 0.31, 0.30], 0.05, 0.72, 1.0),
}
RETUNE = {  # existing materials: (baseColor, metallic, roughness)
    'Moulded charcoal polymer': ([0.040, 0.043, 0.044], 0.0, 0.74),
    'Machined gunmetal': ([0.046, 0.053, 0.058], 0.70, 0.38),
    'Brushed hardware': ([0.26, 0.27, 0.27], 0.88, 0.30),
    'Graphite recesses': ([0.012, 0.014, 0.016], 0.20, 0.62),
    'Slate ceramic finish': ([0.100, 0.120, 0.130], 0.42, 0.46),
    'Bead-blasted receiver panels': ([0.080, 0.094, 0.102], 0.36, 0.60),
}


def noise3(P, s):
    """smooth value noise per vertex, deterministic, about +-1"""
    k = np.floor(P * s); f = P * s - k; f = f * f * (3 - 2 * f); out = 0
    def h(v): return (np.sin(v[:, 0] * 127.1 + v[:, 1] * 311.7 + v[:, 2] * 74.7) * 43758.5453) % 1.0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out = out + w * h(k + np.array([dx, dy, dz]))
    return out * 2 - 1


def colours(P, E, ratio, wear=0.06):
    """face/edge brightness in vertex colours: edges 1.0, faces `ratio`, gentle variation and grime low down"""
    v = ratio + (1 - ratio) * E
    v = v * (1 + wear * noise3(P, 38) + 0.5 * wear * noise3(P, 140))
    v = v * (1 - 0.10 * np.clip((0.02 - P[:, 1]) / 0.08, 0, 1))  # a little grime toward the bottom edges
    return np.repeat(np.clip(v, 0, 1)[:, None], 3, 1).astype(np.float32)


def main(src, dst):
    J, BIN = load(src)
    mesh = next(m for m in J['meshes'] if m.get('name') == 'Upper receiver')
    names = [m['name'] for m in J['materials']]
    for nm, (bc, me, ro) in RETUNE.items():
        m = J['materials'][names.index(nm)]; pb = m['pbrMetallicRoughness']
        pb['baseColorFactor'] = bc + [1]; pb['metallicFactor'] = me; pb['roughnessFactor'] = ro
    # drop the old flat slate shells (primitive using the slate material)
    slate = names.index('Slate ceramic finish')
    mesh['primitives'] = [p for p in mesh['primitives'] if p['material'] != slate]
    # existing rifle-body primitives get edge/wear colours too (their bevels are already modelled).
    # They get their own copy of the material with a lifted base colour, so the faces keep their
    # old brightness, edges catch the light, and parts outside the body (sights, magazine) are unchanged.
    clones = {}
    for p in mesh['primitives']:
        nm = J['materials'][p['material']]['name']
        if 'Glove' in nm or 'marks' in nm.lower(): continue
        Pp = acc(J, BIN, p['attributes']['POSITION']); Nn = acc(J, BIN, p['attributes']['NORMAL'])
        e = np.clip((1 - np.abs(Nn).max(1)) / 0.22, 0, 1)
        ratio = 0.62 if ('metal' in nm.lower() or 'hardware' in nm.lower()) else 0.80
        p['attributes']['COLOR_0'] = add_color(J, BIN, colours(Pp, e, ratio))
        if p['material'] not in clones:
            m = json.loads(json.dumps(J['materials'][p['material']])); m['name'] = nm + ' (rifle body)'
            pb = m['pbrMetallicRoughness']; pb['baseColorFactor'] = [min(1, c / ratio) for c in pb.get('baseColorFactor', [1, 1, 1])[:3]] + [1]
            J['materials'].append(m); clones[p['material']] = len(J['materials']) - 1
        p['material'] = clones[p['material']]
    # new parts, each with its own material (base colour = worn-edge colour; faces are darker via COLOR_0)
    for key, geo in build().items():
        Pp, Nn, E = geo.arrays()
        nm, bc, me, ro, ratio = MAT[key]
        J['materials'].append({'name': nm + (' (v7 part)' if nm in names else ''), 'pbrMetallicRoughness': {'baseColorFactor': bc + [1], 'metallicFactor': me, 'roughnessFactor': ro}})
        mi = len(J['materials']) - 1
        idx = np.arange(len(Pp), dtype=np.uint32)
        prim = {'attributes': {'POSITION': add_acc(J, BIN, Pp, 'VEC3', 34962), 'NORMAL': add_acc(J, BIN, Nn, 'VEC3', 34962),
                               'COLOR_0': add_color(J, BIN, colours(Pp, E, ratio, 0.04 if 'polymer' in nm.lower() else 0.06))},
                'indices': add_acc(J, BIN, idx, 'SCALAR', 34963), 'material': mi}
        mesh['primitives'].append(prim)
    J['asset']['generator'] = 'Strike Zone kestrel_v7.py (from Khronos glTF Blender I/O v4.3.47 export)'
    save(dst, J, BIN)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
