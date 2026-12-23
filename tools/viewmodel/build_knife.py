"""Combat knife for the first-person knife. Source: "Combat Knife" by b.hamzag32 on Sketchfab
(https://sketchfab.com/3d-models/06988a4cabc04fa58cec83ed0a9dee70), Sketchfab Free Standard licence.
Rotated into game axes (x right, y up, blade forward along -z, cutting edge down), scaled to a real 31 cm knife,
origin at the grip. Nodes: Grip_R (palm centre on the handle), Tip, Guard.
Usage: python3 -I build_knife.py source/knife.glb out.glb"""
import sys, math, bpy, mathutils
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh = [o for o in bpy.data.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = mesh; mesh.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.data.objects):
    if o is not mesh: bpy.data.objects.remove(o)
V = [v.co.copy() for v in mesh.data.vertices]
# long axis = blade line. Blade end = the thinner end (the handle is thicker across).
ax = max(range(3), key=lambda i: max(v[i] for v in V) - min(v[i] for v in V))
lo, hi = min(v[ax] for v in V), max(v[ax] for v in V); L = hi - lo
def width(a, b):
    s = [v for v in V if a <= v[ax] <= b]; o = [i for i in range(3) if i != ax]
    return max(max(v[o[0]] for v in s) - min(v[o[0]] for v in s), max(v[o[1]] for v in s) - min(v[o[1]] for v in s)) if s else 0
blade_hi = width(hi - .15 * L, hi) < width(lo, lo + .15 * L)
# blade's flat face is the thinnest axis there; the other is the edge-spine (height) axis
o = [i for i in range(3) if i != ax]
bs = [v for v in V if (v[ax] > hi - .4 * L if blade_hi else v[ax] < lo + .4 * L)]
span = {i: max(v[i] for v in bs) - min(v[i] for v in bs) for i in o}
thin, tall = min(o, key=lambda i: span[i]), max(o, key=lambda i: span[i])
# spine side carries the serrations (more vertices); edge goes down
mid = (max(v[tall] for v in bs) + min(v[tall] for v in bs)) / 2
spine_up = sum(1 for v in bs if v[tall] > mid) > sum(1 for v in bs if v[tall] < mid)
S = .31 / L
M = mathutils.Matrix.Identity(3)
fwd = mathutils.Vector([0, 0, 0]); fwd[ax] = 1 if blade_hi else -1
up = mathutils.Vector([0, 0, 0]); up[tall] = 1 if spine_up else -1
right = up.cross(-fwd) if False else fwd.cross(up)
# game: blade along -z, spine up (+y), right-handed: x = right
R = mathutils.Matrix((right, up, -fwd))   # rows map source vectors to game x, y, z
for v in mesh.data.vertices: v.co = R @ (v.co * S)
mesh.data.update()
G = [v.co for v in mesh.data.vertices]
zmin, zmax = min(g.z for g in G), max(g.z for g in G)
# handle = rear 42 %; grip centre in the middle of it, axis = centroid of that slice
hs = [g for g in G if g.z > zmax - .42 * (zmax - zmin)]
cx = sum(g.x for g in hs) / len(hs); cy = sum(g.y for g in hs) / len(hs); gz = zmax - .21 * (zmax - zmin)
for v in mesh.data.vertices: v.co -= mathutils.Vector((cx, cy, gz))
mesh.data.update()
G = [v.co for v in mesh.data.vertices]; zmin = min(g.z for g in G)
# guard: widest slice in y between handle and blade
best = max((z / 1000 for z in range(int(zmin * 1000), 0)), key=lambda z: (lambda s: (max(g.y for g in s) - min(g.y for g in s)) if s else 0)([g for g in G if abs(g.z - z) < .002]))
mesh.name = 'Knife'
root = bpy.data.objects.new('KnifeRoot', None); bpy.context.scene.collection.objects.link(root); mesh.parent = root
def empty(name, p):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e); e.parent = root
    e.location = (p[0], -p[2], p[1])   # export_yup turns blender z-up into y-up
for n, p in (('Grip_R', (0, 0, 0)), ('Guard', (0, 0, best)), ('Tip', (0, 0, zmin))): empty(n, p)
# vertices are in game axes already; put them in blender z-up so the y-up export restores them
for v in mesh.data.vertices: v.co = mathutils.Vector((v.co.x, -v.co.z, v.co.y))
mesh.data.update()
print('knife length %.3f, guard z %.3f, tip z %.3f, tris %d' % (S * L, best, zmin, sum(len(p.vertices) - 2 for p in mesh.data.polygons)))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_extras=True)
