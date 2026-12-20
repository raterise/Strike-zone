"""Build szd-halberd-50.glb (weapon 'snp2') from Farsit's Barrett M82 (CC BY 4.0) at full source quality.

  python3 -I build_halberd_m82.py "<Barrett M82 Upload.blend>" <prepared textures dir> out.glb

Source: https://sketchfab.com/3d-models/barrett-m82-50-cal-sniper-rifle-6711cefd307f4148abe47f50ab643a12
Adapted: geometry and authored shading kept as is (no reduction); ambientCG PBR maps re-linked (DirectX normals
converted to OpenGL, roughness/metalness packed for glTF); the author's colour values used where a texture is
missing from the download; placed in the Halberd viewmodel frame (metres, -z forward, y up; pistol-grip top at
z .11 / y -.05, muzzle at z -1.22) so the current glove fit and magazine exchange drive it unchanged.
Nodes: Viewmodel > Halberd > Halberd_body, Halberd_scope, Halberd_glass, Bipod (shown only with the bipod
attachment), Sight, SightFront, Muzzle, MagazineRig > Magazine > MagazineBody (+ rounds), MagazinePlate.
"""
import sys, math, bpy, bmesh, mathutils

SRC, TEX, DST = sys.argv[1], sys.argv[2].rstrip('/'), sys.argv[3]
S = 0.33
T = mathutils.Vector((0, .2365, .006))

bpy.ops.wm.open_mainfile(filepath=SRC)
sc = bpy.context.scene


def img(name):
    return bpy.data.images.load(f'{TEX}/{name}', check_existing=True)


def mat(name, color, metal, rough, normal=None, orm=None, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if orm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(orm); t.image.colorspace_settings.name = 'Non-Color'
        sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs['Color'], sep.inputs['Color'])
        nt.links.new(sep.outputs['Green'], b.inputs['Roughness']); nt.links.new(sep.outputs['Blue'], b.inputs['Metallic'])
    if normal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(normal); t.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except AttributeError: m.blend_method = 'BLEND'
    return m


# donor material -> glTF-ready replacement (author's colours; maps from the download)
NEW = {
    'Metal39': mat('Halberd receiver', (.206, .319, .216), .75, .7, 'receiver_n.jpg', 'receiver_orm.jpg'),
    'Blackmetal': mat('Halberd black metal', (.04, .04, .04), 1, .42, 'black_n.jpg', 'black_orm.jpg'),
    'BlackishMetal': mat('Halberd dark steel', (.296, .296, .296), 1, .145),
    'SilveryMetal': mat('Halberd bipod metal', (.012, .017, .014), .8, .5, 'silver_n.jpg', 'silver_orm.jpg'),
    'cushioning': mat('Halberd rubber', (.0147, .0147, .0147), 0, .9, 'rubber_n.jpg', 'rubber_orm.jpg'),
    'spring': mat('Halberd spring steel', (.467, .467, .467), 1, .238),
    'whitemetal': mat('Halberd white markings', (1, 1, 1), 1, .287),
    'Bullet': mat('Halberd bullet', (.652, .8, .521), 1, .2),
    'BulletCase': mat('Halberd case', (.189, 1, .634), .99, .18),
    'transparentglass': mat('Halberd lens', (.02, .05, .07), 0, .05, alpha=.45),
    'Dots Stroke': mat('Halberd marks', (.8, .8, .8), 0, .4),
}
NEWSET = set(NEW.values())
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    for s in o.material_slots:
        if s.material in NEWSET: continue
        s.material = NEW.get(s.material.name if s.material else '', NEW['Blackmetal'])

# Cut details hidden inside the gun: recoil and receiver springs, and rounds buried in the magazine (keep the top two).
for n in ('ReceiverSpring', 'Spring.001', 'Spring.002'):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
cases = sorted([o for o in bpy.data.objects if o.name.startswith('BulletCase')],
               key=lambda o: max((o.matrix_world @ mathutils.Vector(c)).z for c in o.bound_box), reverse=True)
for c in cases[2:]:
    for ch in list(c.children): bpy.data.objects.remove(ch, do_unlink=True)
    bpy.data.objects.remove(c, do_unlink=True)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in meshes:
    o.data = o.data.copy()  # never share mesh data between transformed objects
    o.data.transform(o.matrix_world); o.matrix_world = mathutils.Matrix.Identity(4)
    o.data.transform(mathutils.Matrix.Scale(S, 4)); o.data.transform(mathutils.Matrix.Translation(T))


def join(names, new):
    objs = [bpy.data.objects[n] for n in names if n in bpy.data.objects]
    for ob in bpy.context.selected_objects: ob.select_set(False)
    for ob in objs: ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = new; objs[0].data.name = new
    return objs[0]


def split_material(o, m, new):
    for ob in bpy.context.selected_objects: ob.select_set(False)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    idx = [i for i, s in enumerate(o.material_slots) if s.material == m]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
    bm = bmesh.from_edit_mesh(o.data)
    for f in bm.faces:
        if f.material_index in idx: f.select_set(True)
    bmesh.update_edit_mesh(o.data)
    bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    part = [x for x in bpy.context.selected_objects if x != o][0]
    part.name = new; part.data.name = new
    return part


# Smooth curved surfaces (scope tube, barrel, bells, legs) while keeping hard edges: most source faces were flat-shaded.
import math
for o in meshes:
    for ob in bpy.context.selected_objects: ob.select_set(False)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    ang = 50 if o.name.startswith(('Scope', 'Reticle', 'Cylinder', 'ScopeAttacher', 'Barrel', 'Leg', 'Pin', 'Ring', 'Bullet', 'Spring', 'ReceiverSpring')) else 32
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang), keep_sharp_edges=True)
names = [o.name for o in meshes]
SCOPE = ('Scope', 'Reticle', 'Cylinder.001', 'ScopeAttacher')
BIPOD = ('Bipod', 'Frame', 'Leg.', 'Screw.', 'Pin', 'Ring')
ROUNDS = ('Bullet', 'BulletCase')
scope = join([n for n in names if n.startswith(SCOPE)], 'Halberd_scope')
glass = split_material(scope, NEW['transparentglass'], 'Halberd_glass')
bipod = join([n for n in names if n.startswith(BIPOD)], 'Bipod_mesh')
rounds = join([n for n in names if n.startswith(ROUNDS)], 'MagazineRounds')
body = join([n for n in names if n in ('MainBody', 'Receiver', 'Barrel',
                                         'Pad', 'Trigger', 'FireMode', 'MagazineButton')], 'Halberd_body')

# magazine: a thin bottom slab becomes the base plate; origin at the magazine top so MagazineBody stretches downward
mag = bpy.data.objects['Magazine']
zs = [v.co.z for v in mag.data.vertices]; top, bot = max(zs), min(zs)
xs = [v.co.x for v in mag.data.vertices]; ys = [v.co.y for v in mag.data.vertices]
mtop = mathutils.Vector(((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, top))
cut = bot + .012
bm = bmesh.new(); bm.from_mesh(mag.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1))
bm.to_mesh(mag.data); bm.free()
plate_mat = NEW['Blackmetal'].copy(); plate_mat.name = 'Halberd magazine base plate'
mag.data.materials.append(plate_mat)
for p in mag.data.polygons:
    if p.center.z < cut: p.material_index = len(mag.data.materials) - 1
plate = split_material(mag, plate_mat, 'MagazinePlate')
mag.name = mag.data.name = 'MagazineBody'

gl = glass.data.vertices
front = [v.co for v in gl if v.co.y > 0.0]; rear = [v.co for v in gl if v.co.y <= 0.0]
fc = sum(front, mathutils.Vector()) / len(front); rc = sum(rear, mathutils.Vector()) / len(rear)
bore_end = max(v.co.y for v in body.data.vertices)
bore_z = .06 * S + T.z


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc
    if parent: e.parent = parent
    return e


vm = empty('Viewmodel'); hal = empty('Halberd', parent=vm)
empty('Sight', (0, rc.y, rc.z), hal); empty('SightFront', (0, fc.y, fc.z), hal)
empty('Muzzle', (0, bore_end, bore_z), hal)
bnode = empty('Bipod', parent=hal); bipod.parent = bnode
rig = empty('MagazineRig', parent=hal); mnode = empty('Magazine', tuple(mtop), rig)
for part in (mag, plate, rounds):
    part.data.transform(mathutils.Matrix.Translation(-mtop))
mag.parent = mnode; plate.parent = mnode; rounds.parent = mag  # rounds ride in the body
for part in (body, scope, glass):
    part.parent = hal

# ---- folding backup iron sights (the 'iron' optic): rear ghost-ring aperture and front post, on the top rail ----
RAIL_Y = .0728                 # rail top, game metres
SIGHT_H = .034                 # aperture centre / post tip above the rail
REAR_Z, FRONT_Z = .062, -.628  # rail ends: rear sight over the receiver, front sight at the handguard tip
C_Y = RAIL_Y + SIGHT_H


def g2b(x, y, z): return (x, -z, y)   # game (x, y up, -z forward) -> Blender (x, y forward, z up)


iron_bm = bmesh.new()
mat_slots = {'metal': 0, 'dot': 1}


def gbox(x0, x1, y0, y1, z0, z1, slot='metal'):
    r = bmesh.ops.create_cube(iron_bm, size=1)
    vs = r['verts']
    for v in vs:
        gx = x0 + (v.co.x + .5) * (x1 - x0); gy = y0 + (v.co.z + .5) * (y1 - y0); gz = z0 + (-v.co.y + .5) * (z1 - z0)
        v.co = g2b(gx, gy, gz)
    for f in {f for v in vs for f in v.link_faces}: f.material_index = mat_slots[slot]; f.smooth = False


def gcyl(axis, cx, cy, cz, r, length, seg=20, r2=None, slot='metal', smooth=True):
    """Cylinder (or cone with r2) along game axis 'x', 'y' or 'z', centred at (cx, cy, cz)."""
    res = bmesh.ops.create_cone(iron_bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=length)
    m = {'x': mathutils.Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': mathutils.Matrix.Identity(4),
         'z': mathutils.Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
    for v in res['verts']:
        p = m @ v.co   # local: cone along Blender z (= game y)
        v.co = mathutils.Vector(g2b(cx + p.x, cy + p.z, cz - p.y)) if axis != 'y' else mathutils.Vector(g2b(cx + v.co.x, cy + v.co.z, cz - v.co.y))
    for f in {f for v in res['verts'] for f in v.link_faces}: f.material_index = mat_slots[slot]; f.smooth = smooth


def gring(cx, cy, cz, r_out, r_in, depth, seg=32):
    """Flat ring facing the shooter (axis along game z): a ghost-ring aperture."""
    verts = []
    for zz in (cz - depth / 2, cz + depth / 2):
        for rr in (r_out, r_in):
            verts.append([iron_bm.verts.new(g2b(cx + math.cos(t) * rr, cy + math.sin(t) * rr, zz))
                          for t in [i / seg * 2 * math.pi for i in range(seg)]])
    (fo, fi, bo, bi) = verts
    for i in range(seg):
        j = (i + 1) % seg
        for quad in ((fo[i], fo[j], fi[j], fi[i]), (bo[j], bo[i], bi[i], bi[j]),   # faces
                     (fo[j], fo[i], bo[i], bo[j]), (fi[i], fi[j], bi[j], bi[i])):  # outer and inner walls
            f = iron_bm.faces.new(quad); f.smooth = True; f.material_index = 0


def gaperture(cx, cy, cz, half_w, half_h, r_in, depth, seg=48, n=5.0):
    """Machined aperture leaf: a flat plate with a rounded-square (superellipse) outline and a bored hole.
    Flat faces and crisp rims; only the bore is smooth-shaded."""
    def outer(t):
        c, s_ = math.cos(t), math.sin(t)
        return (cx + half_w * math.copysign(abs(c) ** (2 / n), c), cy + half_h * math.copysign(abs(s_) ** (2 / n), s_))
    ts = [i / seg * 2 * math.pi + math.pi / seg for i in range(seg)]
    loops = []
    for zz in (cz + depth / 2, cz - depth / 2):          # shooter side first
        loops.append([iron_bm.verts.new(g2b(*outer(t), zz)) for t in ts])
        loops.append([iron_bm.verts.new(g2b(cx + math.cos(t) * r_in, cy + math.sin(t) * r_in, zz)) for t in ts])
    fo, fi, bo, bi = loops
    for i in range(seg):
        j = (i + 1) % seg
        for quad, smooth in (((fo[i], fo[j], fi[j], fi[i]), False), ((bo[j], bo[i], bi[i], bi[j]), False),
                             ((fo[j], fo[i], bo[i], bo[j]), False), ((fi[i], fi[j], bi[j], bi[i]), True)):
            f = iron_bm.faces.new(quad); f.smooth = smooth; f.material_index = 0


def gear(xs, z0, z1, y0, y1, top_len, t=.0034):
    """Protective ear: a side plate tapering from a long foot to a short rounded top (x = xs side)."""
    zc = (z0 + z1) / 2
    prof = [(z0, y0), (z1, y0), (zc + top_len / 2, y1 - .002), (zc + top_len / 2 - .002, y1), (zc - top_len / 2 + .002, y1), (zc - top_len / 2, y1 - .002)]
    x0, x1 = xs - t / 2, xs + t / 2
    a = [iron_bm.verts.new(g2b(x0, y, z)) for z, y in prof]; b = [iron_bm.verts.new(g2b(x1, y, z)) for z, y in prof]
    n = len(prof)
    iron_bm.faces.new(a[::-1]); iron_bm.faces.new(b)
    for i in range(n):
        j = (i + 1) % n; iron_bm.faces.new((a[i], a[j], b[j], b[i]))


def clamp(zc, length):
    """Rail clamp: base block, jaws hooking under both rail edges, cross bolt with a knurled nut."""
    gbox(-.0165, .0165, RAIL_Y, RAIL_Y + .009, zc - length / 2, zc + length / 2)
    for sx in (-1, 1):
        gbox(sx * .0165 - .002, sx * .0165 + .002, RAIL_Y - .010, RAIL_Y + .009, zc - length / 2, zc + length / 2)
        gbox(sx * .0145 - .002, sx * .0145 + .002, RAIL_Y - .010, RAIL_Y - .006, zc - length / 2, zc + length / 2)
    gcyl('x', 0, RAIL_Y - .004, zc, .0026, .042, 12)
    gcyl('x', .0225, RAIL_Y - .004, zc, .0058, .006, 16)          # knurled thumb nut
    gcyl('x', -.0205, RAIL_Y - .004, zc, .0034, .003, 6, smooth=False)  # hex bolt head


# rear: clamp, hinge, leaf with ghost ring between two ears, windage knob
clamp(REAR_Z, .040)
gcyl('x', 0, RAIL_Y + .0115, REAR_Z + .012, .0035, .03, 14)                  # hinge barrel
gbox(-.0055, .0055, RAIL_Y + .009, C_Y - .0092, REAR_Z - .00175, REAR_Z + .00175)  # slim stem under the leaf  # leaf below the ring
gaperture(0, C_Y, REAR_Z, .0105, .0098, .0056, .0035)                         # machined aperture leaf, 5.6 mm bore
for sx in (-1, 1):
    gear(sx * .0148, REAR_Z - .016, REAR_Z + .016, RAIL_Y + .009, C_Y + .013, .012)
gcyl('x', .0205, RAIL_Y + .019, REAR_Z - .004, .0062, .007, 18)              # windage drum
gcyl('x', .0245, RAIL_Y + .019, REAR_Z - .004, .0046, .002, 18)

# front: clamp, tower, elevation drum, square post with a tritium dot, two guard ears
clamp(FRONT_Z, .034)
gbox(-.0085, .0085, RAIL_Y + .009, RAIL_Y + .015, FRONT_Z - .008, FRONT_Z + .008)
gcyl('y', 0, RAIL_Y + .0185, FRONT_Z, .0062, .007, 20)                     # elevation drum
gbox(-.0019, .0019, RAIL_Y + .022, C_Y, FRONT_Z - .002, FRONT_Z + .002)    # post: tip exactly on the aiming line
gcyl('z', 0, C_Y - .0019, FRONT_Z + .0022, .0015, .0006, 12, slot='dot')   # tritium dot facing the shooter
for sx in (-1, 1):
    gear(sx * .0105, FRONT_Z - .012, FRONT_Z + .012, RAIL_Y + .009, C_Y + .011, .010, t=.003)

iron_me = bpy.data.meshes.new('Irons_mesh'); iron_bm.to_mesh(iron_me); iron_bm.free()
iron_me.materials.append(NEW['Blackmetal'])
iron_me.materials.append(mat('Halberd sight dot', (.55, 1.0, .6), 0, .3))
iron_me.uv_layers.new(name='UVMap')   # the tiling metal maps expect a first UV set
iron_obj = bpy.data.objects.new('Irons_mesh', iron_me); sc.collection.objects.link(iron_obj)
for ob in bpy.context.selected_objects: ob.select_set(False)
bpy.context.view_layer.objects.active = iron_obj; iron_obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.cube_project(cube_size=.05); bpy.ops.object.mode_set(mode='OBJECT')
inode = empty('Irons', parent=hal); iron_obj.parent = inode
empty('IronSight', g2b(0, C_Y, REAR_Z), hal); empty('IronSightFront', g2b(0, C_Y, FRONT_Z), hal)

mag_len = top - bot
sc['weapon'] = 'snp2'; sc['legacyModel'] = 'GUNB.dmr (snp2)'
sc['flash'] = [.062, .062, .12]; sc['flashLead'] = .5
sc['magazine'] = [round(mag_len, 4), round(mag_len * 1.5, 4)]
sc['muzzleBlast'] = {"muzzle": [0, .0258, -1.2226], "ports": [[.031, .0258, -1.146], [-.031, .0258, -1.146], [.031, .0258, -1.188], [-.031, .0258, -1.188]], "forward": .30, "side": .17}  # brake: two port chambers per side
sc['attachmentNodes'] = {'under:bipod': 'Bipod', 'optic:iron': 'Irons'}
sc['attachmentHides'] = {'optic:iron': ['Halberd_scope', 'Halberd_glass']}
sc['attachmentSights'] = {'optic:iron': ['IronSight', 'IronSightFront']}
sc['provenance'] = ('Adapted from "Barrett M82 .50 Cal Sniper Rifle" by Farsit (@dohvakiin555), CC BY 4.0, '
                    'https://sketchfab.com/3d-models/barrett-m82-50-cal-sniper-rifle-6711cefd307f4148abe47f50ab643a12 ; '
                    'textures: ambientCG (CC0); placed for Strike Zone Delta by tools/viewmodel/build_halberd_m82.py')
sc['license'] = 'CC BY 4.0'

for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'}
print('TRIS', sum(tris.values()), tris)
print('sight z', round(-rc.y, 4), 'y', round(rc.z, 4), 'front z', round(-fc.y, 4), 'muzzle z', round(-bore_end, 4), 'mag len', round(mag_len, 4))
bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_extras=True, export_yup=True,
                          export_cameras=False, export_lights=False, export_image_format='JPEG',
                          export_draco_mesh_compression_enable=False)
