"""Surface pass for the P90 GLB (adapted from wear_halberd.py): baked AO, edge wear, crevice dirt, scratches.

  python3 -I wear_p90.py in.glb <unused> out.glb

Polymer (most of the P90) wears lighter and slightly smoother at the edges, rubbed rather than chipped;
metal (from the author's metallic map, and the iron sights) wears to bright steel.

Per visible part: a second UV set (smart project) carries a baked base colour and a packed
occlusion/roughness/metal map (glTF texCoord 1). The tiling surface normal maps stay on UV 0.
Wear lives on convex edges (bevel-normal edge mask) broken up by noise; paint chips to bare steel,
dark metal lightens to worn steel, rubber scuffs grey; dirt collects where the AO is dark.
Geometry is unchanged.
"""
import sys, os, re, math, bpy, numpy as np

SRC, TEX, DST = sys.argv[1], sys.argv[2].rstrip('/'), sys.argv[3]
OUT = os.path.dirname(os.path.abspath(DST)) + '/wear'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
sc.world.light_settings.distance = .05   # AO reach in metres: crevices, not the whole gun
sc.render.bake.margin = 8

SIZE = {'P90_body': 2048, 'TopCassette': 1024, 'Irons_mesh': 512}
# base look per material: (base colour override (linear) or None, metallic, normal strength, kind)
LOOK = {'P90 body': (None, None, 1.4, 'polymer'),
        'P90 sight steel': (None, .75, 1.0, 'dark')}
KIND_ID = {'polymer': .2, 'dark': .4, 'rubber': .6, 'steel': .8}
rng = np.random.default_rng(7)


def base_name(m): return re.sub(r'\.\d+$', '', m.name)


def load(path):
    im = bpy.data.images.load(path); w, h = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4); bpy.data.images.remove(im); return a


def save(arr, path, srgb=False):
    h, w = arr.shape[:2]
    rgb = np.clip(arr[..., :3], 0, 1)
    if srgb: rgb = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - .055)
    im = bpy.data.images.new(os.path.basename(path), w, h)
    if not srgb: im.colorspace_settings.name = 'Non-Color'
    im.pixels = np.concatenate([rgb, np.ones((h, w, 1), np.float32)], -1).ravel()
    im.filepath_raw = path; im.file_format = 'JPEG'; im.save(); bpy.data.images.remove(im)


def noise(h, w, scales=(8, 24, 64), weights=(.5, .3, .2)):
    """Fractal value noise in [0,1]."""
    out = np.zeros((h, w), np.float32)
    for s, wt in zip(scales, weights):
        g = rng.random((s + 1, s + 1)).astype(np.float32)
        yi = np.linspace(0, s, h); xi = np.linspace(0, s, w)
        y0 = np.floor(yi).astype(int).clip(0, s - 1); x0 = np.floor(xi).astype(int).clip(0, s - 1)
        fy = (yi - y0)[:, None]; fx = (xi - x0)[None, :]
        fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
        a = g[y0][:, x0]; b = g[y0][:, x0 + 1]; c = g[y0 + 1][:, x0]; d = g[y0 + 1][:, x0 + 1]
        out += wt * (a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy)
    return out


def scratches(h, w, count):
    """Thin random scratch lines (anti-aliased) in [0,1]."""
    m = np.zeros((h, w), np.float32)
    for _ in range(count):
        x0, y0 = rng.random() * w, rng.random() * h
        ang = rng.random() * math.pi; ln = (.01 + .05 * rng.random()) * w
        n = int(ln) + 2; t = np.linspace(0, 1, n)
        xs = (x0 + math.cos(ang) * ln * t).astype(int); ys = (y0 + math.sin(ang) * ln * t).astype(int)
        ok = (xs >= 0) & (xs < w) & (ys >= 0) & (ys < h)
        m[ys[ok], xs[ok]] = np.maximum(m[ys[ok], xs[ok]], .4 + .6 * rng.random())
    return m


def emit_setup(m, value_socket_fn):
    """Temporarily drive the material output with an emission of some value; returns restore fn."""
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
    old = [(l.from_socket) for l in out.inputs['Surface'].links]
    em = nt.nodes.new('ShaderNodeEmission'); em.name = 'TMP_EM'
    value_socket_fn(nt, em)
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    def restore():
        nt.nodes.remove(em)
        for s in old: nt.links.new(s, out.inputs['Surface'])
    return restore


def bake_into(o, img, kind, samples):
    for s in o.material_slots:
        nt = s.material.node_tree
        t = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; t.image = img
        uvn = nt.nodes.get('BAKEUV') or nt.nodes.new('ShaderNodeUVMap'); uvn.name = 'BAKEUV'; uvn.uv_map = 'AO'
        nt.links.new(uvn.outputs['UV'], t.inputs['Vector']); nt.nodes.active = t
    sc.cycles.samples = samples
    if kind == 'AO': bpy.ops.object.bake(type='AO')
    else: bpy.ops.object.bake(type='EMIT')


for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name in SIZE]:
    for s in o.material_slots:
        if s.material: s.material = s.material.copy()
    o.data.uv_layers.new(name='AO'); o.data.uv_layers.active = o.data.uv_layers['AO']
    for ob in bpy.context.selected_objects: ob.select_set(False)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004)
    bpy.ops.object.mode_set(mode='OBJECT')
    # Cycles bakes into the ACTIVE UV set, so keep 'AO' active while baking (export order follows index, not active).
    N = SIZE[o.name]
    img = bpy.data.images.new(f'{o.name}_bake', N, N, float_buffer=True); img.colorspace_settings.name = 'Non-Color'

    def grab():
        return np.array(img.pixels[:], np.float32).reshape(N, N, 4)

    # 1 ambient occlusion
    bake_into(o, img, 'AO', 48); A = grab()[..., 0]

    # 2 edge mask: 1 - dot(bevelled normal, true normal) on convex edges
    def edge_fn(nt, em):
        bev = nt.nodes.new('ShaderNodeBevel'); bev.name = 'TMP_BEV'; bev.samples = 8; bev.inputs['Radius'].default_value = .0035
        geo = nt.nodes.new('ShaderNodeNewGeometry'); geo.name = 'TMP_GEO'
        dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.name = 'TMP_DOT'
        nt.links.new(bev.outputs['Normal'], dot.inputs[0]); nt.links.new(geo.outputs['Normal'], dot.inputs[1])
        inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.name = 'TMP_INV'; inv.inputs[0].default_value = 1
        nt.links.new(dot.outputs['Value'], inv.inputs[1])
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.name = 'TMP_MUL'; mul.inputs[1].default_value = 12
        mul.use_clamp = True
        nt.links.new(inv.outputs['Value'], mul.inputs[0]); nt.links.new(mul.outputs['Value'], em.inputs['Color'])

    def run(fn, samples):
        restores = [emit_setup(s.material, fn) for s in o.material_slots]
        bake_into(o, img, 'EMIT', samples)
        for r in restores: r()
        for s in o.material_slots:
            nt = s.material.node_tree
            for n in [n for n in nt.nodes if n.name.startswith('TMP_')]: nt.nodes.remove(n)
        return grab()

    E = run(edge_fn, 16)[..., 0]

    # 3 base colour (with the existing tiling grime) and roughness, 4 material kind id
    def socket_fn(name):
        def f(nt, em):
            b = nt.nodes['Principled BSDF']; inp = b.inputs[name]
            if inp.is_linked: nt.links.new(inp.links[0].from_socket, em.inputs['Color'])
            else:
                v = inp.default_value; em.inputs['Color'].default_value = (*v[:3], 1) if hasattr(v, '__len__') else (v, v, v, 1)
        return f

    for s in o.material_slots:  # apply colour overrides first so the bake picks them up
        lk = LOOK.get(base_name(s.material))
        if lk and lk[0]:
            b = s.material.node_tree.nodes['Principled BSDF']
            for l in list(b.inputs['Base Color'].links): s.material.node_tree.links.remove(l)
            b.inputs['Base Color'].default_value = (*lk[0], 1)
    C = run(socket_fn('Base Color'), 1)[..., :3]
    R = run(socket_fn('Roughness'), 1)[..., 1]   # ORM green, or a constant
    Mb = run(socket_fn('Metallic'), 1)[..., 0]

    def kind_fn(nt, em):
        m = nt.id_data if hasattr(nt, 'id_data') else None
    restores = []
    for s in o.material_slots:
        k = KIND_ID[LOOK.get(base_name(s.material), (None, .7, 1.5, 'dark'))[3]]
        def f(nt, em, k=k): em.inputs['Color'].default_value = (k, k, k, 1)
        restores.append(emit_setup(s.material, f))
    bake_into(o, img, 'EMIT', 1)
    for r in restores: r()
    K = grab()[..., 0]

    # compose wear
    h = w = N
    nz = noise(h, w); fine = noise(h, w, (48, 128), (.6, .4))
    edge = np.clip((E - .12) * 1.6 + (nz - .5) * 1.1 + (fine - .5) * .5, 0, 1)
    edge = edge * edge * (3 - 2 * edge)
    if o.name == 'Irons_mesh': edge *= .3   # millimetre parts: nearly every face reads as an edge
    scr = scratches(h, w, int(N * .35))
    dirt = np.clip((1 - A) * 1.3 + (nz - .5) * .4, 0, 1)
    polyk, dark = [(np.abs(K - KIND_ID[k]) < .1).astype(np.float32) for k in ('polymer', 'dark')]
    metal_px = np.clip((Mb - .35) * 3, 0, 1) * polyk + dark          # metal parts inside the body texture, and the sights
    poly = polyk * (1 - metal_px)
    wear = np.clip(edge * (.75 * poly + .85 * metal_px) + scr * (.35 * poly + .5 * metal_px), 0, 1)
    rubbed = np.clip(C * 1.7 + .035, 0, 1)                            # polymer rubbed lighter, not chipped
    bare = np.array([.30, .30, .31], np.float32)
    wear_col = rubbed * poly[..., None] + bare * metal_px[..., None]
    col = C * (1 - wear[..., None]) + wear_col * wear[..., None]
    col *= (1 - .45 * dirt[..., None] * np.array([1, 1.04, 1.15], np.float32) * (1 - wear[..., None]))   # brownish crevice dirt
    col = np.clip(col, 0, 1)
    M = np.clip(Mb * polyk + .75 * dark + wear * metal_px * .25, 0, 1)
    Rf = np.clip(R - .12 * wear * poly - .2 * wear * metal_px + .15 * dirt * (1 - wear), .05, 1)
    save(np.flipud(np.stack([col[..., 0], col[..., 1], col[..., 2]], -1)) if False else np.stack([col[..., 0], col[..., 1], col[..., 2]], -1), f'{OUT}/{o.name}_col.jpg', srgb=True)
    save(np.stack([A, Rf, M], -1), f'{OUT}/{o.name}_orm.jpg')
    print('baked', o.name, N, 'wear%', round(float((wear > .5).mean()) * 100, 1))

    # final materials: base colour + ORM from the AO UV set, tiling normal maps on UV 0
    colI = bpy.data.images.load(f'{OUT}/{o.name}_col.jpg'); ormI = bpy.data.images.load(f'{OUT}/{o.name}_orm.jpg')
    ormI.colorspace_settings.name = 'Non-Color'
    group = bpy.data.node_groups.get('glTF Material Output')
    if not group:
        group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        group.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    for s in o.material_slots:
        m = s.material; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        for n in [n for n in nt.nodes if n.name in ('BAKE', 'BAKEUV')]: nt.nodes.remove(n)
        for inp in ('Base Color', 'Metallic', 'Roughness'):
            for l in list(b.inputs[inp].links): nt.links.remove(l)
        uv1 = nt.nodes.new('ShaderNodeUVMap'); uv1.uv_map = 'AO'
        ct = nt.nodes.new('ShaderNodeTexImage'); ct.image = colI; nt.links.new(uv1.outputs['UV'], ct.inputs['Vector'])
        ot = nt.nodes.new('ShaderNodeTexImage'); ot.image = ormI; nt.links.new(uv1.outputs['UV'], ot.inputs['Vector'])
        sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(ot.outputs['Color'], sep.inputs['Color'])
        nt.links.new(ct.outputs['Color'], b.inputs['Base Color'])
        nt.links.new(sep.outputs['Green'], b.inputs['Roughness']); nt.links.new(sep.outputs['Blue'], b.inputs['Metallic'])
        b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = 1
        go = nt.nodes.new('ShaderNodeGroup'); go.node_tree = group; nt.links.new(sep.outputs['Red'], go.inputs['Occlusion'])
        lk = LOOK.get(base_name(m))
        if lk:
            for n in nt.nodes:
                if n.type == 'NORMAL_MAP': n.inputs['Strength'].default_value = lk[2]
    bpy.data.images.remove(img)
    o.data.uv_layers.active = o.data.uv_layers[0]

bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_extras=True, export_yup=True,
                          export_cameras=False, export_lights=False, export_image_format='JPEG',
                          export_jpeg_quality=88)
