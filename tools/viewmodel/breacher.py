#!/usr/bin/env python3
"""Build the original Breacher first-person art for the Three.js preview."""
import sys

import kestrel_v7 as K
from hornet_smg import beam, box, cyl
from sidearm_p9 import mesh_for


# The art shares the legacy camera space and muzzle and sight anchors.
MUZZLE = (0, .05, -.82)
REAR = (0, .1, .02)
FRONT = (0, .1, -.8)
PORT = (0, -.04, -.105)
MATERIALS = {
    'receiver': ('Breacher receiver', [.078, .085, .091], .55, .47),
    'steel': ('Barrel and fittings', [.035, .041, .047], .58, .46),
    'furniture': ('Dark walnut furniture', [.15, .071, .036], 0, .74),
    'rubber': ('Grip ribs and pad', [.037, .029, .025], 0, .83),
    'inset': ('Recesses', [.015, .017, .019], .15, .76),
    'bead': ('Front sight bead', [.73, .48, .12], .13, .46),
    'shell': ('Shell prop', [.48, .055, .026], 0, .55),
    'base': ('Shell prop base', [.53, .33, .11], .48, .54),
}


def build_parts():
    parts = {key: K.Geo() for key in MATERIALS}
    receiver, steel = parts['receiver'], parts['steel']
    furniture, rubber = parts['furniture'], parts['rubber']
    inset = parts['inset']
    K.cbox(receiver, -.039, .039, -.033, .072, -.175, .155, .014)
    box(inset, -.0385, .016, -.040, .004, .031, .15, .001)
    box(steel, -.041, .026, -.046, .004, .013, .124, .001)
    for z in (-.138, .107):
        K.screw(steel, -.039, -.001, z, .005, .002)
    box(inset, 0, -.0345, PORT[2], .050, .003, .097, .001)

    cyl(steel, (0, .05, -.142), MUZZLE, .021, 18)
    cyl(inset, (0, .05, MUZZLE[2] - .0004), (0, .05, MUZZLE[2]), .014, 18)
    cyl(steel, (0, 0, -.164), (0, 0, -.735), .018, 14)
    cyl(steel, (0, 0, -.710), (0, 0, -.739), .020, 14)
    box(steel, 0, -.014, -.682, .041, .074, .029, .005)
    K.cbox(furniture, -.036, .036, -.027, .041, -.532, -.297, .016)
    for z in (-.500, -.463, -.426, -.389, -.352, -.315):
        for side in (-1, 1):
            box(rubber, side * .034, -.011, z, .008, .038, .012, .002)

    stock = [(.139, .049), (.235, .064), (.370, .053), (.373, -.077), (.247, -.057), (.145, -.026)]
    K.extrude(furniture, stock, -.032, .032, .007)
    K.cbox(rubber, -.033, .033, -.077, .053, .364, .384, .005)
    beam(furniture, (0, -.025, .107), (0, -.166, .157), .052, .044)
    for p, q in (
        ((0, -.038, -.017), (0, -.100, -.004)),
        ((0, -.100, -.004), (0, -.108, .086)),
        ((0, -.108, .086), (0, -.066, .119)),
    ):
        beam(steel, p, q, .012)
    beam(steel, (0, -.037, .051), (0, -.071, .045), .008)

    box(steel, 0, .066, REAR[2], .047, .012, .034, .003)
    for side in (-1, 1):
        box(steel, side * .016, .074, REAR[2], .011, .029, .022, .002)
    box(steel, 0, .071, FRONT[2], .013, .024, .016, .002)
    cyl(parts['bead'], (0, .094, FRONT[2]), FRONT, .0035, 10)

    # A tiny animated prop in its own space, oriented along the loading path.
    cyl(parts['shell'], (0, 0, .003), (0, 0, -.026), .008, 10)
    cyl(parts['base'], (0, 0, .010), (0, 0, .002), .009, 10)
    return parts


def main(dst):
    gltf = {
        'asset': {'version': '2.0', 'generator': 'Strike Zone breacher.py'},
        'scene': 0, 'scenes': [{'nodes': [0], 'extras': {'weapon': 'sg', 'flash': [.062, .062, .105]}}],
        'nodes': [{'name': 'Breacher', 'children': []}],
        'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': [],
    }
    data = bytearray()
    nodes = gltf['nodes']

    def add(parent, node):
        nodes[parent]['children'].append(len(nodes))
        nodes.append(node)
        return len(nodes) - 1

    for name, xyz in (('Sight', REAR), ('SightFront', FRONT), ('Muzzle', MUZZLE), ('LoadPort', PORT)):
        add(0, {'name': name, 'translation': list(xyz)})
    shell = add(0, {'name': 'ShellRig', 'children': []})
    for key, parts in build_parts().items():
        label, colour, metal, rough = MATERIALS[key]
        index = len(gltf['meshes'])
        gltf['materials'].append({'name': label, 'pbrMetallicRoughness': {
            'baseColorFactor': colour + [1.0], 'metallicFactor': metal, 'roughnessFactor': rough,
        }})
        gltf['meshes'].append(mesh_for(gltf, data, parts, index, label))
        add(shell if key in ('shell', 'base') else 0, {'name': label, 'mesh': index})
    K.save(dst, gltf, data)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets/szd-breacher.glb')
