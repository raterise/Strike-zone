#!/usr/bin/env python3
"""Build prototype/assets/szd-halberd-50.glb: the Halberd .50 (weapon id 'snp2') for the Three.js viewmodel preview.

  python3 tools/viewmodel/halberd_50.py prototype/assets/szd-halberd-50.glb

An original anti-materiel rifle: an olive heavy receiver, a thick vented fore-end, a fluted heavy barrel ending in a
large baffled brake, splayed bipod legs, a bulky rubber-padded stock and a large 4.2x scope. Gun-local coordinates of
GUNB.dmr (src/d10_guns.js, variant snp2): metres, -z forward, y up.

Nodes the viewmodel probe needs: Halberd (root), Sight, SightFront, Muzzle, MagazineRig > Magazine > MagazineBody, MagazinePlate.
The scope tube is part of the mesh; the legacy gun hides while scoped and so does this model.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K
import gunkit as G

MATS = {
    'olive': ('Halberd receiver', [.070, .082, .050], .35, .55),
    'body': ('Halberd steel', [.050, .054, .060], .55, .46),
    'detail': ('Halberd exterior details', [.018, .018, .020], .30, .55),
    'scope': ('Halberd scope housing', [.030, .032, .036], .55, .40),
    'glass': ('Halberd lens', [.05, .12, .16], .10, .08, [.01, .03, .04]),
    'steel': ('Halberd bright steel', [.22, .23, .25], .85, .30),
    'rubber': ('Halberd rubber', [.012, .012, .014], 0.0, .90),
    'mag': ('Halberd magazine', [.034, .035, .040], .30, .50),
    'plate': ('Halberd magazine base plate', [.025, .025, .028], .20, .60),
}
SIGHT = (0.0, 0.145, 0.22)
FRONT = (0.0, 0.145, -0.40)
MUZZLE = (0.0, 0.03, -1.22)
MAG_OFFSET = (0.0, -0.03, -0.06)
MAG_LEN, MAG_LEN_EXT = 0.14, 0.22
MAG_HX, MAG_HZ = 0.035, 0.055


def build_parts():
    P = {k: K.Geo() for k in MATS}
    # heavy receiver and magwell
    K.cbox(P['olive'], -.043, .043, -.04, .08, -.28, .15, .016)
    K.cbox(P['body'], -.037, .037, -.07, -.04, -.115, -.005, .006)
    for s in (-1, 1):
        G.box(P['detail'], s * .0435, .0, -.06, .004, .06, .16, .001)
    G.box(P['steel'], .045, .05, .08, .014, .02, .06, .002)                 # bolt handle
    G.cyl(P['steel'], (.045, .058, .08), (.09, .058, .105), .009, 8)
    G.cyl(P['steel'], (.09, .058, .105), (.106, .058, .11), .016, 10)
    # thick vented fore-end
    fore = [(-.76, .02), (-.74, .07), (-.30, .074), (-.26, .05), (-.26, -.03), (-.34, -.04), (-.74, -.03)]
    K.extrude(P['olive'], fore, -.05, .05, .012)
    for k in range(6):
        for s in (-1, 1):
            G.box(P['detail'], s * .051, .012, -.36 - k * .06, .004, .03, .034, .001)
    # fluted heavy barrel, collar and big baffled brake
    G.cyl(P['steel'], (0, .03, -.76), (0, .03, -1.08), .024, 14)
    G.cyl(P['body'], (0, .03, -.76), (0, .03, -.90), .029, 14)
    for k in range(5):
        G.box(P['detail'], 0, .004, -.92 - k * .03, .054, .006, .014, .001)
    K.cbox(P['body'], -.037, .037, -.005, .065, -1.22, -1.08, .008)
    for k in range(3):
        for s in (-1, 1):
            G.box(P['detail'], s * .0375, .012, -1.12 - k * .035, .004, .04, .016, .001)
    G.box(P['detail'], 0, .0645, -1.15, .05, .004, .1, .001)
    # top rail
    K.cbox(P['detail'], -.02, .02, .08, .094, -.34, .13, .005)
    for k in range(16):
        G.box(P['steel'], 0, .078, .115 - k * .03, .04, .004, .008, .001)
    # bipod: hinge, splayed legs and feet
    G.box(P['body'], 0, -.04, -.62, .09, .02, .05, .003)
    for s in (-1, 1):
        G.beam(P['body'], (s * .03, -.03, -.62), (s * .12, -.30, -.68), .02)
        G.box(P['rubber'], s * .12, -.318, -.68, .05, .018, .06, .004)
    # pistol grip, guard and trigger
    G.beam(P['rubber'], (0, -.05, .11), (0, -.19, .155), .052, .048)
    zf, zr = -.03, .075
    K.cbox(P['detail'], -.026, .026, -.074, -.044, zf, zr, .008)
    G.box(P['detail'], 0, -.116, zf, .012, .05, .012, .002)
    G.box(P['detail'], 0, -.124, (zf + zr) / 2, .012, .01, zr - zf, .002)
    G.box(P['detail'], 0, -.106, zr, .012, .04, .012, .002)
    G.beam(P['steel'], (0, -.074, .02), (0, -.108, .012), .008)
    # bulky stock with rubber pad and monopod
    stock = [(.15, .08), (.30, .082), (.48, .07), (.49, -.11), (.42, -.13), (.30, -.05), (.15, -.04)]
    K.extrude(P['olive'], stock, -.034, .034, .01)
    K.cbox(P['rubber'], -.04, .04, -.13, .105, .485, .52, .008)
    G.cyl(P['steel'], (0, -.11, .36), (0, -.2, .37), .012, 8)
    G.box(P['rubber'], 0, -.215, .37, .03, .016, .04, .003)
    # large 4.2x scope on tall rings
    sc = P['scope']
    for z in (-.14, .05):
        K.cbox(P['detail'], -.024, .024, .09, .122, z - .018, z + .018, .005)
    G.cyl(sc, (0, .145, .16), (0, .145, -.30), .03, 18)
    G.cyl(sc, (0, .145, -.30), (0, .145, -.40), .045, 18)
    G.cyl(sc, (0, .145, -.30), (0, .145, -.32), .03, 18, .045)
    G.cyl(sc, (0, .145, .16), (0, .145, .22), .037, 18)
    G.cyl(sc, (0, .178, -.06), (0, .192, -.06), .015, 10)
    G.cyl(sc, (.03, .145, -.06), (.044, .145, -.06), .015, 10)
    G.cyl(P['glass'], (0, .145, -.4005), (0, .145, -.402), .041, 18)
    G.cyl(P['glass'], (0, .145, .2205), (0, .145, .222), .032, 18)
    return P


def build_mag():
    g = {'mag': K.Geo(), 'plate': K.Geo()}
    K.cbox(g['mag'], -MAG_HX, MAG_HX, -MAG_LEN, 0.0, -MAG_HZ, MAG_HZ, .004)
    K.cbox(g['plate'], -MAG_HX - .002, MAG_HX + .002, -MAG_LEN - .012, -MAG_LEN, -MAG_HZ - .002, MAG_HZ + .002, .003)
    return g


def main(dst):
    P = build_parts()
    G.write_gun(dst, generator='tools/viewmodel/halberd_50.py', root_name='Halberd', weapon='snp2',
                legacy_model='GUNB.dmr (snp2)', mats=MATS, parts=P,
                part_names={k: f'Halberd_{k}' for k in MATS if k not in ('mag', 'plate')},
                anchors={'Sight': SIGHT, 'SightFront': FRONT, 'Muzzle': MUZZLE}, mag_geos=build_mag(),
                mag_offset=MAG_OFFSET, mag_lengths=(MAG_LEN, MAG_LEN_EXT), flash=[.062, .062, .12], flash_lead=.5)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets/szd-halberd-50.glb')
