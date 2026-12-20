"""Build szd-vk12.glb (weapon 'ar', the VK-12 rifle / Kestrel) from Aperture Aerospace's
"Colt Carbines Models 723 & 727 [Free]" (CC BY 4.0, https://sketchfab.com/3d-models/435266fe1942444cb74763164d8f1ab9).

  python3 -I build_vk12.py <723-727.fbx> <textures dir> out.glb

Uses the Model 727 and its 30-round STANAG magazine; drops the 723, loose rounds and props.
Placed in the old Kestrel's viewmodel frame (-z forward, y up): 1.36 units stock to muzzle, bore on
y .047, muzzle at z -.895, so the hands and aim line of the existing rifle carry over.
The built-in A2 carry-handle aperture and front post are the iron sights.
Nodes: Viewmodel > VK12 > Rifle_body, Sight, SightFront, Muzzle, Grip_R, Grip_L, Elbow_R, Elbow_L,
MagazineRig > Magazine > MagazineBody, ReloadGrip.
"""
import sys, math, bpy, bmesh, mathutils, collections
V = mathutils.Vector
SRC, TEX, DST = sys.argv[-3:]
TEX = TEX.rstrip('/')

LENGTH, BORE_Y, MUZZLE_Z = 1.36, .047, -.895

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
sc = bpy.context.scene
rig = bpy.data.objects['Mod727_Carbine_Rig']; W = rig.matrix_world
P = lambda n: W @ rig.pose.bones[n].head
f = (P('Bip_Muzzle') - P('Bip_Stock')).normalized()
up = P('Bip_Rear_Sight') - P('Bip_Stock'); up = (up - f * up.dot(f)).normalized()
x = f.cross(up).normalized()
R = mathutils.Matrix((x, up, -f))          # world vector -> game axes (x right, y up, z back)

dg = bpy.context.evaluated_depsgraph_get()
BONES = {n: P(n).copy() for n in ('Bip_Muzzle', 'Bip_Stock', 'Bip_Rear_Sight')}
# The script works in game axes; Blender is z-up, and the glTF export turns its z-up into y-up.
G2B = mathutils.Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def to_b(x, y, z): return (x, -z, y)


def baked(name, newname):
    """Posed mesh in world space as a new, unparented object."""
    o = bpy.data.objects[name]
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world)
    ob = bpy.data.objects.new(newname, me); sc.collection.objects.link(ob)
    return ob


body = baked('Mod_727', 'Rifle_body')
mag = baked('STANAG_Mag_30', 'MagazineBody')
for o in [o for o in bpy.data.objects if o not in (body, mag)]:
    bpy.data.objects.remove(o, do_unlink=True)

# rotate into the game axes, then scale to the Kestrel's length and put the muzzle where it was
M = R.to_4x4()
for o in (body, mag): o.data.transform(M)
zs = [v.co.z for v in body.data.vertices]
s = LENGTH / (max(zs) - min(zs))
for o in (body, mag): o.data.transform(mathutils.Matrix.Scale(s, 4))
zs = [v.co.z for v in body.data.vertices]
mz = R @ BONES['Bip_Muzzle'] * s
shift = V((-mz.x, BORE_Y - mz.y, MUZZLE_Z - min(zs)))
for o in (body, mag): o.data.transform(mathutils.Matrix.Translation(shift))
print('scale', round(s, 4), 'extent z', round(min(zs) + shift.z, 3), round(max(zs) + shift.z, 3))

# --- materials from the author's PBR sets (the normal maps are OpenGL-style) ---
def material(name, prefix):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def tex(kind, colour):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{prefix}_{kind}.png')
        if not colour: t.image.colorspace_settings.name = 'Non-Color'
        return t
    nt.links.new(tex('BaseColor', True).outputs['Color'], b.inputs['Base Color'])
    nt.links.new(tex('Metallic', False).outputs['Color'], b.inputs['Metallic'])
    nt.links.new(tex('Roughness', False).outputs['Color'], b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('Normal', False).outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m


for o, m in ((body, material('VK-12 body', 'Mod_727_Mod_727')), (mag, material('VK-12 magazine', 'STANAG_Mags_STANAG_Mag'))):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0

# --- rear aperture: the 727's flip plate has a solid round top (no real hole), which hid the front sight. That
# disc is cut out and replaced by an open ring centred on the aim line, wide enough to frame the front sight ---
AP_RI, AP_RO, AP_SEG = .0060, .0076, 48
_post = max((v.co for v in body.data.vertices if abs(v.co.x) < .0035 and -.70 < v.co.z < -.45 and v.co.y > BORE_Y + .04), key=lambda c: c.y)
rear_aim_y = _post.y - .002
bm = bmesh.new(); bm.from_mesh(body.data)
DISC_Y, DISC_R, Z0, Z1 = rear_aim_y + .0033, .0046, .0670, .0720
cut = [f for f in bm.faces if all(Z0 - .0003 < v.co.z < Z1 + .0003 and math.hypot(v.co.x, v.co.y - DISC_Y) < DISC_R for v in f.verts)]
mat = collections.Counter(f.material_index for f in cut).most_common(1)[0][0] if cut else 0
# and whatever sits behind the hole (the folded second aperture plate), so the view through it is clear
behind = [f for f in bm.faces if f not in cut and all(.050 < v.co.z < Z0 and math.hypot(v.co.x, v.co.y - rear_aim_y) < AP_RI for v in f.verts)]
cut += behind
print('rear disc faces cut', len(cut), 'behind', len(behind))
bmesh.ops.delete(bm, geom=cut, context='FACES')
zf, zb = .0674, .0715
rings = {}
for key, r, z in (('of', AP_RO, zf), ('ob', AP_RO, zb), ('if', AP_RI, zf), ('ib', AP_RI, zb)):
    rings[key] = [bm.verts.new((r * math.cos(2 * math.pi * i / AP_SEG), rear_aim_y + r * math.sin(2 * math.pi * i / AP_SEG), z)) for i in range(AP_SEG)]
def band(A, B, flip):
    for i in range(AP_SEG):
        j = (i + 1) % AP_SEG
        q = [A[i], A[j], B[j], B[i]]
        f = bm.faces.new(q[::-1] if flip else q); f.material_index = mat; f.smooth = True
band(rings['of'], rings['if'], False)   # face toward the shooter
band(rings['ib'], rings['ob'], False)   # face toward the muzzle
band(rings['ob'], rings['of'], False)   # outer edge
band(rings['if'], rings['ib'], False)   # inner edge (the hole)
bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if f.material_index == mat and any(v in rings['of'] + rings['ob'] + rings['if'] + rings['ib'] for v in f.verts)])
bm.to_mesh(body.data); bm.free()

# --- sights: front post tip and the rear aperture on the same line, parallel to the bore ---
bv = [v.co for v in body.data.vertices]
rear_z = (R @ BONES['Bip_Rear_Sight'] * s + shift).z
# front post: the narrow blade near the front sight base, highest point within 2.5 mm of the centre line
cand = [v for v in bv if abs(v.x) < .0035 and -.70 < v.z < -.45 and v.y > BORE_Y + .04]
post = max(cand, key=lambda v: v.y)
aim_y = post.y - .002                          # aim at the top of the post, just under its tip
print('front post tip', [round(c, 4) for c in post], 'rear sight z', round(rear_z, 3))


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = to_b(*loc)
    if parent: e.parent = parent
    return e


vm = empty('Viewmodel'); root = empty('VK12', parent=vm)
body.parent = root
# tuned in game: the front point a touch low and the rear a touch high pitch the rifle so the post tip sits in the
# middle of the aperture with just the tops of the front-sight ears showing
empty('Sight', (0, rear_aim_y + .003, rear_z), root)
empty('SightFront', (0, aim_y - .005, post.z), root)
empty('Muzzle', (0, BORE_Y, MUZZLE_Z), root)
# hands and elbows as on the old Kestrel
empty('Grip_R', (.012, -.092, .133), root); empty('Elbow_R', (.205, -.304, .545), root)
empty('Grip_L', (0, 0.0, -.40), root)   # palm under the handguard (the old Kestrel's was a vertical grip)
empty('Elbow_L', (-.251, -.321, .183), root)

# magazine: rig at the top of the magazine well, the body hangs from it
mv = [v.co for v in mag.data.vertices]
top = V(((min(v.x for v in mv) + max(v.x for v in mv)) / 2, max(v.y for v in mv), (min(v.z for v in mv) + max(v.z for v in mv)) / 2))
mag.data.transform(mathutils.Matrix.Translation(-top))
mrig = empty('MagazineRig', tuple(top), root); mpiv = empty('Magazine', parent=mrig)
mag.parent = mpiv
low = min(v.co.y for v in mag.data.vertices)
empty('ReloadGrip', (-.034, low * .55, 0), mpiv)
length = -low
print('magazine top', [round(c, 3) for c in top], 'length', round(length, 3))

for o in (body, mag): o.data.transform(G2B)   # game axes -> Blender
for o in (body, mag):
    for ob in bpy.context.selected_objects: ob.select_set(False)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35), keep_sharp_edges=True)

sc['weapon'] = 'ar'
sc['authoredReload'] = 'm4'   # play the glove file's M4 Reload / Reload_Empty clips
sc['flash'] = [.045, .045, .08]
sc['magazine'] = [round(length, 4), round(length * 1.25, 4)]
sc['muzzleBlast'] = {'muzzle': [0, BORE_Y, MUZZLE_Z], 'ports': [], 'forward': .2, 'side': 0}
sc['provenance'] = ('Adapted from "Colt Carbines Models 723 & 727 [Free]" by Aperture Aerospace, CC BY 4.0, '
                    'https://sketchfab.com/3d-models/435266fe1942444cb74763164d8f1ab9 ; Model 727 and 30-round magazine only, '
                    'markings are the author\'s fictional brand, placed for Strike Zone Delta')
sc['license'] = 'CC BY 4.0'
bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_extras=True, export_yup=True,
                          export_cameras=False, export_lights=False, export_image_format='JPEG', export_jpeg_quality=88)
print('tris body', sum(len(p.vertices) - 2 for p in body.data.polygons), 'mag', sum(len(p.vertices) - 2 for p in mag.data.polygons))
