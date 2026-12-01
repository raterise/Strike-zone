#!/usr/bin/env python3
"""Build prototype/assets/szd-vector-marksman.glb: the Vector Marksman (weapon id 'dmr2') for the Three.js viewmodel preview.

  python3 tools/viewmodel/vector_marksman.py prototype/assets/szd-vector-marksman.glb

An original semi-automatic marksman rifle: tan polymer chassis, octagonal slotted hand guard over a gas tube,
side charging handle, adjustable cheek-piece stock, a compact 2.6x scope on tall mounts and a slotted flash hider.
Gun-local coordinates of GUNB.dmr (src/d10_guns.js, variant dmr2): metres, -z forward, y up.

Nodes the viewmodel probe needs: Vector (root), Sight, SightFront, Muzzle, MagazineRig > Magazine > MagazineBody, MagazinePlate.
The scope tube is part of the mesh; the legacy gun hides while scoped and so does this model.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K
import gunkit as G

MATS = {
    'body': ('Vector receiver', [.050, .054, .060], .55, .46),
    'tan': ('Vector chassis', [.300, .235, .140], 0.0, .62),
    'detail': ('Vector exterior details', [.018, .018, .020], .30, .55),
    'scope': ('Vector scope housing', [.040, .042, .046], .55, .40),
    'glass': ('Vector lens', [.05, .12, .16], .10, .08, [.01, .03, .04]),
    'steel': ('Vector steel', [.22, .23, .25], .85, .30),
    'mag': ('Vector magazine', [.034, .035, .040], .30, .50),
    'plate': ('Vector magazine base plate', [.025, .025, .028], .20, .60),
}
SIGHT = (0.0, 0.145, 0.17)
FRONT = (0.0, 0.145, -0.27)
MUZZLE = (0.0, 0.03, -1.02)
MAG_OFFSET = (0.0, -0.03, -0.06)
MAG_LEN, MAG_LEN_EXT = 0.10, 0.17
MAG_HX, MAG_HZ = 0.025, 0.040


def build_parts():
    P = {k: K.Geo() for k in MATS}
    # upper receiver in tan, lower in steel grey, long ejection port and charging handle
    K.cbox(P['tan'], -.034, .034, -.008, .07, -.24, .12, .012)
    K.cbox(P['body'], -.030, .030, -.06, -.008, -.14, .15, .008)
    K.cbox(P['body'], -.031, .031, -.082, -.05, -.095, -.025, .006)         # magwell
    G.box(P['detail'], .0345, .02, -.04, .004, .03, .14, .001)             # ejection port
    G.box(P['detail'], -.0345, .02, -.01, .004, .03, .06, .001)
    G.box(P['steel'], -.044, .04, .085, .028, .012, .02, .002)             # left charging handle
    G.box(P['steel'], -.058, .036, .085, .008, .02, .03, .002)
    # octagonal slotted hand guard, gas block and slim barrel
    G.cyl(P['tan'], (0, .026, -.24), (0, .026, -.64), .046, 8)
    for k in range(6):
        for s in (-1, 1):
            G.box(P['detail'], s * .045, .018, -.30 - k * .055, .006, .022, .03, .001)
    G.box(P['detail'], 0, -.03, -.46, .04, .008, .24, .001)
    G.cyl(P['steel'], (0, .026, -.64), (0, .026, -.94), .016, 12)
    G.box(P['steel'], 0, .006, -.655, .036, .036, .035, .003)              # gas block
    G.cyl(P['steel'], (0, .062, -.64), (0, .062, -.32), .007, 8)            # gas tube
    # flash hider
    G.cyl(P['body'], (0, .03, -.94), (0, .03, -1.0), .021, 12)
    G.cyl(P['detail'], (0, .03, -1.0), (0, .03, -1.02), .024, 12)
    for s in (-1, 1):
        G.box(P['steel'], s * .021, .03, -.975, .004, .036, .03, .001)
    # top rail
    K.cbox(P['detail'], -.016, .016, .068, .08, -.36, .12, .004)
    for k in range(16):
        G.box(P['steel'], 0, .066, .105 - k * .03, .036, .004, .008, .001)
    # pistol grip and guard
    G.beam(P['tan'], (0, -.055, .105), (0, -.19, .15), .05, .046)
    zf, zr = -.03, .07
    K.cbox(P['detail'], -.025, .025, -.064, -.036, zf, zr, .008)
    G.box(P['detail'], 0, -.108, zf, .012, .05, .012, .002)
    G.box(P['detail'], 0, -.116, (zf + zr) / 2, .012, .01, zr - zf, .002)
    G.box(P['detail'], 0, -.098, zr, .012, .04, .012, .002)
    G.beam(P['steel'], (0, -.064, .02), (0, -.098, .012), .008)
    # buffer tube and adjustable stock with cheek-piece
    G.cyl(P['detail'], (0, .012, .12), (0, .012, .30), .026, 12)
    stock = [(.20, .05), (.32, .056), (.46, .052), (.47, -.09), (.40, -.105), (.30, -.04), (.20, -.03)]
    K.extrude(P['tan'], stock, -.027, .027, .008)
    K.cbox(P['tan'], -.025, .025, .052, .088, .26, .40, .01)               # adjustable cheek-piece
    G.box(P['steel'], 0, .052, .33, .012, .008, .05, .001)                  # cheek-piece rail
    K.cbox(P['detail'], -.034, .034, -.105, .09, .465, .49, .006)
    # compact 2.6x scope on tall mounts
    sc = P['scope']
    for z in (-.12, .035):
        K.cbox(P['detail'], -.019, .019, .078, .12, z - .014, z + .014, .004)
    G.cyl(sc, (0, .145, .12), (0, .145, -.20), .024, 16)
    G.cyl(sc, (0, .145, -.20), (0, .145, -.27), .034, 16)
    G.cyl(sc, (0, .145, -.20), (0, .145, -.22), .024, 16, .034)
    G.cyl(sc, (0, .145, .12), (0, .145, .17), .031, 16)
    G.cyl(sc, (0, .167, -.04), (0, .178, -.04), .012, 10)
    G.cyl(sc, (.024, .145, -.04), (.035, .145, -.04), .012, 10)
    G.cyl(P['glass'], (0, .145, -.2705), (0, .145, -.272), .030, 16)
    G.cyl(P['glass'], (0, .145, .1705), (0, .145, .172), .023, 16)
    return P


def build_mag():
    g = {'mag': K.Geo(), 'plate': K.Geo()}
    K.cbox(g['mag'], -MAG_HX, MAG_HX, -MAG_LEN, 0.0, -MAG_HZ, MAG_HZ, .004)
    K.cbox(g['plate'], -MAG_HX - .002, MAG_HX + .002, -MAG_LEN - .012, -MAG_LEN, -MAG_HZ - .002, MAG_HZ + .002, .003)
    return g


def main(dst):
    P = build_parts()
    G.write_gun(dst, generator='tools/viewmodel/vector_marksman.py', root_name='Vector', weapon='dmr2',
                legacy_model='GUNB.dmr (dmr2)', mats=MATS, parts=P,
                part_names={k: f'Vector_{k}' for k in MATS if k not in ('mag', 'plate')},
                anchors={'Sight': SIGHT, 'SightFront': FRONT, 'Muzzle': MUZZLE}, mag_geos=build_mag(),
                mag_offset=MAG_OFFSET, mag_lengths=(MAG_LEN, MAG_LEN_EXT), flash=[.036, .036, .06], flash_lead=.5)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets/szd-vector-marksman.glb')
