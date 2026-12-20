"""Low-profile iron sights for the Stinger (P90 donor), three realistic variants, built in donor units
(x right, y forward to the muzzle, z up; 1 unit ~ 28 mm). Every part is bevelled like machined metal.

  'A' fixed A2-style      'B' HK drum diopter      'C' flip-up (MBUS-style)
build(variant) -> (mesh, rear aim point, front aim point)
"""
import math, bmesh, bpy, mathutils

RAIL_Z, RAIL_HALF = 3.045, .34
REAR_Y, FRONT_Y = 2.15, 7.15
H = .9                       # aiming line ~25 mm above the rail
C_Z = RAIL_Z + H
AIM_Z = C_Z - 1.8 / 28.0   # the 'P' pair aims 1.8 mm lower than C_Z: the rear ring sits down in the U-cut
MM = 1 / 28.0                # one millimetre in donor units
V = mathutils.Vector


class Part:
    """One bmesh per part so each can be bevelled on its own, then merged."""
    def __init__(self): self.bm = bmesh.new()

    def finish(self, out, bevel=.45 * MM, segments=2, smooth_angle=35):
        bm = self.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel:
            sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(smooth_angle)]
            if sharp:
                bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=segments, profile=.5, affect='EDGES', clamp_overlap=True)
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
        out.append(me)


def _poly_extrude(bm, pts, axis, a0, a1):
    """Extrude a closed 2D outline. axis 'y': pts are (x, z) extruded over y in [a0, a1]; axis 'x': pts are (y, z) over x."""
    mk = (lambda p, a: V((p[0], a, p[1]))) if axis == 'y' else (lambda p, a: V((a, p[0], p[1])))
    A = [bm.verts.new(mk(p, a0)) for p in pts]; B = [bm.verts.new(mk(p, a1)) for p in pts]
    bm.faces.new(A[::-1]); bm.faces.new(B)
    for i in range(len(pts)):
        j = (i + 1) % len(pts); bm.faces.new((A[i], A[j], B[j], B[i]))


def box(p, x0, x1, y0, y1, z0, z1):
    _poly_extrude(p.bm, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 'y', y0, y1)


def rounded_rect(x0, x1, z0, z1, r, seg=5):
    pts = []
    for cx, cz, a0 in ((x1 - r, z0 + r, -90), (x1 - r, z1 - r, 0), (x0 + r, z1 - r, 90), (x0 + r, z0 + r, 180)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg); pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def cyl(p, c, r, length, axis='y', seg=24, r2=None):
    res = bmesh.ops.create_cone(p.bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=length)
    rot = {'y': mathutils.Matrix.Rotation(-math.pi / 2, 4, 'X'), 'x': mathutils.Matrix.Rotation(math.pi / 2, 4, 'Y'), 'z': mathutils.Matrix.Identity(4)}[axis]
    for v in res['verts']: v.co = rot @ v.co + V(c)
    return res['verts']


def knurled(p, c, r, length, axis='x', ridges=28, depth=.35 * MM):
    vs = cyl(p, c, r, length, axis, seg=ridges * 2)
    cc = V(c); ax = {'x': V((1, 0, 0)), 'y': V((0, 1, 0)), 'z': V((0, 0, 1))}[axis]
    u = V((0, 1, 0)) if axis == 'x' else V((1, 0, 0)); w = ax.cross(u)
    for v in vs:
        d = v.co - cc; radial = d - ax * d.dot(ax)
        if radial.length < 1e-6: continue
        k = round(math.atan2(radial.dot(w), radial.dot(u)) / (math.pi / ridges))
        if k % 2: v.co = cc + ax * d.dot(ax) + radial.normalized() * (radial.length - depth)


def bored_disc(p, c, r_out, r_in, depth, seg=40):
    """Disc facing along y with a hole through it (aperture)."""
    bm = p.bm; cx, cy, cz = c; ts = [2 * math.pi * i / seg for i in range(seg)]
    L = []
    for yy in (cy - depth / 2, cy + depth / 2):
        L.append([bm.verts.new((cx + r_out * math.cos(t), yy, cz + r_out * math.sin(t))) for t in ts])
        L.append([bm.verts.new((cx + r_in * math.cos(t), yy, cz + r_in * math.sin(t))) for t in ts])
    fo, fi, bo, bi = L
    for i in range(seg):
        j = (i + 1) % seg
        for q in ((fo[j], fo[i], fi[i], fi[j]), (bo[i], bo[j], bi[j], bi[i]), (fo[i], fo[j], bo[j], bo[i]), (fi[j], fi[i], bi[i], bi[j])):
            bm.faces.new(q)


def clamp(parts, yc, length, h=.15):
    """Picatinny clamp: chamfered base, a jaw on each side reaching under the rail, cross bolt with knurled nut."""
    p = Part(); w = RAIL_HALF + 2.2 * MM
    _poly_extrude(p.bm, [(-w, RAIL_Z), (w, RAIL_Z), (w, RAIL_Z + h - 1 * MM), (w - 1.2 * MM, RAIL_Z + h), (-w + 1.2 * MM, RAIL_Z + h), (-w, RAIL_Z + h - 1 * MM)],
                  'y', yc - length / 2, yc + length / 2)
    p.finish(parts)
    for s in (-1, 1):
        j = Part(); xo, xi, xr = s * w, s * (RAIL_HALF - 1.2 * MM), s * (RAIL_HALF + .6 * MM)
        pts = [(xo, RAIL_Z + .02), (xo, RAIL_Z - .26), (xi, RAIL_Z - .26), (xi, RAIL_Z - .2), (xr, RAIL_Z - .2), (xr, RAIL_Z + .02)]
        if s < 0: pts = pts[::-1]
        _poly_extrude(j.bm, pts, 'y', yc - length / 2 + 1 * MM, yc + length / 2 - 1 * MM); j.finish(parts)
    b = Part(); cyl(b, (0, yc, RAIL_Z - .13), 1.6 * MM, 2 * w + 4 * MM, 'x', 12); b.finish(parts, bevel=0)
    n = Part(); knurled(n, (w + 2.2 * MM, yc, RAIL_Z - .13), 4.2 * MM, 3.5 * MM, 'x', 20); n.finish(parts, bevel=.25 * MM)
    hx = Part(); cyl(hx, (-w - 1.4 * MM, yc, RAIL_Z - .13), 3 * MM, 2.2 * MM, 'x', 6); hx.finish(parts, bevel=.2 * MM)


def side_profile(parts, s, x_in, x_out, prof, bevel=.5 * MM):
    """A plate seen from the side ((y, z) outline) between |x| = x_in and x_out on side s."""
    c = Part(); _poly_extrude(c.bm, prof, 'x', min(s * x_in, s * x_out), max(s * x_in, s * x_out)); c.finish(parts, bevel=bevel)


def rear_profile(parts, prof, y0, y1, bevel=.45 * MM):
    """A plate seen from behind ((x, z) outline) between y0 and y1."""
    c = Part(); _poly_extrude(c.bm, prof, 'y', y0, y1); c.finish(parts, bevel=bevel)


def arc_ring(p, c, r_out, r_in, depth, a0, a1, seg=40):
    """Solid ring segment facing along y from angle a0 to a1 (radians, 0 = +x, counter-clockwise), capped ends."""
    bm = p.bm; cx, cy, cz = c; ts = [a0 + (a1 - a0) * i / seg for i in range(seg + 1)]
    L = []
    for yy in (cy - depth / 2, cy + depth / 2):
        L.append([bm.verts.new((cx + r_out * math.cos(t), yy, cz + r_out * math.sin(t))) for t in ts])
        L.append([bm.verts.new((cx + r_in * math.cos(t), yy, cz + r_in * math.sin(t))) for t in ts])
    fo, fi, bo, bi = L
    for i in range(seg):
        j = i + 1
        for q in ((fo[j], fo[i], fi[i], fi[j]), (bo[i], bo[j], bi[j], bi[i]), (fo[i], fo[j], bo[j], bo[i]), (fi[j], fi[i], bi[i], bi[j])):
            bm.faces.new(q)
    bm.faces.new((fo[0], fi[0], bi[0], bo[0])); bm.faces.new((fo[-1], bo[-1], bi[-1], fi[-1]))


def photo_clamp(parts, yc, length):
    """Clamp as in the reference: low block over the rail, jaws, a big ribbed thumb knob on the right, small knob and hex on the left."""
    p = Part(); w = RAIL_HALF + 2.4 * MM; top = RAIL_Z + 6 * MM
    _poly_extrude(p.bm, [(-w, RAIL_Z - 3 * MM), (w, RAIL_Z - 3 * MM), (w, top - 1.2 * MM), (w - 1.2 * MM, top), (-w + 1.2 * MM, top), (-w, top - 1.2 * MM)],
                  'y', yc - length / 2, yc + length / 2)
    p.finish(parts)
    for s in (-1, 1):
        j = Part(); xo, xi, xr = s * w, s * (RAIL_HALF - 1.2 * MM), s * (RAIL_HALF + .6 * MM)
        pts = [(xo, RAIL_Z - 2 * MM), (xo, RAIL_Z - .26), (xi, RAIL_Z - .26), (xi, RAIL_Z - .2), (xr, RAIL_Z - .2), (xr, RAIL_Z - 2 * MM)]
        _poly_extrude(j.bm, pts if s > 0 else pts[::-1], 'y', yc - length / 2 + .8 * MM, yc + length / 2 - .8 * MM); j.finish(parts)
    zk = RAIL_Z - 2.5 * MM
    k = Part(); knurled(k, (w + 3.2 * MM, yc, zk), 7.5 * MM, 5.5 * MM, 'x', 30, depth=.45 * MM); k.finish(parts, bevel=.4 * MM)
    cap = Part(); cyl(cap, (w + 6.2 * MM, yc, zk), 4.5 * MM, 1 * MM, 'x', 24); cap.finish(parts, bevel=.3 * MM)
    st = Part(); cyl(st, (-w - 2.2 * MM, yc, zk), 3.6 * MM, 4.4 * MM, 'x', 20); st.finish(parts, bevel=.4 * MM)
    hx = Part(); cyl(hx, (-w - 5.2 * MM, yc, zk), 2.6 * MM, 2 * MM, 'x', 6); hx.finish(parts, bevel=.2 * MM)
    return top


def build(variant, name='Irons_mesh'):
    parts, dark = [], []
    base = RAIL_Z + .15
    if variant == 'A':           # ---- fixed A2-style ----
        clamp(parts, REAR_Y, 22 * MM)
        for s in (-1, 1):        # tapered protective ears, rounded tops, leaning slightly in
            prof = [(s * 9.5 * MM, base), (s * 6.5 * MM, base), (s * 6.0 * MM, C_Z + 4 * MM), (s * 6.6 * MM, C_Z + 6 * MM), (s * 8.0 * MM, C_Z + 6.5 * MM), (s * 8.9 * MM, C_Z + 5 * MM)]
            rear_profile(parts, prof if s > 0 else prof[::-1], REAR_Y - 6 * MM, REAR_Y + 6 * MM, .5 * MM)
        w = Part(); box(w, -3 * MM, 3 * MM, REAR_Y - 1.2 * MM, REAR_Y + 1.2 * MM, base, C_Z - 3.5 * MM); w.finish(parts, bevel=.3 * MM)
        d = Part(); bored_disc(d, (0, REAR_Y, C_Z), 5.0 * MM, 1.6 * MM, 2.4 * MM); d.finish(parts, bevel=.25 * MM, smooth_angle=50)
        k = Part(); knurled(k, (11.5 * MM, REAR_Y, base + 4 * MM), 4.5 * MM, 4 * MM, 'x', 24); k.finish(parts, bevel=.25 * MM)
        clamp(parts, FRONT_Y, 18 * MM)
        rear_profile(parts, [(-7 * MM, base), (7 * MM, base), (5 * MM, base + 6 * MM), (-5 * MM, base + 6 * MM)], FRONT_Y - 7 * MM, FRONT_Y + 7 * MM)
        for s in (-1, 1):        # A-frame ears
            prof = [(s * 7 * MM, base + 5 * MM), (s * 3.6 * MM, base + 5 * MM), (s * 4.2 * MM, C_Z + 3 * MM), (s * 5.4 * MM, C_Z + 4.5 * MM), (s * 6.4 * MM, C_Z + 3.5 * MM)]
            rear_profile(parts, prof if s > 0 else prof[::-1], FRONT_Y - 3 * MM, FRONT_Y + 3 * MM, .4 * MM)
        rear_profile(parts, [(-1.1 * MM, base + 5 * MM), (1.1 * MM, base + 5 * MM), (.85 * MM, C_Z), (-.85 * MM, C_Z)], FRONT_Y - 1 * MM, FRONT_Y + 1 * MM, .15 * MM)
        pl = Part(); cyl(pl, (5.2 * MM, FRONT_Y - 4 * MM, base + 3 * MM), 1.3 * MM, 3 * MM, 'x', 12); pl.finish(parts, bevel=.2 * MM)
    elif variant == 'B':         # ---- HK drum diopter ----
        clamp(parts, REAR_Y, 26 * MM)
        for s in (-1, 1):        # cheek plates holding the drum
            side_profile(parts, s, 9.5 * MM, 12 * MM, [(REAR_Y - 11 * MM, base), (REAR_Y + 11 * MM, base), (REAR_Y + 8 * MM, C_Z + 2 * MM), (REAR_Y + 4 * MM, C_Z + 7.5 * MM),
                                                       (REAR_Y - 4 * MM, C_Z + 7.5 * MM), (REAR_Y - 8 * MM, C_Z + 2 * MM)])
            sc = Part(); cyl(sc, (s * 12.5 * MM, REAR_Y, C_Z), 2.2 * MM, 1 * MM, 'x', 16); sc.finish(parts, bevel=.15 * MM)
        dr = Part(); knurled(dr, (0, REAR_Y, C_Z), 8.5 * MM, 18 * MM, 'x', 36, depth=.3 * MM); dr.finish(parts, bevel=.3 * MM, smooth_angle=60)
        # the rear-facing aperture: a raised bored boss on the drum, on the aiming line; other apertures as dark recesses
        bo = Part(); bored_disc(bo, (0, REAR_Y - 8.4 * MM, C_Z), 3.0 * MM, 1.0 * MM, 1.2 * MM); bo.finish(parts, bevel=.15 * MM, smooth_angle=60)
        rc = Part()
        cyl(rc, (0, REAR_Y, C_Z + 8.55 * MM), 1.6 * MM, .3 * MM, 'z', 20); cyl(rc, (0, REAR_Y + 8.55 * MM, C_Z), 2.2 * MM, .3 * MM, 'y', 20)
        rc.finish(dark, bevel=0)
        sp = Part(); box(sp, -6 * MM, 6 * MM, REAR_Y + 8 * MM, REAR_Y + 10 * MM, base, base + 6 * MM); sp.finish(parts)
        clamp(parts, FRONT_Y, 20 * MM)
        rear_profile(parts, [(-6.5 * MM, base), (6.5 * MM, base), (4.5 * MM, C_Z - 10 * MM), (-4.5 * MM, C_Z - 10 * MM)], FRONT_Y - 7 * MM, FRONT_Y + 7 * MM)
        g = Part(); bored_disc(g, (0, FRONT_Y, C_Z - 1 * MM), 10.5 * MM, 9.0 * MM, 11 * MM, 56); g.finish(parts, bevel=.35 * MM, smooth_angle=60)
        rear_profile(parts, [(-1.0 * MM, C_Z - 10 * MM), (1.0 * MM, C_Z - 10 * MM), (.75 * MM, C_Z), (-.75 * MM, C_Z)], FRONT_Y - .9 * MM, FRONT_Y + .9 * MM, .12 * MM)
    elif variant == 'P':         # ---- the reference photo: metal flip-up pair, deployed ----
        top = photo_clamp(parts, REAR_Y, 26 * MM)
        hinge = Part(); box(hinge, -6.6 * MM, 6.6 * MM, REAR_Y - 3 * MM, REAR_Y + 4 * MM, top - .5 * MM, top + 3 * MM); hinge.finish(parts, bevel=.6 * MM)
        hp = Part(); cyl(hp, (0, REAR_Y + 2.4 * MM, top + 1.8 * MM), 1.2 * MM, 15.5 * MM, 'x', 12); hp.finish(parts, bevel=.15 * MM)
        # frame seen from behind: two rounded ears with a U cut between them, cradling the aperture disc
        ear = lambda s: [(s * 7.6 * MM, top + 1 * MM), (s * 8.2 * MM, C_Z - 7 * MM), (s * 8.0 * MM, C_Z - 3 * MM), (s * 7.3 * MM, C_Z),
                         (s * 6.2 * MM, C_Z + 1.0 * MM), (s * 5.1 * MM, C_Z + .5 * MM), (s * 4.6 * MM, C_Z - 1.4 * MM)]
        notch = [(4.4 * MM * math.cos(t), C_Z - 1.0 * MM + 4.4 * MM * math.sin(t)) for t in [math.radians(a) for a in range(-165, -14, 15)]]
        outline = ear(-1) + [(-4.3 * MM, C_Z - 3.5 * MM)] + notch + [(4.3 * MM, C_Z - 3.5 * MM)] + ear(1)[::-1]
        fr = Part(); _poly_extrude(fr.bm, outline, 'y', REAR_Y - 1.8 * MM, REAR_Y + 1.8 * MM); fr.finish(parts, bevel=.35 * MM)
        # aperture disc standing a touch proud of the ears (2.4 mm hole), on a short neck
        nk = Part(); box(nk, -1.6 * MM, 1.6 * MM, REAR_Y - .9 * MM, REAR_Y + .9 * MM, AIM_Z - 5.5 * MM, AIM_Z - 1.8 * MM); nk.finish(parts, bevel=.3 * MM)
        d = Part(); bored_disc(d, (0, REAR_Y - .3 * MM, AIM_Z), 2.2 * MM, 1.2 * MM, 1.0 * MM); d.finish(parts, bevel=.3 * MM, smooth_angle=50)   # aperture centre exactly on the aiming line
        wd = Part(); knurled(wd, (9.6 * MM, REAR_Y, C_Z - 9 * MM), 3.5 * MM, 2.8 * MM, 'x', 22); wd.finish(parts, bevel=.3 * MM)
        ws = Part(); cyl(ws, (-8.8 * MM, REAR_Y, C_Z - 9 * MM), 1.8 * MM, 1.3 * MM, 'x', 16); ws.finish(parts, bevel=.2 * MM)
        # front: clamp, tapered stem, open-top horseshoe ring around a post with a rounded tip
        top = photo_clamp(parts, FRONT_Y, 24 * MM)
        RING_C = AIM_Z - 2.5 * MM
        hb = Part(); box(hb, -6.5 * MM, 6.5 * MM, FRONT_Y - 4 * MM, FRONT_Y + 5 * MM, top - .5 * MM, top + 3 * MM); hb.finish(parts, bevel=.6 * MM)
        stem = Part(); _poly_extrude(stem.bm, [(-4.2 * MM, top + 2.5 * MM), (4.2 * MM, top + 2.5 * MM), (2.6 * MM, AIM_Z - 9 * MM), (-2.6 * MM, AIM_Z - 9 * MM)], 'y', FRONT_Y - 2.4 * MM, FRONT_Y + 2.4 * MM); stem.finish(parts, bevel=.4 * MM)
        hs = Part(); arc_ring(hs, (0, FRONT_Y, RING_C), 7.4 * MM, 5.8 * MM, 4.4 * MM, math.radians(140), math.radians(400), 44); hs.finish(parts, bevel=.35 * MM, smooth_angle=60)   # open top
        for sx in (-1, 1):       # rounded horn tips either side of the opening
            hn = Part(); cyl(hn, (sx * 6.6 * MM * math.cos(math.radians(40)), FRONT_Y, RING_C + 6.6 * MM * math.sin(math.radians(40))), .8 * MM, 4.4 * MM, 'y', 16); hn.finish(parts, bevel=.2 * MM)
        post = Part(); _poly_extrude(post.bm, [(-1.1 * MM, AIM_Z - 8.6 * MM), (1.1 * MM, AIM_Z - 8.6 * MM), (.9 * MM, AIM_Z - 1.2 * MM), (.55 * MM, AIM_Z - .2 * MM), (0, AIM_Z), (-.55 * MM, AIM_Z - .2 * MM), (-.9 * MM, AIM_Z - 1.2 * MM)],
                                         'y', FRONT_Y - .9 * MM, FRONT_Y + .9 * MM); post.finish(parts, bevel=.15 * MM)
        pl = Part(); cyl(pl, (4.0 * MM, FRONT_Y - 2.6 * MM, top + 6 * MM), 1.1 * MM, 2.2 * MM, 'x', 12); pl.finish(parts, bevel=.15 * MM)
    else:                        # ---- flip-up low profile (deployed) ----
        clamp(parts, REAR_Y, 24 * MM)
        for s in (-1, 1):        # housing cheeks rising to protect the leaf
            side_profile(parts, s, 8 * MM, 10.8 * MM, [(REAR_Y - 11 * MM, base), (REAR_Y + 12 * MM, base), (REAR_Y + 9 * MM, base + 6 * MM), (REAR_Y + 1 * MM, C_Z + 5 * MM),
                                                        (REAR_Y - 3 * MM, C_Z + 5 * MM), (REAR_Y - 9 * MM, base + 8 * MM)], .55 * MM)
        hinge = Part(); cyl(hinge, (0, REAR_Y + 3 * MM, base + 2.5 * MM), 2.4 * MM, 16 * MM, 'x', 18); hinge.finish(parts, bevel=.2 * MM)
        rear_profile(parts, rounded_rect(-6.5 * MM, 6.5 * MM, base + 1 * MM, C_Z + 4.5 * MM, 3 * MM), REAR_Y - 1.4 * MM, REAR_Y + 1.4 * MM, .35 * MM)
        ap = Part(); bored_disc(ap, (0, REAR_Y - 1.7 * MM, C_Z), 3.6 * MM, 1.1 * MM, .8 * MM); ap.finish(parts, bevel=.1 * MM, smooth_angle=60)
        wh = Part(); knurled(wh, (12.4 * MM, REAR_Y - 3 * MM, base + 5 * MM), 5 * MM, 3 * MM, 'x', 26); wh.finish(parts, bevel=.2 * MM)
        clamp(parts, FRONT_Y, 20 * MM)
        rear_profile(parts, rounded_rect(-6 * MM, 6 * MM, base, base + 5 * MM, 1.5 * MM), FRONT_Y - 7 * MM, FRONT_Y + 7 * MM)
        dm = Part(); knurled(dm, (0, FRONT_Y, base + 8 * MM), 4.6 * MM, 6 * MM, 'z', 24); dm.finish(parts, bevel=.2 * MM)
        rear_profile(parts, [(-1.0 * MM, base + 11 * MM), (1.0 * MM, base + 11 * MM), (.8 * MM, C_Z), (-.8 * MM, C_Z)], FRONT_Y - 1 * MM, FRONT_Y + 1 * MM, .12 * MM)
        for s in (-1, 1):        # curved guard wings
            outer = [(s * (6 + 2.6 * math.sin(math.pi * k / 10)) * MM, base + 4 * MM + (C_Z + 3 * MM - base - 4 * MM) * k / 10) for k in range(11)]
            prof = outer + [(x - s * 2.4 * MM, z) for x, z in outer[::-1]]
            rear_profile(parts, prof if s > 0 else prof[::-1], FRONT_Y - 3.5 * MM, FRONT_Y + 3.5 * MM, .4 * MM)
    bm = bmesh.new()
    for slot, group in ((0, parts), (1, dark)):
        for me in group:
            for poly in me.polygons: poly.material_index = slot
            bm.from_mesh(me); bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    z = AIM_Z if variant == 'P' else C_Z
    return me, V((0, REAR_Y, z)), V((0, FRONT_Y, z))
