"""Optic models for the rifle builds: import a source model into the open Blender scene, give it PBR and glass
materials, turn it into game axes (x right, y up, -z toward the muzzle) at the rifle's scale and stand it on a rail.

spec = {
  'key': 'reflex',                       # attachment id (optic:<key>)
  'file': '.../Romeo3.obj' | '.fbx',
  'unit': .01,                           # metres per source unit
  'up': (0, 0, 1),                       # source up axis (Blender coordinates after import)
  'fwd': (1, 0, 0),                      # optional source axis toward the muzzle (else back window -> front window)
  'front': 'Lens_Center',                # object or material name marking the front window
  'back': None,                          # optional object/material marking the rear window
  'glass': ['Lens_Center'],              # objects/materials drawn as glass
  'drop': ['red_dot_low'],               # objects left out (the game draws the reticle itself)
  'textures': {'base': path, 'metal': path, 'rough': path, 'normal': path, 'ao': path},
  'tint': (r, g, b, alpha),              # glass colour
  'z': -.07,                             # where its middle sits along the rail (game z)
}
Returns (object, window_centre, rear_z) in game coordinates; the caller parents it and adds sight nodes.
"""
import bpy, bmesh, mathutils
V = mathutils.Vector


def _centroid(objs, name):
    pts = []
    for o in objs:
        if o.name.startswith(name):
            pts += [o.matrix_world @ v.co for v in o.data.vertices]
            continue
        mats = [i for i, m in enumerate(o.data.materials) if m and m.name.startswith(name)]
        if mats:
            for p in o.data.polygons:
                if p.material_index in mats:
                    pts += [o.matrix_world @ o.data.vertices[i].co for i in p.vertices]
    return sum(pts, V()) / len(pts) if pts else None


def _img(path, colour):
    im = bpy.data.images.load(path, check_existing=True)
    if not colour: im.colorspace_settings.name = 'Non-Color'
    return im


def _grade(im, grade):
    """Match an optic's finish to the rifle: grey it out by grade['desat'] and scale each channel so the body's
    median colour lands on grade['target'] (sRGB, the rifle's receiver colour). Markings keep their contrast."""
    import numpy as np
    w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(-1, 4)
    rgb = px[:, :3]; lum = rgb @ np.array([.2126, .7152, .0722], np.float32)
    rgb = rgb + (lum[:, None] - rgb) * grade.get('desat', 0)
    body = rgb[(lum > .05) & (lum < .6)]
    med = np.median(body, 0); k = np.array(grade['target'], np.float32) / np.maximum(med, 1e-3)
    px[:, :3] = np.clip(rgb * k, 0, 1)
    out = bpy.data.images.new(im.name + '_graded', w, h, alpha=True); out.pixels.foreach_set(px.ravel()); out.pack()
    out.file_format = 'PNG'
    return out


def patch_uv(faces, uvl, patch, z0, z1, across=.045):
    """Texture added parts (rail, mounts) from a clean patch of the rifle's own atlas: length along z runs down the
    patch's long side, the cross-section (x on tops and ends, height on the sides) across its short side.
    patch = (u0, u1, v0, v1)."""
    u0, u1, v0, v1 = patch
    for f in faces:
        f.normal_update(); n = f.normal
        for l in f.loops:
            c = l.vert.co
            t = c.y if abs(n.x) > .5 else c.x
            if abs(n.z) > .7: s_ = .5 + c.y / across          # end faces: height down the patch
            else: s_ = (c.z - z0) / max(z1 - z0, 1e-6)
            tt = .5 + t / across
            l[uvl].uv = (u0 + (u1 - u0) * (tt % 1.0), v0 + (v1 - v0) * min(max(s_, 0), 1))


def _rail_mount(bm, mm, rail_top, lift, z0, z1):
    """A Picatinny riser mount: a block of height `lift` on the rail, clamp jaws down both sides that wrap under the
    rail head's lower bevel, and a cross-bolt with a knob on the right. Returns the new faces."""
    faces = []
    def prism(prof, za, zb):
        vs = [bm.verts.new((x * mm, rail_top + y * mm, zz)) for zz in (za, zb) for x, y in prof]
        k = len(prof)
        fs = [bm.faces.new(vs[:k][::-1]), bm.faces.new(vs[k:])]
        fs += [bm.faces.new((vs[i], vs[(i + 1) % k], vs[k + (i + 1) % k], vs[k + i])) for i in range(k)]
        faces.extend(fs)
    L = lift / mm
    prism([(-13, 0), (13, 0), (13, L), (-13, L)], z0, z1)                                  # riser block
    jaw = [(8.8, 0), (13, 0), (13, -5), (8.2, -5), (8.2, -3.6), (9.3, -3.6), (10.8, -2)]    # right jaw, follows the head bevels
    for s in (1, -1):
        prism([(s * x, y) for x, y in (jaw if s > 0 else jaw[::-1])], z0, z1)
    import math
    def cyl(x0, x1, y, zc, r, seg=16):
        ring = lambda x: [bm.verts.new((x * mm, rail_top + (y + r * math.cos(a)) * mm, zc + r * math.sin(a) * mm))
                          for a in (2 * math.pi * i / seg for i in range(seg))]
        a, b = ring(x0), ring(x1)
        faces.append(bm.faces.new(a[::-1])); faces.append(bm.faces.new(b))
        faces.extend(bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i])) for i in range(seg))
    zc = (z0 + z1) / 2
    cyl(13, 15.5, -2.5, zc, 2.2)       # bolt
    cyl(15.5, 18.5, -2.5, zc, 4.2)     # knob
    cyl(-15, -13, -2.5, zc, 2.6, 6)    # nut
    return faces   # concave jaw outlines are fine: the exporter triangulates with Blender's loop triangles


def _pbr(name, tex):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def t(path, colour):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = _img(path, colour); return n
    if tex.get('base'):
        n = t(tex['base'], True)
        if tex.get('grade'): n.image = _grade(n.image, tex['grade'])
        nt.links.new(n.outputs['Color'], b.inputs['Base Color'])
    if tex.get('metal'):
        n = t(tex['metal'], False)
        if tex.get('metal_scale'):   # bring the optic's metalness to the rifle's (map * scale)
            mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = tex['metal_scale']
            nt.links.new(n.outputs['Color'], mm.inputs[0]); nt.links.new(mm.outputs[0], b.inputs['Metallic'])
        else: nt.links.new(n.outputs['Color'], b.inputs['Metallic'])
    elif 'metallic' in tex: b.inputs['Metallic'].default_value = tex['metallic']
    if tex.get('rough'): nt.links.new(t(tex['rough'], False).outputs['Color'], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = tex.get('roughness', .55)
    if tex.get('normal'):
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t(tex['normal'], False).outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if tex.get('ao'):   # glTF exporter picks up an occlusion map through a glTF Material Output group; keep it simple
        pass
    return m


def _glass(name, tint):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = tuple(tint[:3]) + (1,)
    b.inputs['Alpha'].default_value = tint[3]
    b.inputs['Roughness'].default_value = .05; b.inputs['Metallic'].default_value = .0
    for attr, val in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try: setattr(m, attr, val)
        except Exception: pass
    return m


def load_optic(spec, length, rail_top, finish=None):
    """finish: (material, uv patch) of the rifle, so a mount the optic needs is textured like the receiver."""
    before = set(bpy.data.objects)
    f = spec['file']
    if f.lower().endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=f)
    else: bpy.ops.wm.obj_import(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    for o in [o for o in new if o.type == 'MESH' and any(o.name.startswith(d) for d in spec.get('drop', []))]:
        bpy.data.objects.remove(o, do_unlink=True)
    new = set(o for o in bpy.data.objects if o in new)
    meshes = [o for o in bpy.data.objects if o in new and o.type == 'MESH']
    front = _centroid(meshes, spec['front'])
    back = _centroid(meshes, spec['back']) if spec.get('back') else None

    # materials: glass for the windows, PBR for the rest
    body_mat = _pbr('Optic_' + spec['key'], spec.get('textures', {}))
    glass_mat = _glass('OpticGlass_' + spec['key'], spec.get('tint', (.55, .65, .7, .22)))
    for o in meshes:
        is_glass_obj = any(o.name.startswith(g) for g in spec.get('glass', []))
        mats = list(o.data.materials)
        for i, m in enumerate(mats):
            glass = is_glass_obj or (m is not None and any(m.name.startswith(g) for g in spec.get('glass', [])))
            o.data.materials[i] = glass_mat if glass else body_mat
        if not mats: o.data.materials.append(glass_mat if is_glass_obj else body_mat)

    # one object, transforms applied
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = 'Optic_' + spec['key']
    for o in list(bpy.data.objects):
        if o in new and o is not ob and o.type != 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)

    # source -> game axes: forward from the back window (or the body's middle) to the front window
    up = V(spec['up']).normalized()
    pts = [v.co.copy() for v in ob.data.vertices]
    mid = sum(pts, V()) / len(pts)
    fwd = V(spec['fwd']) if spec.get('fwd') else (front - (back if back is not None else mid))
    fwd = (fwd - up * fwd.dot(up)).normalized()
    right = fwd.cross(up)
    Rm = mathutils.Matrix((right, up, -fwd))
    k = spec['unit'] * length / .757          # source units -> rifle units (the rifle is a 757 mm carbine)
    M = (mathutils.Matrix.Scale(k, 4) @ Rm.to_4x4())
    ob.data.transform(M)
    front_g = (M @ front)
    back_g = (M @ back) if back is not None else None
    g = [v.co for v in ob.data.vertices]
    ymin = min(c.y for c in g)
    cx = front_g.x   # centre the window over the bore (a side lever would pull a bounding-box centre off)
    cz = (min(c.z for c in g) + max(c.z for c in g)) / 2
    lift = spec.get('lift', 0)          # riser under the optic (raises the window above the iron front post)
    mm = length / 757.0
    # 'seat': how far the optic's own mount sinks below the rail top (its clamp channel wraps the rail head)
    shift = V((-cx, rail_top - ymin + lift - spec.get('seat', 0) * mm, spec['z'] - cz))
    ob.data.transform(mathutils.Matrix.Translation(shift))
    if lift:
        g = [v.co for v in ob.data.vertices]
        foot = [c for c in g if c.y < rail_top + lift + .006]
        z0, z1 = min(c.z for c in foot), max(c.z for c in foot)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(ob.data)
        n = len(ob.data.materials)
        res = _rail_mount(bm, mm, rail_top, lift, z0 + (z1 - z0) * .05, z1 - (z1 - z0) * .05)
        if finish:
            ob.data.materials.append(finish[0])
            uvl = bm.loops.layers.uv.active or bm.loops.layers.uv.new()
            patch_uv(res, uvl, finish[1], z0, z1)
        else:
            riser = bpy.data.materials.new('Riser_' + spec['key']); riser.use_nodes = True
            rb = riser.node_tree.nodes['Principled BSDF']
            rb.inputs['Base Color'].default_value = (.035, .036, .038, 1); rb.inputs['Metallic'].default_value = .7; rb.inputs['Roughness'].default_value = .5
            ob.data.materials.append(riser)
        for f in res: f.material_index = n
        bm.to_mesh(ob.data); bm.free()
    front_g += shift
    if back_g is not None: back_g += shift
    window = (front_g + back_g) / 2 if back_g is not None else front_g
    rear_z = back_g.z if back_g is not None else max(v.co.z for v in ob.data.vertices)
    print('optic', spec['key'], 'size', [round(v, 3) for v in (max(c.co.x for c in ob.data.vertices) - min(c.co.x for c in ob.data.vertices),
          max(c.co.y for c in ob.data.vertices) - min(c.co.y for c in ob.data.vertices),
          max(c.co.z for c in ob.data.vertices) - min(c.co.z for c in ob.data.vertices))], 'window', [round(v, 4) for v in window])
    return ob, window, rear_z
