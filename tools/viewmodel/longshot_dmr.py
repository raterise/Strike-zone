#!/usr/bin/env python3
"""Build prototype/assets/szd-longshot-dmr.glb: the Longshot DMR (weapon id 'dmr') for the Three.js viewmodel preview.

  python3 tools/viewmodel/longshot_dmr.py prototype/assets/szd-longshot-dmr.glb

An original designated-marksman rifle: skeletonised thumbhole-free stock with a cheek riser, a long fluted
barrel under a slim slotted fore-end, a ported brake and a low-profile fixed 3x scope. It uses the legacy gun-local
coordinates of GUNB.dmr (src/d10_guns.js), so the existing ADS, magazine and hand maths line up with it.

Nodes the viewmodel probe needs: Longshot (root), Sight (scope eyepiece axis), SightFront (objective axis),
Muzzle, MagazineRig (identity at rest) > Magazine > MagazineBody, MagazinePlate.
The scope tube is part of the mesh: the legacy gun hides while scoped, and so does this model.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kestrel_v7 as K
import gunkit as G

MATS = {  # key: (name, baseColor, metallic, roughness[, emissive])
    'body': ('Longshot receiver', [.050, .054, .060], .55, .46),
    'wood': ('Longshot stock', [.150, .095, .052], 0.0, .70),
    'detail': ('Longshot exterior details', [.018, .018, .020], .30, .55),
    'scope': ('Longshot scope housing', [.032, .034, .038], .55, .40),
    'glass': ('Longshot lens', [.05, .12, .16], .10, .08, [.01, .03, .04]),
    'steel': ('Longshot steel', [.22, .23, .25], .85, .30),
    'mag': ('Longshot magazine', [.034, .035, .040], .30, .50),
    'plate': ('Longshot magazine base plate', [.025, .025, .028], .20, .60),
}

SIGHT = (0.0, 0.145, 0.19)        # legacy sightY .145: the scope axis, at the eyepiece
FRONT = (0.0, 0.145, -0.32)       # objective
MUZZLE = (0.0, 0.03, -1.02)       # legacy m.muzzle (bz-.04)
MAG_OFFSET = (0.0, -0.03, -0.06)  # legacy m.mag
MAG_LEN, MAG_LEN_EXT = 0.10, 0.17 # legacy m.mg / m.mgx lengths
MAG_HX, MAG_HZ = 0.025, 0.040     # legacy width .05, depth .08


def build_parts():
    P = {k: K.Geo() for k in MATS}
    b = P['body']
    # receiver and magwell
    K.cbox(b, -.035, .035, -.03, .07, -.26, .16, .014)
    K.cbox(b, -.031, .031, -.052, -.03, -.095, -.025, .006)
    for s in (-1, 1):
        G.box(P['detail'], s * .0355, .0, -.04, .004, .05, .12, .001)       # side plate
        G.box(P['detail'], s * .0355, .035, .07, .004, .018, .05, .001)
    G.box(P['steel'], .037, .045, .06, .012, .018, .05, .002)               # bolt handle root
    G.cyl(P['steel'], (.037, .052, .06), (.07, .052, .075), .008, 8)
    G.cyl(P['steel'], (.07, .052, .075), (.083, .052, .078), .013, 10)
    # fore-end: slim tapered, slotted
    fore = [(-.62, .02), (-.60, .062), (-.27, .066), (-.25, .04), (-.25, -.02), (-.30, -.032), (-.60, -.02)]
    K.extrude(P['wood'], fore, -.036, .036, .01)
    for k in range(5):
        for s in (-1, 1):
            G.box(P['detail'], s * .0365, .008, -.34 - k * .052, .004, .022, .028, .001)
    # fluted barrel with sleeve and ported brake
    G.cyl(P['steel'], (0, .03, -.60), (0, .03, -.93), .017, 12)
    G.cyl(P['body'], (0, .03, -.62), (0, .03, -.84), .021, 12)
    for k in range(4):
        G.box(P['detail'], 0, .014, -.66 - k * .05, .044, .006, .012, .001)
    G.cyl(P['steel'], (0, .03, -.93), (0, .03, -.995), .024, 12)
    G.cyl(P['body'], (0, .03, -.995), (0, .03, -1.02), .02, 12)
    for k in range(3):
        G.box(P['detail'], 0, .052, -.94 - k * .02, .05, .008, .008, .001)
    # top rail
    K.cbox(b, -.015, .015, .066, .078, -.30, .12, .004)
    for k in range(14):
        G.box(P['detail'], 0, .066, .10 - k * .03, .034, .004, .008, .001)
    # trigger guard, pistol grip
    G.beam(P['wood'], (0, -.05, .10), (0, -.18, .145), .05, .046)
    zf, zr = -.03, .07
    K.cbox(P['detail'], -.025, .025, -.062, -.034, zf, zr, .008)
    G.box(P['detail'], 0, -.108, zf, .012, .05, .012, .002)
    G.box(P['detail'], 0, -.116, (zf + zr) / 2, .012, .01, zr - zf, .002)
    G.box(P['detail'], 0, -.108 + .01, zr, .012, .04, .012, .002)
    G.beam(P['steel'], (0, -.062, .02), (0, -.095, .012), .008)
    # stock: skeleton frame, cheek riser, recoil pad
    stock = [(.14, .062), (.30, .070), (.46, .06), (.465, -.10), (.40, -.115), (.30, -.04), (.14, -.03)]
    K.extrude(P['wood'], stock, -.026, .026, .008)
    K.cbox(P['wood'], -.024, .024, .06, .095, .22, .36, .01)                # cheek riser
    K.cbox(P['detail'], -.034, .034, -.115, .095, .458, .485, .006)         # recoil pad
    G.box(P['steel'], 0, -.13, .30, .014, .02, .05, .002)                   # monopod socket
    # scope: mounts, tube, bell, eyepiece, turrets
    sc = P['scope']
    for z in (-.16, .04):
        K.cbox(P['detail'], -.018, .018, .078, .118, z - .014, z + .014, .004)
    G.cyl(sc, (0, .145, .12), (0, .145, -.24), .026, 16)
    G.cyl(sc, (0, .145, -.24), (0, .145, -.32), .037, 16, .037)
    G.cyl(sc, (0, .145, -.24), (0, .145, -.255), .026, 16, .037)
    G.cyl(sc, (0, .145, .12), (0, .145, .20), .033, 16)
    G.cyl(sc, (0, .145, .20), (0, .145, .19), .033, 16, .028)
    G.cyl(sc, (0, .171, -.06), (0, .184, -.06), .013, 10)                     # elevation turret
    G.cyl(sc, (.026, .145, -.06), (.039, .145, -.06), .013, 10)               # windage turret
    G.cyl(P['glass'], (0, .145, -.3205), (0, .145, -.322), .033, 16)
    G.cyl(P['glass'], (0, .145, .1905), (0, .145, .192), .025, 16)
    return P


def build_mag():
    """Short box magazine hanging from the rig origin: body 0 to -MAG_LEN, rest on the probe's stretch."""
    G_ = {'mag': K.Geo(), 'plate': K.Geo()}
    K.cbox(G_['mag'], -MAG_HX, MAG_HX, -MAG_LEN, 0.0, -MAG_HZ, MAG_HZ, .004)
    K.cbox(G_['plate'], -MAG_HX - .002, MAG_HX + .002, -MAG_LEN - .012, -MAG_LEN, -MAG_HZ - .002, MAG_HZ + .002, .003)
    return G_


def main(dst):
    P = build_parts()
    G.write_gun(dst, generator='tools/viewmodel/longshot_dmr.py', root_name='Longshot', weapon='dmr',
                legacy_model='GUNB.dmr', mats=MATS, parts=P, part_names={k: f'Longshot_{k}' for k in MATS if k not in ('mag', 'plate')},
                anchors={'Sight': SIGHT, 'SightFront': FRONT, 'Muzzle': MUZZLE}, mag_geos=build_mag(),
                mag_offset=MAG_OFFSET, mag_lengths=(MAG_LEN, MAG_LEN_EXT), flash=[.04, .04, .07], flash_lead=.5)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets/szd-longshot-dmr.glb')
