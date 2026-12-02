#!/usr/bin/env python3
"""Build the first-pass Strike Zone rifle and SMG viewmodel assets."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import sys

import numpy as np

import kestrel_v7 as K
from hornet_smg import beam, box, cyl, sight_ring


@dataclass(frozen=True)
class Weapon:
    id: str
    name: str
    file: str
    receiver: tuple
    guard: tuple
    muzzle: tuple
    irons: tuple
    stock: str
    finish: tuple
    grip: tuple
    magazine: tuple | None
    style: str


# Tuples use the game's gun-local axes, with -Z toward the muzzle.
# Receiver and guard bounds are (rear Z, front Z, base Y, top Y, half-width).
WEAPONS = (
    Weapon('ar2', 'Rake7', 'rake-7', (.176, -.29, -.055, .086, .037), (-.22, -.82, -.012, .086, .043),
           (.035, -1.03), (.132, 0, -.58), 'full', (.115, .049, .022), (-.075, .132),
           ((0, -.075, -.06), .20, .32, .058, .092, 0), 'rake'),
    Weapon('ar3', 'Talon4', 'talon-4', (.177, -.27, -.054, .086, .035), (-.23, -.69, -.012, .086, .043),
           (.035, -.91), (.132, 0, -.50), 'skeleton', (.094, .108, .054), (-.074, .126),
           ((0, -.075, -.06), .22, .36, .050, .085, .055), 'talon'),
    Weapon('ar4', 'Vandal', 'vandal', (.182, -.145, -.036, .068, .036), (-.135, -.415, -.027, .077, .040),
           (.020, -.91), (.102, .08, -.38), 'wood', (.152, .063, .026), (-.067, .149),
           ((0, -.030, -.08), .24, .38, .050, .080, .09), 'vandal'),
    Weapon('smg2', 'Wasp9', 'wasp-9', (.155, -.155, -.060, .076, .034), (-.145, -.326, -.042, .076, .037),
           (.010, -.44), (.116, .14, -.12), 'compact', (.027, .038, .049), (-.079, .081),
           ((0, -.060, -.16), .30, .42, .036, .050, 0), 'wasp'),
    Weapon('smg3', 'Mauler45', 'mauler-45', (.176, -.215, -.066, .080, .039), (-.180, -.445, -.045, .064, .041),
           (.010, -.66), (.116, .14, -.20), 'wire', (.126, .064, .037), (-.083, .10),
           ((0, -.060, -.16), .24, .36, .042, .060, 0), 'mauler'),
    Weapon('smg4', 'Stinger', 'stinger', (.245, -.218, -.084, .073, .040), (-.190, -.350, -.105, .052, .043),
           (.0, -.46), (.149, .08, -.30), 'integrated', (.049, .059, .068), (-.083, -.060),
           None, 'stinger'),
)


def housing(part, bounds, bevel):
    rear, front, bottom, top, width = bounds
    K.cbox(part, -width, width, bottom, top, front, rear, bevel)


def body_parts(weapon):
    steel, frame, furniture, trim, hardware, optic = [K.Geo() for _ in range(6)]
    back, nose, floor, roof, width = weapon.receiver
    guard_back, guard_nose, guard_floor, guard_roof, guard_width = weapon.guard
    muzzle_y, muzzle_z = weapon.muzzle
    sight_y, rear_z, front_z = weapon.irons
    grip_y, grip_z = weapon.grip
    housing(frame, weapon.receiver, .011)
    housing(furniture, weapon.guard, .014)
    box(trim, 0, floor - .012, (back + nose) / 2, width * 1.72, .016, (back - nose) * .8, .003)
    for side in (-1, 1):
        box(trim, side * width, roof - .039, (back + nose) * .46, .003, .022, (back - nose) * .55, .001)
        for z in (nose + .043, back - .036):
            K.screw(hardware, side * width, floor + .026, z, .004, .002, side=side)
    slot_count = 3 if weapon.id.startswith('smg') or weapon.style == 'vandal' else 5
    for i in range(slot_count):
        z = guard_nose + (guard_back - guard_nose) * (i + 1) / (slot_count + 1)
        for side in (-1, 1):
            box(trim, side * guard_width, guard_floor + .021, z, .004, .018, .027, .001)
    cyl(steel, (0, muzzle_y, guard_nose + .024), (0, muzzle_y, muzzle_z), .016 if weapon.id.startswith('ar') else .014, 12)
    if weapon.style == 'mauler':
        cyl(steel, (0, muzzle_y, -.39), (0, muzzle_y, muzzle_z + .012), .031, 16)
        for z in (-.61, -.565, -.52, -.475, -.43):
            cyl(hardware, (0, muzzle_y, z), (0, muzzle_y, z + .008), .032, 16)
    else:
        cyl(trim, (0, muzzle_y, muzzle_z + .045), (0, muzzle_y, muzzle_z), .021, 10)
    cyl(trim, (0, muzzle_y, muzzle_z + .001), (0, muzzle_y, muzzle_z - .0006), .009, 10)

    # The visible grip contour and protective loop give the rig a consistent contact surface.
    beam(furniture, (0, grip_y + .042, grip_z - .024), (0, grip_y - .102, grip_z + .026), .051, .042)
    beam(steel, (0, grip_y + .025, grip_z - .138), (0, grip_y - .044, grip_z - .121), .010)
    beam(steel, (0, grip_y - .044, grip_z - .121), (0, grip_y - .046, grip_z - .024), .010)
    beam(hardware, (0, grip_y + .020, grip_z - .067), (0, grip_y - .023, grip_z - .076), .008)

    z = back - .008
    if weapon.stock in ('full', 'wood'):
        end = .45
        outline = [(z, .039), (z + .055, .061), (end, .056), (end, -.071), (end - .045, -.068), (z, -.020)]
        K.extrude(furniture, outline, -.031, .031, .009)
        box(trim, 0, -.077, end, .066, .138, .022, .004)
    elif weapon.stock in ('skeleton', 'wire'):
        end = .41 if weapon.stock == 'skeleton' else .37
        beam(steel, (0, .041, z), (0, .042, end), .028 if weapon.stock == 'skeleton' else .017)
        beam(steel, (0, -.029, z), (0, -.054, end), .017)
        if weapon.stock == 'skeleton':
            beam(furniture, (0, -.027, z + .04), (0, .039, end - .027), .023)
        box(trim, 0, -.079, end, .044, .134, .019, .004)
    elif weapon.stock == 'compact':
        box(trim, 0, -.081, .188, .049, .137, .067, .008)
    else:
        box(trim, 0, -.105, .265, .080, .158, .032, .007)
        beam(furniture, (0, -.092, -.311), (0, -.147, -.251), .035)
        beam(furniture, (0, -.147, -.251), (0, -.134, -.125), .035)

    # Keep the sight line inherited from the game. Give each family a readable rear silhouette.
    if weapon.style in ('rake', 'talon', 'vandal'):
        rifle_irons(weapon, steel, optic, roof, guard_roof, sight_y, rear_z, front_z)
    else:
        smg_irons(weapon, steel, optic, roof, guard_roof, sight_y, rear_z, front_z)
    if weapon.style in ('rake', 'talon'):
        for i in range(6):
            box(trim, 0, roof, -.17 - i * .048, .033, .010, .020, .002)
    if weapon.style in ('vandal', 'wasp'):
        beam(hardware, (width, roof - .024, nose + .06), (width + .016, roof - .020, nose + .039), .009)
    return (
        ('Receiver', frame, 'frame'), ('SteelFittings', steel, 'steel'), ('Furniture', furniture, 'finish'),
        ('Insets', trim, 'trim'), ('Hardware', hardware, 'hardware'), ('SightPost', optic, 'hardware'),
    )


def rifle_irons(weapon, steel, optic, roof, guard_roof, sight_y, rear_z, front_z):
    """Slim, low irons in the spirit of the Kestrel: a tapered open notch (Rake-7, Vandal) or a thin peep ring on a stem
    (Talon-4) at the rear; a thin front blade with an amber tip at the sight line, inside slim guard ears (Rake-7) or a
    hood (Vandal). The notch bottom, peep centre and blade tip all sit on the inherited sight line."""
    # rear: a narrow base rising from the receiver roof
    notch_floor = sight_y - .006
    if weapon.style == 'talon':
        box(steel, 0, roof - .004, rear_z, .022, .012, .03, .003)
        box(steel, 0, roof + .006, rear_z, .008, sight_y - .0115 - roof - .006, .008, .002)   # stem
        sight_ring(steel, sight_y, rear_z, .0125, .0092, .006, 18)
        for side in (-1, 1):                                                                  # low side guards
            beam(steel, (side * .010, roof + .004, rear_z), (side * .016, sight_y - .004, rear_z), .006, .004)
    else:
        box(steel, 0, roof - .004, rear_z, .03, .014, .028, .003)                              # low foot
        neck = notch_floor - .012
        box(steel, 0, roof + .008, rear_z, .012, neck - roof - .008 + .004, .01, .002)          # narrow upright
        box(steel, 0, neck, rear_z, .026, .006, .01, .0015)                                   # notch bar
        for side in (-1, 1):                                                                  # tapered wings
            beam(steel, (side * .0095, neck + .002, rear_z), (side * .0085, sight_y + .006, rear_z), .007, .0045)
    # front: thin blade on a slim base, amber tip on the sight line
    front_base = min(sight_y - .040, guard_roof)
    box(steel, 0, front_base, front_z, .016, sight_y - front_base - .03, .016, .002)
    beam(steel, (0, sight_y - .031, front_z), (0, sight_y - .006, front_z), .0045, .0035)
    box(optic, 0, sight_y - .006, front_z, .004, .006, .004, .0008)
    if weapon.style == 'rake':
        for side in (-1, 1):                                                                  # guard ears
            beam(steel, (side * .007, sight_y - .031, front_z), (side * .0125, sight_y + .002, front_z), .0045, .003)
    elif weapon.style == 'vandal':
        for side in (-1, 1):                                                                  # hood sides
            beam(steel, (side * .008, sight_y - .031, front_z), (side * .011, sight_y + .006, front_z), .004, .003)
        box(steel, 0, sight_y + .006, front_z, .026, .003, .012, .001)                        # hood top
    else:
        for side in (-1, 1):
            beam(steel, (side * .007, sight_y - .031, front_z), (side * .011, sight_y - .004, front_z), .004, .003)


def smg_irons(weapon, steel, optic, roof, guard_roof, sight_y, rear_z, front_z):
    """the original first-pass irons, kept for the SMGs"""
    box(steel, 0, roof - .004, rear_z, .046, .017, .047, .003)
    if weapon.style in ('rake', 'vandal', 'wasp'):
        for side in (-1, 1):
            box(steel, side * .015, sight_y - .030, rear_z, .014, .036, .017, .003)
    else:
        sight_ring(steel, sight_y, rear_z, .016, .011, .009, 14)
    front_base = min(sight_y - .040, guard_roof)
    box(steel, 0, front_base, front_z, .028, sight_y - front_base - .013, .023, .002)
    box(optic, 0, sight_y - .023, front_z, .006, .023, .006, .001)
    if weapon.style in ('vandal', 'mauler'):
        for side in (-1, 1):
            beam(steel, (side * .010, sight_y - .033, front_z), (side * .018, sight_y + .008, front_z), .007)


def magazine_parts(length, width, depth, curve):
    body, base = K.Geo(), K.Geo()
    x, z = width / 2, depth / 2
    chamfer = min(x, z) * .25
    octagon = [(-x+chamfer,-z), (x-chamfer,-z), (x,-z+chamfer), (x,z-chamfer),
               (x-chamfer,z), (-x+chamfer,z), (-x,z-chamfer), (-x,-z+chamfer)]
    count = 10 if curve else 2
    sections = [[(px, -length * i / count, pz - curve * (i / count)**2) for px, pz in octagon]
                for i in range(count + 1)]
    for index, (top, bottom) in enumerate(zip(sections, sections[1:])):
        slope = -2 * curve * (index + .5) / (count * length)
        for i, (a, b) in enumerate(octagon):
            j = (i + 1) % len(octagon)
            c, d = octagon[j]
            body.quad(top[i], top[j], bottom[j], bottom[i], 0, (d - b, slope * (a - c), a - c))
    for ring, normal in ((sections[0], (0,1,0)), (sections[-1], (0,-1,0))):
        for i in range(1, len(ring) - 1):
            body.tri(ring[0], ring[i], ring[i + 1], 0, normal)
    box(base, 0, -length - .005, -curve, width + .009, .014, depth + .010, .003)
    return body, base


def indexed_mesh(gltf, data, geometry, material, name):
    positions, normals, _ = geometry.arrays()
    vertices, indices = np.unique(np.concatenate((positions, normals), axis=1), axis=0, return_inverse=True)
    return {'name': name, 'primitives': [{
        'attributes': {
            'POSITION': K.add_acc(gltf, data, vertices[:, :3], 'VEC3', 34962),
            'NORMAL': K.add_acc(gltf, data, vertices[:, 3:], 'VEC3', 34962),
        },
        'indices': K.add_acc(gltf, data, indices.astype(np.uint16), 'SCALAR', 34963),
        'material': material,
        'mode': 4,
    }]}


def build(weapon, path):
    materials = {
        'frame': ((.081, .094, .107), .60, .48),
        'steel': ((.039, .046, .055), .70, .46),
        'finish': (weapon.finish, .06, .76),
        'trim': ((.019, .024, .031), .08, .82),
        'hardware': ((.208, .225, .242), .72, .43),
        'mag': ((.059, .065, .073), .44, .57),
        'cassette': ((.078, .117, .126), .15, .38),
    }
    gltf = {'asset': {'version': '2.0', 'generator': 'Strike Zone rifle_smg_batch.py'},
            'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': weapon.name, 'children': []}],
            'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    buffer = bytearray()
    nodes = gltf['nodes']
    material_indices = {}
    for name, (color, metallic, roughness) in materials.items():
        material_indices[name] = len(gltf['materials'])
        gltf['materials'].append({'name': name, 'pbrMetallicRoughness': {
            'baseColorFactor': [*color, 1], 'metallicFactor': metallic, 'roughnessFactor': roughness}})
    gltf['scenes'][0]['extras'] = {'weapon': weapon.id, 'flash': [.05, .05, .088]}

    def node(name, parent=0, **properties):
        children = nodes[parent].setdefault('children', [])
        index = len(nodes)
        children.append(index)
        nodes.append({'name': name, **properties})
        return index

    def mesh(name, geo, material, parent=0):
        index = len(gltf['meshes'])
        gltf['meshes'].append(indexed_mesh(gltf, buffer, geo, material_indices[material], name))
        return node(name, parent, mesh=index)

    for name, geo, material in body_parts(weapon):
        mesh(name, geo, material)
    sight_y, rear_z, front_z = weapon.irons
    muzzle_y, muzzle_z = weapon.muzzle
    grip_y, grip_z = weapon.grip
    back, nose, bottom, _, _ = weapon.guard
    support_z = nose * .55 + back * .45
    for name, position in {
        'Sight': (0, sight_y, rear_z), 'SightFront': (0, sight_y, front_z), 'Muzzle': (0, muzzle_y, muzzle_z),
        'Grip_R': (0, grip_y - .041, grip_z),
        'Grip_L': (0, bottom - .004, support_z),
        'Elbow_R': (.22, -.32, .49), 'Elbow_L': (-.33, -.19, .06 if weapon.id.startswith('ar') else .03),
    }.items():
        node(name, translation=list(position))

    if weapon.magazine:
        offset, length, extended, width, depth, curve = weapon.magazine
        gltf['scenes'][0]['extras']['magazine'] = [length, extended]
        rig = node('MagazineRig')
        magazine = node('Magazine', rig, translation=list(offset))
        for name, geometry, material in zip(('MagazineBody', 'MagazinePlate'),
                                           magazine_parts(length, width, depth, curve), ('mag', 'trim')):
            mesh(name, geometry, material, magazine)
        node('ReloadGrip', magazine, translation=[-width / 2, -length * .65, -curve * .43])
    else:
        # The Stinger has a top cassette in the art and no legacy under-body magazine mesh.
        cassette = node('TopCassetteRig', translation=[0, .078, -.045])
        panel, clips = K.Geo(), K.Geo()
        box(panel, 0, 0, 0, .065, .035, .355, .010)
        for z in (-.155, .155):
            box(clips, 0, -.002, z, .070, .040, .041, .005)
        mesh('TopCassette', panel, 'cassette', cassette)
        mesh('CassetteClips', clips, 'trim', cassette)
        node('ReloadGrip', cassette, translation=[-.033, .030, .069])

    K.save(path, gltf, buffer)
    triangles = sum(gltf['accessors'][p['indices']]['count'] // 3
                    for m in gltf['meshes'] for p in m['primitives'])
    print(f'{path.name}: {triangles} triangles, {path.stat().st_size:,} bytes')


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets')
    requested = set(sys.argv[2:])
    if requested - {weapon.id for weapon in WEAPONS}:
        raise SystemExit(f'Unknown weapon IDs: {sorted(requested - {weapon.id for weapon in WEAPONS})}')
    output.mkdir(parents=True, exist_ok=True)
    for weapon in WEAPONS:
        if not requested or weapon.id in requested:
            build(weapon, output / f'szd-{weapon.file}.glb')
