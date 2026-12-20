"""Build szd-p90.glb (weapon 'smg4', shown as the P90) from Rotuma's P90 (CC BY 4.0).

  python3 -I build_p90.py <P90.fbx> <donor textures dir> <p90_irons.py dir> out.glb

Source: https://sketchfab.com/3d-models/82d8b9f1e02b48f9b012698dcfa3352b
Adapted: the rail-mounted mini red dot removed, the top magazine split out as the reload cassette, original
flip-up iron sights added (rear aperture ring, front post in an open ring; modelled for Strike Zone Delta),
placed in the Stinger viewmodel frame (metres, -z forward, y up; firing-hand grip at z -.06, bore on y 0).
Nodes: Viewmodel > P90 > P90_body, Irons, Sight, SightFront, Muzzle, Grip_R, Grip_L, Elbow_R, Elbow_L,
TopCassetteRig > TopCassette, ReloadGrip.
"""
import sys, math, bpy, bmesh, mathutils

SRC, TEX, IRONS_DIR, DST = sys.argv[-4:]
sys.path.insert(0, IRONS_DIR)
import p90_irons as PI

S = .052                         # donor units -> game metres
GRIP = (1.4, -1.6)               # donor (y, z) of the firing-hand grip
BORE_Z = -.09                    # donor bore height


def to_b(x, y, z):
    """Donor point -> Blender coordinates of the game frame (glTF export turns Blender y into game -z)."""
    return mathutils.Vector((S * x, S * (y - GRIP[0]) + .06, S * (z - BORE_Z)))


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
sc = bpy.context.scene
src = bpy.data.objects['P90']
src.data.transform(src.matrix_world); src.matrix_world = mathutils.Matrix.Identity(4)


def islands(bm):
    bm.faces.ensure_lookup_table(); seen = set(); out = []
    for f in bm.faces:
        if f.index in seen: continue
        st = [f]; seen.add(f.index); fs = []
        while st:
            g = st.pop(); fs.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); st.append(h)
        out.append(fs)
    return out


# --- materials: the author's texture set ---
mat = bpy.data.materials.new('P90 body'); mat.use_nodes = True
nt = mat.node_tree; b = nt.nodes['Principled BSDF']
def tex(name, colorspace='sRGB'):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{name}'); t.image.colorspace_settings.name = colorspace; return t
nt.links.new(tex('Low2_low2_BaseColor.png').outputs['Color'], b.inputs['Base Color'])
nt.links.new(tex('Low2_low2_Roughness.png', 'Non-Color').outputs['Color'], b.inputs['Roughness'])
nt.links.new(tex('Low2_low2_Metallic.png', 'Non-Color').outputs['Color'], b.inputs['Metallic'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('Low2_low2_Normal.png', 'Non-Color').outputs['Color'], nm.inputs['Color'])
nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
src.data.materials.clear(); src.data.materials.append(mat)

# --- remove the mini red dot; split the magazine (long top cassette, its rear cap and front feed plate) ---
bm = bmesh.new(); bm.from_mesh(src.data)
kill, mag = [], []
for fs in islands(bm):
    vs = [v.co for f in fs for v in f.verts]
    mn = [min(v[i] for v in vs) for i in range(3)]; mx = [max(v[i] for v in vs) for i in range(3)]
    if mn[2] > 2.8 and mn[1] > 4.4 and mx[1] < 5.4: kill += fs
    elif mn[2] > .25 and mx[2] < 1.45 and abs(mn[0]) < 1.12 and mx[0] < 1.12 and mn[1] > -4.5 and mx[1] < 6.0 and len(fs) > 500: mag += fs
print('red dot faces', len(kill), 'magazine faces', len(mag))
bmesh.ops.delete(bm, geom=list(set(kill)), context='FACES')
bm.to_mesh(src.data); bm.free()
bpy.context.view_layer.objects.active = src; src.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
bmx = bmesh.from_edit_mesh(src.data)
# re-find magazine faces by position after the delete (indices changed)
for fs in islands(bmx):
    vs = [v.co for f in fs for v in f.verts]
    mn = [min(v[i] for v in vs) for i in range(3)]; mx = [max(v[i] for v in vs) for i in range(3)]
    if mn[2] > .25 and mx[2] < 1.45 and mn[0] > -1.12 and mx[0] < 1.12 and mn[1] > -4.5 and mx[1] < 6.0 and len(fs) > 500:
        for f in fs: f.select_set(True)
bmesh.update_edit_mesh(src.data); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
cass = [o for o in bpy.data.objects if o.type == 'MESH' and o != src][0]
cass.name = cass.data.name = 'TopCassette'
src.name = src.data.name = 'P90_body'

# --- iron sights ---
ime, rear, front = PI.build('P', 'Irons_mesh')
# Both sights 15% larger, grown about the top of their rail clamps so the clamps keep their fit on the
# rail; aperture and post rise by the same amount, so the pair stays on one aiming line.
IRON_SCALE = 1.15
CLAMP_TOP = PI.RAIL_Z + 6 * PI.MM
for v in ime.vertices:
    if v.co.z > CLAMP_TOP:
        y0 = PI.REAR_Y if v.co.y < (PI.REAR_Y + PI.FRONT_Y) / 2 else PI.FRONT_Y
        v.co.x *= IRON_SCALE
        v.co.y = y0 + (v.co.y - y0) * IRON_SCALE
        v.co.z = CLAMP_TOP + (v.co.z - CLAMP_TOP) * IRON_SCALE
rear.z = front.z = CLAMP_TOP + (rear.z - CLAMP_TOP) * IRON_SCALE
metal = bpy.data.materials.new('P90 sight steel'); metal.use_nodes = True
mb = metal.node_tree.nodes['Principled BSDF']
mb.inputs['Base Color'].default_value = (.028, .029, .032, 1); mb.inputs['Metallic'].default_value = .75; mb.inputs['Roughness'].default_value = .4
ime.materials.append(metal); ime.materials.append(metal)
irons = bpy.data.objects.new('Irons_mesh', ime); sc.collection.objects.link(irons)
ime.uv_layers.new(name='UVMap')
for o in (irons,):
    for ob in bpy.context.selected_objects: ob.select_set(False)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32), keep_sharp_edges=True)

# --- place everything in the game frame ---
M = mathutils.Matrix.Translation(to_b(0, 0, 0)) @ mathutils.Matrix.Scale(S, 4)
for o in (src, cass, irons):
    o.data.transform(M)
# cassette pivots about its own centre
cv = [v.co for v in cass.data.vertices]
cc = mathutils.Vector([(min(v[i] for v in cv) + max(v[i] for v in cv)) / 2 for i in range(3)])
ctop = max(v.z for v in cv); cleft = min(v.x for v in cv)
cass.data.transform(mathutils.Matrix.Translation(-cc))


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc
    if parent: e.parent = parent
    return e


vm = empty('Viewmodel'); root = empty('P90', parent=vm)
for o in (src, irons): o.parent = root
iron_node = empty('Irons', parent=root); irons.parent = iron_node
empty('Sight', to_b(*rear), root); empty('SightFront', to_b(*front), root)
empty('Muzzle', to_b(0, 8.79, BORE_Z), root)
empty('Grip_R', to_b(0, GRIP[0], GRIP[1]), root)
empty('Grip_L', to_b(0, 5.1, -2.2), root)
empty('Elbow_R', (.22, -.49, -.32), root)                  # same elbow targets as the old Stinger (game (x, y, z) -> (x, -z, y))
empty('Elbow_L', (-.33, -.03, -.19), root)
rig = empty('TopCassetteRig', tuple(cc), root)
cass.parent = rig
empty('ReloadGrip', (cleft - cc.x, 0, ctop - cc.z), rig)     # left top edge of the cassette, mid-length

sc['weapon'] = 'smg4'; sc['legacyModel'] = 'GUNB.smg (smg4)'
sc['flash'] = [.04, .04, .07]
sc['muzzleBlast'] = {'muzzle': list(to_b(0, 8.79, BORE_Z).xzy * mathutils.Vector((1, 1, -1))), 'ports': [], 'forward': .16, 'side': 0}
sc['provenance'] = ('Adapted from "P90" by Rotuma, CC BY 4.0, https://sketchfab.com/3d-models/82d8b9f1e02b48f9b012698dcfa3352b ; '
                    'red dot removed, magazine split for the reload, original iron sights added, placed for Strike Zone Delta by tools/viewmodel/build_p90.py')
sc['license'] = 'CC BY 4.0'
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'}
print('TRIS', sum(tris.values()), tris)
for n in ('Sight', 'SightFront', 'Muzzle', 'Grip_R', 'Grip_L'):
    p = bpy.data.objects[n].matrix_world.translation
    print(n, 'game', (round(p.x, 4), round(p.z, 4), round(-p.y, 4)))
bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_extras=True, export_yup=True,
                          export_cameras=False, export_lights=False, export_image_format='JPEG', export_jpeg_quality=90)
