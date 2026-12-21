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
import sys, os, json, math, bpy, bmesh, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from optics import load_optic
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

# --- rear aperture a little bigger (easier to see the target through it): the aperture's rings on the flip
# plate are pushed out about the hole's centre, blending back to the original geometry by 7 mm out ---
AP_K, AP_IN, AP_OUT = 1.9, .003, .0075
_post = max((v.co for v in body.data.vertices if abs(v.co.x) < .0035 and -.70 < v.co.z < -.45 and v.co.y > BORE_Y + .04), key=lambda c: c.y)
rear_aim_y = _post.y - .002
_hole = [v.co for v in body.data.vertices if .0655 < v.co.z < .0725 and math.hypot(v.co.x, v.co.y - rear_aim_y) < .0015]
hcx, hcy = sum(c.x for c in _hole) / len(_hole), sum(c.y for c in _hole) / len(_hole)
print('rear hole centre', round(hcx, 4), round(hcy, 4), 'from', len(_hole))
for v in body.data.vertices:
    c = v.co
    if not .0655 < c.z < .0725: continue
    dx, dy = c.x - hcx, c.y - hcy; r = math.hypot(dx, dy)
    if r == 0 or r >= AP_OUT: continue
    r2 = r * AP_K if r <= AP_IN else AP_IN * AP_K + (r - AP_IN) * (AP_OUT - AP_IN * AP_K) / (AP_OUT - AP_IN)
    c.x, c.y = hcx + dx / r * r2, hcy + dy / r * r2

# --- sights: front post tip and the rear aperture on the same line, parallel to the bore ---
bv = [v.co for v in body.data.vertices]
rear_z = (R @ BONES['Bip_Rear_Sight'] * s + shift).z
# front post: the narrow blade near the front sight base, highest point within 2.5 mm of the centre line
cand = [v for v in bv if abs(v.x) < .0035 and -.70 < v.z < -.45 and v.y > BORE_Y + .04]
post = max(cand, key=lambda v: v.y).copy()      # copy: mesh edits below would move the original
aim_y = post.y - .002                          # aim at the top of the post, just under its tip
print('front post tip', [round(c, 4) for c in post], 'rear sight z', round(rear_z, 3))


# --- flat-top option: the carry handle (and its rear sight) comes away as its own part, shown with iron sights;
# a Picatinny rail, shown with optics, covers where it sat. Cut just above the receiver's top. ---
import bmesh
CUT_Y, HANDLE_Z = .0995, (-.23, .14)
bm = bmesh.new(); bm.from_mesh(body.data)
handle_faces = [f for f in bm.faces if all(v.co.y > CUT_Y and HANDLE_Z[0] < v.co.z < HANDLE_Z[1] for v in f.verts)]
hb = bmesh.new()
vmap = {}
for f in handle_faces:
    nv = [vmap.setdefault(v.index, hb.verts.new(v.co)) for v in f.verts]
    try:
        nf = hb.faces.new(nv); nf.material_index = f.material_index; nf.smooth = f.smooth
    except ValueError:
        pass
# carry the UVs over
uv_src = bm.loops.layers.uv.active
if uv_src:
    uv_dst = hb.loops.layers.uv.new()
    hb.faces.ensure_lookup_table()
    for f, nf in zip(handle_faces, hb.faces):
        for l, nl in zip(f.loops, nf.loops): nl[uv_dst].uv = l[uv_src].uv
bmesh.ops.delete(bm, geom=handle_faces, context='FACES')
bm.to_mesh(body.data); bm.free()
hme = bpy.data.meshes.new('CarryHandle'); hb.to_mesh(hme); hb.free()
for m in body.data.materials: hme.materials.append(m)
handle = bpy.data.objects.new('CarryHandle', hme); sc.collection.objects.link(handle)
print('carry handle faces', len(handle_faces))

# Picatinny rail (MIL-STD-1913 proportions at the rifle's scale), slotted every 10 mm
MM = LENGTH / 757.0
RZ0, RZ1 = -.205, .128
rb = bmesh.new()
def rbox(x0, x1, y0, y1, z0, z1):
    bmesh.ops.create_cube(rb, size=1, matrix=mathutils.Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @
                          mathutils.Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1)))
base_top = CUT_Y + 3.5 * MM
rbox(-12 * MM, 12 * MM, CUT_Y - 1.5 * MM, base_top, RZ0, RZ1)                 # base on the receiver
rbox(-6 * MM, 6 * MM, base_top, base_top + 2.5 * MM, RZ0, RZ1)                 # neck
top0, top1 = base_top + 2.5 * MM, base_top + 6.0 * MM
z = RZ1
def rhead(z0, z1):
    # the rail's head in its dovetail profile: 45-degree bevels above and below the 21.2 mm widest point,
    # so a mount's clamp jaws can wrap under it
    prof = [(-8.6, top1), (8.6, top1), (10.6, top1 - 2 * MM), (9.1, top0), (-9.1, top0), (-10.6, top1 - 2 * MM)]
    prof = [(x * MM if abs(x) > 1 else x, y) for x, y in prof]
    vs = [rb.verts.new((x, y, zz)) for zz in (z0, z1) for x, y in prof]
    n = len(prof)
    rb.faces.new(vs[:n][::-1]); rb.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n; rb.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))
while z - 10 * MM > RZ0 - 1e-6:                                                 # teeth 4.7 mm long, 5.3 mm slots
    rhead(z - 4.7 * MM, z); z -= 10 * MM
rbox(-7 * MM, 7 * MM, top0, top1 - .8 * MM, RZ0, RZ1)                           # slot floors
# rail and optic mounts take the receiver's own anodised finish: a clean, long patch of the rifle's atlas
# (the upper receiver's flank, between its edge wear lines), so colour, wear, roughness and normals all match
RAIL_PATCH = (.2805, .286, .25, .33)
from optics import patch_uv
uvl = rb.loops.layers.uv.new()
patch_uv(list(rb.faces), uvl, RAIL_PATCH, RZ0, RZ1)
rme = bpy.data.meshes.new('TopRail'); rb.to_mesh(rme); rb.free()
rme.materials.append(body.data.materials[0])
rail = bpy.data.objects.new('TopRail', rme); sc.collection.objects.link(rail)
RAIL_TOP = top1
print('rail top', round(RAIL_TOP, 4), 'mm', round(MM, 5))


# --- optics on the flat-top rail (sources outside the repo: SZD_OPTICS=<json list of specs, see optics.py>) ---
optics = []
if os.environ.get('SZD_OPTICS'):
    for spec in json.load(open(os.environ['SZD_OPTICS'])):
        optics.append((spec['key'],) + load_optic(spec, LENGTH, RAIL_TOP, (body.data.materials[0], RAIL_PATCH)))


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = to_b(*loc)
    if parent: e.parent = parent
    return e


vm = empty('Viewmodel'); root = empty('VK12', parent=vm)
body.parent = root
handle.parent = root; rail.parent = root
# optics sit on the rail here (front of the receiver section), centred
empty('OpticMount', (0, RAIL_TOP, -.06), root)
for key, ob, win, back_z in optics:
    ob.parent = root
    # aim line through the window's middle, parallel to the bore (a long baseline keeps it steady)
    empty('OpticRear_' + key, (win.x, win.y, back_z), root)
    empty('OpticFront_' + key, (win.x, win.y, -.6), root)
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

for o in [body, mag, handle, rail] + [ob for _, ob, _, _ in optics]: o.data.transform(G2B)   # game axes -> Blender
for o in (body, mag, handle):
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
# optics go on the flat-top: the rail shows and the carry handle (with its rear sight) comes off
OPTICS = ['reflex', 'holo', 'scope3', 'scope4', 'thermal']
sc['attachmentNodes'] = {'optic:' + o: ['TopRail'] + ['Optic_' + k for k, *_ in optics if k == o] for o in OPTICS}
sc['attachmentSights'] = {'optic:' + k: ['OpticRear_' + k, 'OpticFront_' + k] for k, *_ in optics}
sc['attachmentHides'] = {'optic:' + o: ['CarryHandle'] for o in OPTICS}
sc['license'] = 'CC BY 4.0'
bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_extras=True, export_yup=True,
                          export_cameras=False, export_lights=False, export_image_format='JPEG', export_jpeg_quality=88)
print('tris body', sum(len(p.vertices) - 2 for p in body.data.polygons), 'mag', sum(len(p.vertices) - 2 for p in mag.data.polygons))
