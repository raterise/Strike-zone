#!/usr/bin/env python3
"""Build the Riot-12 and Scatter art without changing their in-game reload rules."""

from pathlib import Path
import sys

import kestrel_v7 as K
from hornet_smg import beam, box, cyl
from rifle_smg_batch import indexed_mesh, magazine_parts


PALETTE = {
    'receiver': ((.086, .094, .10), .60, .49),
    'steel': ((.039, .048, .056), .69, .42),
    'trim': ((.021, .025, .028), .10, .82),
    'riot': ((.063, .075, .059), .08, .76),
    'wood': ((.141, .065, .028), .03, .72),
    'sight': ((.58, .47, .22), .22, .53),
    'shell': ((.44, .041, .021), .06, .61),
    'brass': ((.52, .33, .12), .45, .54),
}
RIOT_MUZZLE = (0, .05, -.82)
SCATTER_MUZZLE = (0, .03, -.82)
HINGE = (0, .005, -.130)


def riot_geometry():
    receiver, steel, furniture, trim, sight = [K.Geo() for _ in range(5)]
    K.cbox(receiver, -.040, .040, -.045, .079, -.232, .165, .012)
    K.cbox(trim, -.034, .034, -.086, -.031, -.126, .032, .009)
    K.cbox(furniture, -.039, .039, -.032, .070, -.545, -.193, .014)
    for side in (-1, 1):
        box(trim, side * .040, .022, -.033, .003, .028, .166, .001)
        for z in (-.510, -.453, -.396, -.339, -.282, -.225):
            box(trim, side * .039, .004, z, .008, .032, .019, .002)
        K.screw(steel, side * .038, -.011, .083, .005, .002, side=side)
    for i in range(7):
        box(trim, 0, .072, -.08 - i * .044, .032, .010, .018, .002)
    cyl(steel, (0, .05, -.501), RIOT_MUZZLE, .021, 16)
    cyl(steel, (0, 0, -.515), (0, 0, -.713), .014, 12)
    cyl(trim, (0, .05, -.782), RIOT_MUZZLE, .026, 12)
    beam(furniture, (0, -.039, .076), (0, -.178, .124), .054, .043)
    beam(steel, (0, -.060, -.039), (0, -.111, -.027), .013)
    beam(steel, (0, -.111, -.027), (0, -.119, .073), .013)
    beam(furniture, (0, .032, .144), (0, .040, .382), .047)
    beam(furniture, (0, -.010, .163), (0, -.053, .382), .025)
    box(trim, 0, -.068, .388, .058, .131, .023, .005)
    box(steel, 0, .070, .02, .051, .013, .032, .003)
    for side in (-1, 1):
        box(steel, side * .015, .078, .02, .011, .025, .021, .002)
    box(steel, 0, .069, -.8, .017, .027, .018, .002)
    box(sight, 0, .094, -.8, .0055, .006, .006, .0015)
    return (
        ('Receiver', receiver, 'receiver'), ('Metal', steel, 'steel'), ('Furniture', furniture, 'riot'),
        ('Insets', trim, 'trim'), ('Bead', sight, 'sight'),
    )


def scatter_geometry():
    base, metal, wood, pad = [K.Geo() for _ in range(4)]
    K.cbox(base, -.048, .048, -.059, .061, -.151, .126, .014)
    for side in (-1, 1):
        K.screw(metal, side * .047, -.006, -.111, .009, .002, side=side)
        box(metal, side * .048, -.004, -.007, .003, .026, .114, .001)
    stock = [(.107, .024), (.193, .039), (.442, .056), (.459, -.063),
             (.398, -.093), (.174, -.083), (.107, -.042)]
    K.extrude(wood, stock, -.033, .033, .011)
    box(pad, 0, -.092, .447, .069, .147, .023, .005)
    beam(wood, (0, -.030, .072), (0, -.151, .155), .053, .047)
    beam(metal, (0, -.047, -.083), (0, -.100, -.054), .011)
    beam(metal, (0, -.100, -.054), (0, -.105, .071), .011)
    beam(metal, (0, -.048, -.007), (0, -.083, -.013), .008)
    box(metal, 0, .057, .02, .047, .017, .032, .003)
    for side in (-1, 1):
        box(metal, side * .015, .072, .02, .010, .019, .019, .002)

    barrels, guard, rib, bead = [K.Geo() for _ in range(4)]
    for side in (-1, 1):
        cyl(barrels, (side*.024, .03, -.147), (side*.024, .03, -.808), .023, 16)
        cyl(rib, (side*.024, .03, -.783), (side*.024, .03, -.815), .024, 14)
    box(rib, 0, .050, -.458, .017, .011, .692, .003)
    outline = [(-.563, .020), (-.201, .024), (-.192, -.019), (-.244, -.044), (-.512, -.042), (-.562, -.020)]
    K.extrude(guard, outline, -.043, .043, .009)
    for side in (-1, 1):
        box(rib, side * .042, -.022, -.379, .004, .012, .249, .002)
    cyl(bead, (0, .058, -.78), (0, .080, -.78), .0035, 10)
    return (
        (('Receiver', base, 'receiver'), ('Fittings', metal, 'steel'), ('Stock', wood, 'wood'), ('Pad', pad, 'trim')),
        (('Barrels', barrels, 'steel'), ('Fore-end', guard, 'wood'), ('Rib', rib, 'trim'), ('Bead', bead, 'sight')),
    )


def build(dst, riot):
    name, weapon = ('Riot12', 'sg2') if riot else ('Scatter', 'sg3')
    nodes = [{'name': name, 'children': []}]
    gltf = {'asset': {'version': '2.0', 'generator': 'Strike Zone shotgun_batch.py'},
            'scene': 0, 'scenes': [{'nodes': [0], 'extras': {'weapon': weapon}}],
            'nodes': nodes, 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    data = bytearray()
    materials = {}
    for key, (rgb, metal, roughness) in PALETTE.items():
        materials[key] = len(gltf['materials'])
        gltf['materials'].append({'name': key, 'pbrMetallicRoughness': {
            'baseColorFactor': [*rgb, 1], 'metallicFactor': metal, 'roughnessFactor': roughness}})

    def add(label, parent=0, **properties):
        index = len(nodes)
        nodes[parent].setdefault('children', []).append(index)
        nodes.append({'name': label, **properties})
        return index

    def mesh(label, geometry, material, parent=0, **properties):
        index = len(gltf['meshes'])
        gltf['meshes'].append(indexed_mesh(gltf, data, geometry, materials[material], label))
        return add(label, parent, mesh=index, **properties)

    def mark(label, xyz, parent=0):
        return add(label, parent, translation=list(xyz))

    aim_height = .1 if riot else .08
    mark('Sight', (0, aim_height, .02))
    mark('Grip_R', (0, -.126, .10 if riot else .13))
    mark('Elbow_L', (-.34, -.15, .035))
    mark('Elbow_R', (.22, -.32, .48))
    if riot:
        for label, geometry, material in riot_geometry():
            mesh(label, geometry, material)
        mark('Muzzle', RIOT_MUZZLE)
        mark('SightFront', (0, aim_height, -.80))
        mark('Grip_L', (0, -.036, -.37))
        rig = add('MagazineRig')
        mag = mark('Magazine', (0, -.03, -.06), rig)
        body, base = magazine_parts(.14, .06, .09, 0)
        mesh('MagazineBody', body, 'steel', mag)
        mesh('MagazinePlate', base, 'trim', mag)
        mark('ReloadGrip', (-.030, -.10, 0), mag)
        gltf['scenes'][0]['extras']['magazine'] = [.14, .24]
    else:
        fixed, moving = scatter_geometry()
        for label, geometry, material in fixed:
            mesh(label, geometry, material)
        action = mark('BreakActionRig', HINGE)
        moving_space = mark('BarrelSpace', (-HINGE[0], -HINGE[1], -HINGE[2]), action)
        for label, geometry, material in moving:
            mesh(label, geometry, material, moving_space)
        mark('Muzzle', SCATTER_MUZZLE, moving_space)
        mark('SightFront', (0, aim_height, -.78), moving_space)
        mark('Grip_L', (0, -.047, -.36), moving_space)
        mark('Breech_L', (-.024, .03, -.148), moving_space)
        mark('Breech_R', (.024, .03, -.148), moving_space)
        shell_rig = add('ShellRig')
        shell, brass = K.Geo(), K.Geo()
        cyl(shell, (0, 0, .004), (0, 0, -.024), .008, 10)
        cyl(brass, (0, 0, .010), (0, 0, .004), .009, 10)
        mesh('Shell', shell, 'shell', shell_rig)
        mesh('ShellBase', brass, 'brass', shell_rig)
        mark('ReloadGrip', (-.010, -.004, .002), shell_rig)
    K.save(dst, gltf, data)
    triangles = sum(gltf['accessors'][p['indices']]['count'] // 3 for mesh in gltf['meshes'] for p in mesh['primitives'])
    print(f'{dst.name}: {triangles} triangles, {dst.stat().st_size:,} bytes')


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets')
    output.mkdir(parents=True, exist_ok=True)
    build(output / 'szd-riot-12.glb', riot=True)
    build(output / 'szd-scatter.glb', riot=False)
