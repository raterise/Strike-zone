"""Build szd-mp5.glb (weapon 'smg', the Hornet SMG shown as an MP5) from the "MP5 submachine gun" model the user
supplied (MP5_present.fbx with its PBR textures).

  python3 -I build_mp5.py <MP5_present.fbx> <textures dir> out.glb

Uses the gun mesh in its rig's rest pose (the file's own pose shows it tilted for presentation) and drops the
loose parts pile and the ground plane. The magazine (the rig's Magazine group) comes off as its own part for reloads.
Placed in the M4's viewmodel frame (-z forward, y up) at the M4's scale (1.36 units for a 757 mm carbine), with the
MP5's pistol grip where the M4's is, so the glove pack's hands and the aim line carry over.
The model's own diopter drum (rear aperture) and hooded front post are the iron sights.
Nodes: Viewmodel > MP5 > Rifle_body, Sight, SightFront, Muzzle, Grip_R, Grip_L, Elbow_R, Elbow_L,
MagazineRig > Magazine > MagazineBody, ReloadGrip.
"""
import sys, math, bpy, mathutils
V = mathutils.Vector
SRC, TEX, DST = sys.argv[-3:]
TEX = TEX.rstrip('/')

K = 1.36 / .757 / 100            # source centimetres -> game units (the M4's scale)
M4_MAGTOP = V((0, .0324, -.1328))  # M4 build: magazine well top, and its lower pistol grip box centre
M4_GRIP = V((0, -.1577, .0706))   # (same measurement as grip_centre() below, run on szd-vk12.glb)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
sc = bpy.context.scene
src, arm = bpy.data.objects['MP5.001'], bpy.data.objects['MP5']
arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(src.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
me.transform(arm.matrix_world.inverted() @ src.matrix_world)      # rig space: muzzle toward -y, up +z, centimetres
mag_group = src.vertex_groups['Magazine'].index
mag_verts = {v.index for v in src.data.vertices if any(g.group == mag_group and g.weight > .5 for g in v.groups)}
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

# rig space -> game axes: x right = -x, y up = z, z back = y; then scale
R = mathutils.Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0))).to_4x4()
me.transform(mathutils.Matrix.Scale(K, 4) @ R)
G2B = mathutils.Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # game axes -> Blender


def to_b(x, y, z): return (x, -z, y)


# split the magazine off
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
mag_faces = [f for f in bm.faces if all(v.index in mag_verts for v in f.verts)]
mb = bmesh.new(); vmap = {}
uv_src = bm.loops.layers.uv.active; uv_dst = mb.loops.layers.uv.new()
for f in mag_faces:
    nf = mb.faces.new([vmap.setdefault(v.index, mb.verts.new(v.co)) for v in f.verts]); nf.smooth = f.smooth
    for l, nl in zip(f.loops, nf.loops): nl[uv_dst].uv = l[uv_src].uv
bmesh.ops.delete(bm, geom=mag_faces, context='FACES')
bm.to_mesh(me); bm.free()
mme = bpy.data.meshes.new('MagazineBody'); mb.to_mesh(mme); mb.free()
body = bpy.data.objects.new('Rifle_body', me); sc.collection.objects.link(body)
mag = bpy.data.objects.new('MagazineBody', mme); sc.collection.objects.link(mag)
for o in (body, mag):
    o.data.shade_smooth()


def grip_centre(points, magtop):
    """Lower pistol grip: points well below the magazine-well top and behind it, box centre."""
    sel = [p for p in points if p.y < magtop.y - .13 and magtop.z + .03 < p.z < magtop.z + .4 and abs(p.x) < .06]
    lo = V([min(p[i] for p in sel) for i in range(3)]); hi = V([max(p[i] for p in sel) for i in range(3)])
    return (lo + hi) / 2


# magazine well top: the magazine's highest points, centred
mv = [v.co for v in mag.data.vertices]
mtop = V(((min(v.x for v in mv) + max(v.x for v in mv)) / 2, max(v.y for v in mv),
          sum(v.z for v in mv if v.y > max(u.y for u in mv) - .01) / max(1, sum(1 for v in mv if v.y > max(u.y for u in mv) - .01))))
grip = grip_centre([v.co for v in body.data.vertices], mtop)
# put the grip where the M4's is; the bore stays level (rig space has it level)
shift = M4_GRIP - grip; shift.x = -mtop.x
for o in (body, mag): o.data.transform(mathutils.Matrix.Translation(shift))
mtop += shift; grip += shift
bv = [v.co for v in body.data.vertices]
zmin, zmax = min(v.z for v in bv), max(v.z for v in bv)
print('length', round(zmax - zmin, 3), 'units (', round((zmax - zmin) / K / 100, 3), 'm ) magtop', [round(c, 4) for c in mtop],
      'grip', [round(c, 4) for c in grip], 'right-hand shift vs M4', [round(c, 4) for c in (grip - mtop) - (M4_GRIP - M4_MAGTOP)])

# sights (rig-space positions from the model): the drum is modelled without a through-hole, its top is a notch (the
# knurled wheel dips between two shoulders at 17.93 cm), so it works as an open notch: the line runs level with the
# notch shoulders to the tip of the hooded front post (17.9 cm), parallel to the bore
def rig_to_game(x, y, z): return (R @ V((x, y, z))) * K + shift
rear = rig_to_game(0, -.6, 17.86)
front = rig_to_game(0, -39.08, 17.86)
bore_front = rig_to_game(0, -44.73, 10.65)
print('rear sight', [round(c, 4) for c in rear], 'front post', [round(c, 4) for c in front], 'muzzle', [round(c, 4) for c in bore_front])

# --- materials: the author's PBR set ---
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def tex(kind, colour):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/MP5_{kind}.png', check_existing=True)
        if not colour: t.image.colorspace_settings.name = 'Non-Color'
        return t
    nt.links.new(tex('BaseColor', True).outputs['Color'], b.inputs['Base Color'])
    nt.links.new(tex('Metallic', False).outputs['Color'], b.inputs['Metallic'])
    nt.links.new(tex('Roughness', False).outputs['Color'], b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('Normal', False).outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m


mat = material('Hornet MP5')
for o in (body, mag):
    o.data.materials.clear(); o.data.materials.append(mat)


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = to_b(*loc)
    if parent: e.parent = parent
    return e


vm = empty('Viewmodel'); root = empty('MP5', parent=vm)
body.parent = root
empty('Sight', tuple(rear), root)
empty('SightFront', tuple(front), root)
empty('Muzzle', tuple(bore_front), root)
# procedural fallback hands (the glove pack's own hands are used when it loads): grip and handguard
empty('Grip_R', tuple(grip + V((.012, .065, -.01))), root); empty('Elbow_R', (.205, -.304, .545), root)
hg = rig_to_game(0, -31, 7.5)
empty('Grip_L', tuple(hg), root); empty('Elbow_L', (-.251, -.321, .183), root)

mag.data.transform(mathutils.Matrix.Translation(-mtop))
mrig = empty('MagazineRig', tuple(mtop), root); mpiv = empty('Magazine', parent=mrig)
mag.parent = mpiv
low = min(v.co.y for v in mag.data.vertices)
empty('ReloadGrip', (-.03, low * .55, 0), mpiv)
length = -low
print('magazine length', round(length, 3))

for o in (body, mag): o.data.transform(G2B)

sc['weapon'] = 'smg'
sc['authoredReload'] = 'm4'          # the glove pack's M4 reloads, carried onto this gun about its magazine well
sc['packLength'] = 1.36              # hand paths at the M4's scale (the hands are the same size on every gun)
# the pack's hands are placed about the magazine-well top: its right hand lands where the M4's grip is from there, so move
# it by the difference to our grip; its support palm is slid along the handguard to supportZ (the handguard's middle)
sc['rightShift'] = [round(float(c), 4) for c in (grip - mtop) - (M4_GRIP - M4_MAGTOP)]
# the support palm sits a little behind the handguard's middle (further forward the forearm's cut end comes into view)
sc['supportZ'] = round(float(rig_to_game(0, -28.6, 0)[2]), 4)
# the handguard where the palm goes, as a circle across the gun (centre x, y and radius; fitted to cross-sections: the
# lower front end is round about a point just above the bore, 47 mm wide each side at its widest)
sc['handguard'] = [0.0, 0.111, 0.047]
# and its true outline there (convex hull of a cut across the gun), so the palm, fingers and thumb close onto the real
# surface: the front end is taller than the circle, narrowing to the cocking-handle tube on top
_bm = bmesh.new(); _bm.from_mesh(body.data); _bm.transform(G2B.inverted())   # back to game axes for the cut
_cut = bmesh.ops.bisect_plane(_bm, geom=_bm.verts[:] + _bm.edges[:] + _bm.faces[:], plane_co=(0, 0, sc['supportZ']), plane_no=(0, 0, 1))
_pts = sorted({(round(v.co.x, 4), round(v.co.y, 4)) for v in _cut['geom_cut'] if isinstance(v, bmesh.types.BMVert)})
_bm.free()
def _hull(P):
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in P:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(P):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0: hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]
sc['handguardProfile'] = [list(p) for p in _hull(_pts)]
print('handguard outline', len(_pts), 'points ->', len(sc['handguardProfile']), 'hull')
sc['flash'] = [.04, .04, .07]
sc['magazine'] = [round(length, 4), round(length * 1.25, 4)]
sc['muzzleBlast'] = {'muzzle': list(map(float, bore_front)), 'ports': [], 'forward': .16, 'side': 0}
sc['provenance'] = 'Adapted from "MP5 submachine gun" (MP5_present.fbx) supplied by the project owner; rest pose, gun and magazine only, placed for Strike Zone Delta'
bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_extras=True, export_yup=True,
                          export_cameras=False, export_lights=False, export_image_format='JPEG', export_jpeg_quality=88)
print('tris body', sum(len(p.vertices) - 2 for p in body.data.polygons), 'mag', sum(len(p.vertices) - 2 for p in mag.data.polygons))
