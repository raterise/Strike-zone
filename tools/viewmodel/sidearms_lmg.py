#!/usr/bin/env python3
"""Batch 1 viewmodel assets: sidearms and LMGs.

  python3 tools/viewmodel/sidearms_lmg.py [OUTDIR] [rev mpis bpis shorty lmg lmg2]

  rev     Warden .44 revolver      szd-warden-44.glb
  mpis    Hornet Machine Pistol    szd-hornet-mp.glb
  bpis    Triad burst pistol       szd-triad.glb
  shorty  Stubby shotgun           szd-stubby.glb
  lmg     Bulwark LMG              szd-bulwark-lmg.glb
  lmg2    Hailstorm LMG            szd-hailstorm-lmg.glb

Silhouettes follow GUNB.pis (variants rev, mpis, bpis, shorty) and GUNB.lmg (variants lmg, lmg2) in src/d10_guns.js,
in the same gun-local coordinates. Original designs; no outside IP.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import assetkit as A
from assetkit import box, cyl, beam, Geo
from hornet_smg import sight_ring

SRC = 'tools/viewmodel/sidearms_lmg.py'


def lin(c, k=1.0):  # legacy vertex colour -> approximate linear base colour
    return [round((v * k) ** 1.9, 4) for v in c]


GG1, GG2, GK = [.15, .15, .16], [.24, .24, .25], [.07, .07, .08]
GWOOD, GSTEEL, GOD, GTAN = [.36, .24, .14], [.5, .51, .53], [.27, .29, .21], [.46, .38, .26]


def mats(**over):
    m = {'frame': ('frame', lin(GG1), .45, .5), 'slide': ('slide', lin(GG2), .6, .42), 'detail': ('details', lin(GK), .3, .55),
         'steel': ('steel', lin(GSTEEL), .85, .3), 'wood': ('wood', lin(GWOOD), 0.0, .7), 'mag': ('magazine', lin(GG1), .3, .5),
         'brass': ('brass', [.55, .38, .12], .9, .35), 'red': ('shell hull', [.45, .05, .04], 0.0, .6)}
    m.update(over)
    return m


def geos(m):
    return {k: Geo() for k in m}


def pistol_grip(P, col):
    """legacy pis grip, guard and trigger"""
    beam(P[col], (0, -.02, .05), (0, -.15, .08), .046, .044)
    box(P['frame'], 0, -.072, -.035, .01, .008, .07)
    box(P['frame'], 0, -.072, -.07, .01, .05, .01)
    beam(P['steel'], (0, -.025, -.01), (0, -.055, -.02), .008)


PISTOL_GRIP_R = (0.0, -.085, .066)   # palm centre on the grip axis


def hand_anchors(grip_r, grip_l=None, drop_r=0.0):
    a = {'Grip_R': grip_r, 'Elbow_R': A.elbow_for(grip_r, 'R', drop=drop_r)}
    if grip_l is not None:
        a.update({'Grip_L': grip_l, 'Elbow_L': A.elbow_for(grip_l, 'L')})
    return a


def pistol_mag(length, wx=.034, dz=.048):
    """detachable magazine: node at the legacy mag point, tilted like magTilt (-.22 rad about x)"""
    g = {'mag': Geo(), 'detail': Geo()}
    A.mag_box(g['mag'], length, wx, dz, plate=g['detail'])
    return {'name': 'MagazineRig', 'children': [{
        'name': 'Magazine', 'translation': (0, -.03, .07), 'rotation': A.quat_axis((1, 0, 0), -.22), 'geo': g,
        'anchors': {'ReloadGrip': (0, -length - .006, 0)},
        'extras': {'prop': 'magazine', 'length': length, 'legacy': 'GUNM.mag/mg with magTilt'}}]}


# ------------------------------------------------------------------ Warden .44

def build_rev(dst):
    M = mats(frame=('Warden frame', lin([.22, .22, .23]), .8, .32), wood=('Warden grip', lin([.40, .23, .12]), 0.0, .62))
    P = geos(M)
    cyl(P['steel'], (0, .03, -.06), (0, .03, -.24), .016, 12)                    # barrel
    box(P['frame'], 0, .045, -.15, .02, .01, .18, .004)                          # top rib
    box(P['frame'], 0, -.004, -.15, .026, .02, .17, .004)                        # full-length under-lug
    box(P['frame'], 0, .052, -.03, .03, .012, .12, .003)                         # top strap over the cylinder
    box(P['frame'], 0, -.034, -.02, .03, .012, .1, .003)                         # frame bottom under the cylinder
    box(P['frame'], 0, .0, .06, .04, .05, .08, .01)                              # frame / recoil shield
    box(P['detail'], 0, .055, -.235, .006, .014, .01, .001)                      # front blade
    box(P['detail'], 0, .06, .06, .024, .012, .01, .001)                         # rear sight / hammer spur
    beam(P['steel'], (0, .055, .09), (0, .07, .11), .01)                         # hammer
    pistol_grip(P, 'wood')
    box(P['detail'], 0, -.11, .066, .048, .006, .03, .001)                       # grip medallion band
    # cylinder: hinged on the crane below its axis, swings out to the left (positive rotation about +z)
    hinge = np.array([0, -.026, -.02])
    cg = {'steel': Geo(), 'detail': Geo()}
    c = lambda p: tuple(np.asarray(p) - hinge)
    cylinder_rear = (0, .02, .02)
    cyl(cg['steel'], c((0, .02, -.06)), c(cylinder_rear), .042, 12)
    for k in range(6):
        an = k / 6 * 2 * np.pi
        box(cg['detail'], *c((np.cos(an) * .036, .02 + np.sin(an) * .036 - .006, -.02)), .012, .012, .085, .002)
    cyl(cg['steel'], c((0, .02, -.064)), c((0, .02, -.1)), .006, 8)               # ejector rod
    beam(cg['steel'], c((0, .02, -.04)), c((0, -.026, -.04)), .012)              # crane arm
    # speed loader: six rounds and a knurled knob, parked behind the cylinder, hidden at rest
    sl = {'detail': Geo()}
    rounds = Geo()
    for k in range(6):
        an = k / 6 * 2 * np.pi
        p = np.array([np.cos(an) * .036, np.sin(an) * .036, 0])
        cyl(rounds, p + (0, 0, .002), p + (0, 0, -.05), .0055, 6)
    cyl(sl['detail'], (0, 0, .0), (0, 0, .03), .03, 10)
    cyl(sl['detail'], (0, 0, .03), (0, 0, .05), .014, 8)
    A.write_asset(dst, generator=SRC, weapon='rev', root_name='Warden', mats=M, body=P,
                  anchors={'Sight': (0, .072, .06), 'SightFront': (0, .069, -.235), 'Muzzle': (0, .03, -.25),
                           **hand_anchors(PISTOL_GRIP_R)},
                  nodes=[{'name': 'Cylinder', 'translation': hinge, 'geo': cg,
                          'anchors': {'SpeedLoaderSeat': c(np.asarray(cylinder_rear) + (0, 0, .003))},
                          'extras': {'moving': 'swing-out', 'axis': [0, 0, 1], 'open': 1.3, 'pivot': 'crane'}},
                         {'name': 'SpeedLoader', 'translation': (0, .02, .085), 'geo': sl,
                          'anchors': {'ReloadGrip': (0, 0, .05)},
                          'children': [{'name': 'SpeedLoaderRounds', 'geo': {'brass': rounds}}],
                          'extras': {'prop': 'speed-loader', 'visibleAtRest': False}}],
                  extras={'legacyModel': 'GUNB.pis rev', 'hands': 1, 'akimbo': True, 'reload': 'cylinder (legacy: no magazine mesh)',
                          'legacySightY': .068, 'flash': [.03, .03, .05]})


# ------------------------------------------------------------------ automatic pistols

def pistol_slide(P, slide):
    box(P[slide], 0, .0, -.04, .044, .05, .22, .01)
    for k in range(6):
        box(P['detail'], .023, .012, .04 - k * .012, .002, .03, .004, .0005)
        box(P['detail'], -.023, .012, .04 - k * .012, .002, .03, .004, .0005)
    box(P['frame'], 0, -.025, -.04, .04, .03, .2, .006)
    box(P['detail'], 0, .05, -.14, .006, .012, .008, .001)
    box(P['detail'], 0, .05, .05, .02, .012, .008, .001)
    cyl(P['detail'], (0, .025, -.15), (0, .025, -.16), .009, 8)


def build_mpis(dst):
    M = mats(slide=('Hornet MP slide', lin([.2, .21, .22]), .6, .42), frame=('Hornet MP frame', lin([.12, .12, .13]), .3, .55))
    P = geos(M)
    pistol_slide(P, 'slide')
    box(P['slide'], 0, .0, -.17, .04, .04, .06, .008)                            # compensator
    for k in range(2):
        box(P['detail'], 0, .04, -.16 - k * .02, .012, .006, .008, .001)
    box(P['detail'], 0, -.04, -.11, .03, .012, .07, .003)                        # accessory rail stub
    box(P['steel'], -.024, .012, .01, .004, .012, .03, .001)                     # fire selector
    pistol_grip(P, 'frame')
    A.write_asset(dst, generator=SRC, weapon='mpis', root_name='HornetMP', mats=M, body=P,
                  anchors={'Sight': (0, .062, .05), 'SightFront': (0, .062, -.14), 'Muzzle': (0, .02, -.2), **hand_anchors(PISTOL_GRIP_R)},
                  nodes=[pistol_mag(.24, .034, .05)],
                  extras={'legacyModel': 'GUNB.pis mpis', 'hands': 1, 'akimbo': True, 'reload': 'magazine', 'magazine': [.24, .24],
                          'legacySightY': .064, 'flash': [.03, .03, .05]})


def build_bpis(dst):
    M = mats(slide=('Triad slide', lin([.3, .29, .27]), .65, .38), frame=('Triad frame', lin([.1, .1, .11]), .3, .55),
             brass=('Triad inlay', [.55, .40, .12], .9, .35))
    P = geos(M)
    pistol_slide(P, 'slide')
    box(P['brass'], .024, .03, -.04, .004, .008, .16, .001)                      # gold stripe
    box(P['brass'], -.024, .03, -.04, .004, .008, .16, .001)
    for k in range(3):                                                           # three ports, one per round in the burst
        box(P['detail'], 0, .05, -.1 + k * .022, .014, .002, .01, .0005)
    pistol_grip(P, 'frame')
    A.write_asset(dst, generator=SRC, weapon='bpis', root_name='Triad', mats=M, body=P,
                  anchors={'Sight': (0, .062, .05), 'SightFront': (0, .062, -.14), 'Muzzle': (0, .025, -.16), **hand_anchors(PISTOL_GRIP_R)},
                  nodes=[pistol_mag(.15)],
                  extras={'legacyModel': 'GUNB.pis bpis', 'hands': 1, 'akimbo': True, 'reload': 'magazine', 'magazine': [.15, .15],
                          'legacySightY': .064, 'flash': [.03, .03, .05], 'fire': 'burst 3'})


# ------------------------------------------------------------------ Stubby

def build_shorty(dst):
    M = mats(wood=('Stubby wood', lin([.40, .26, .14]), 0.0, .66))
    P = geos(M)
    box(P['detail'], 0, -.01, .05, .07, .08, .1, .012)                           # receiver
    box(P['steel'], 0, .053, .0, .02, .012, .012, .002)                          # top lever
    beam(P['steel'], (0, .065, .006), (0, .068, .035), .01)
    pistol_grip(P, 'wood')
    # barrels and fore-end tip down on the hinge pin at the front of the receiver
    hinge = np.array([0, .005, -.0])
    bg = {'steel': Geo(), 'wood': Geo(), 'detail': Geo()}
    h = lambda p: tuple(np.asarray(p) - hinge)
    for sx in (-1, 1):
        cyl(bg['steel'], h((sx * .02, .03, 0)), h((sx * .02, .03, -.26)), .02, 12)
        cyl(bg['detail'], h((sx * .02, .03, -.258)), h((sx * .02, .03, -.262)), .015, 10)  # bore
    box(bg['steel'], *h((0, .038, -.13)), .012, .012, .26, .002)                 # rib
    box(bg['wood'], *h((0, -.0, -.12)), .07, .02, .2, .008)                      # fore-end
    box(bg['steel'], *h((0, .05, -.25)), .008, .022, .008, .001)                 # bead post
    sh = {'red': Geo(), 'brass': Geo()}
    for sx in (-1, 1):
        cyl(sh['red'], (sx * .02, 0, 0), (sx * .02, 0, -.06), .0105, 10)
        cyl(sh['brass'], (sx * .02, 0, .012), (sx * .02, 0, 0), .0115, 10)
    A.write_asset(dst, generator=SRC, weapon='shorty', root_name='Stubby', mats=M, body=P,
                  anchors={'Sight': (0, .072, .04), 'SightFront': (0, .072, -.25), 'Muzzle': (0, .03, -.27),
                           'MuzzleLeft': (-.02, .03, -.27), 'MuzzleRight': (.02, .03, -.27), **hand_anchors(PISTOL_GRIP_R)},
                  nodes=[{'name': 'Barrels', 'translation': hinge, 'geo': bg,
                          'extras': {'moving': 'break-open', 'axis': [1, 0, 0], 'open': -.6, 'pivot': 'hinge pin'}},
                         {'name': 'Shells', 'translation': (0, .03, .0), 'geo': sh, 'anchors': {'ReloadGrip': (0, 0, .012)},
                          'extras': {'prop': 'two shells', 'visibleAtRest': False, 'note': 'seated position; pull back +z to extract'}}],
                  extras={'legacyModel': 'GUNB.pis shorty', 'hands': 1, 'akimbo': True, 'reload': 'break-action (legacy: no magazine mesh)',
                          'legacySightY': .064, 'pellets': 8, 'flash': [.05, .05, .06]})


# ------------------------------------------------------------------ LMGs

def build_lmg(dst, variant):
    tan = variant == 'lmg2'
    F = GTAN if tan else GOD
    name = 'Hailstorm' if tan else 'Bulwark'
    M = mats(furniture=(f'{name} furniture', lin(F), 0.0, .62), cover=(f'{name} top cover', lin([.19, .19, .2]), .55, .45),
             vent=(f'{name} vents', lin([v * .45 for v in F]), 0.0, .7))
    P = geos(M)
    box(P['slide'], 0, -.05, .0, .09, .11, .42, .016)                            # receiver
    for k in range(3):
        box(P['detail'], .045, .07, -.1 + k * .06, .004, .025, .03, .001)
    box(P['detail'], -.046, .0, -.04, .006, .05, .1, .002)                       # feed tray side plate
    box(P['furniture'], 0, -.03, -.42, .1, .1, .42, .024)                        # handguard
    for k in range(5):
        for sx in (-1, 1):
            box(P['vent'], sx * .051, .0, -.27 - k * .065, .004, .045, .035, .001)
    box(P['furniture'], 0, .07, -.4, .05, .04, .4, .006)                         # rail riser
    A.rail_top(P['frame'], P['detail'], .11, -.6, -.2)
    cyl(P['steel'], (0, .03, -.62), (0, .03, -1.05), .022, 12)                   # barrel
    for k in range(6):
        cyl(P['detail'], (0, .03, -.66 - k * .06), (0, .03, -.68 - k * .06), .03, 12)
    box(P['detail'], 0, .004, -1.08, .05, .05, .07, .012)                        # flash hider
    for sx in (-1, 1):                                                           # folded bipod
        beam(P['detail'], (sx * .03, -.04, -.66), (sx * .04, -.06, -.92), .016)
        box(P['detail'], sx * .04, -.075, -.93, .02, .02, .03, .003)
    beam(P['frame'], (-.044, .07, -.1), (-.07, .075, -.12), .018)                # carry handle
    beam(P['frame'], (-.07, .075, -.12), (-.07, .075, -.32), .018)
    beam(P['frame'], (-.07, .075, -.32), (-.044, .07, -.34), .018)
    box(P['furniture'], 0, -.07, .32, .07, .15, .24, .02)                        # stock
    box(P['furniture'], 0, .05, .3, .05, .035, .16, .01)
    box(P['detail'], 0, -.085, .445, .075, .18, .02, .006)
    beam(P['furniture'], (0, -.07, .13), (0, -.22, .17), .056, .05)              # pistol grip
    A.tguard(P, 'frame', 'steel', -.05, -.0, .1)
    if tan:
        # A low rear ring frames the squared front guards and narrow center post.
        box(P['detail'], 0, .114, .12, .059, .016, .034, .004)
        sight_ring(P['frame'], .142, .12, .029, .023, .018, sides=24)
        box(P['detail'], 0, .117, -.55, .063, .012, .023, .003)
        for side in (-1, 1):
            beam(P['frame'], (side * .025, .118, -.55), (side * .032, .151, -.55), .009)
            box(P['frame'], side * .029, .155, -.55, .015, .009, .016, .002)
        box(P['detail'], 0, .130, -.55, .007, .024, .012, .001)
    else:
        # Keep the center of the sight picture open between the rear guards.
        box(P['detail'], 0, .120, .12, .075, .014, .034, .004)
        for side in (-1, 1):
            beam(P['frame'], (side * .027, .123, .12), (side * .038, .144, .12), .016)
            beam(P['frame'], (side * .038, .144, .12), (side * .033, .166, .12), .014)
        sight_ring(P['frame'], .142, -.55, .027, .022, .015)
        box(P['detail'], 0, .125, -.55, .006, .034, .012, .001)
    cover_origin = np.array([0, .06, .13])
    cv = {'cover': Geo(), 'frame': Geo(), 'detail': Geo()}
    hh = lambda p: tuple(np.asarray(p) - cover_origin)
    box(cv['cover'], *hh((0, .06, -.02)), .088, .05, .3, .014)
    box(cv['frame'], *hh((0, .11, -.02)), .07, .008, .26, .002)
    cover = {'name': 'TopCover', 'translation': cover_origin, 'geo': cv}
    mag_at = (0, -.06, -.04)
    if tan:
        g = {'mag': Geo(), 'detail': Geo(), 'steel': Geo()}
        rr = .09
        cyl(g['mag'], (-.045, -.02 - rr, -.04), (.045, -.02 - rr, -.04), rr, 18)
        cyl(g['detail'], (-.047, -.02 - rr, -.04), (.047, -.02 - rr, -.04), .035, 10)
        box(g['mag'], 0, -.03, -.04, .05, .04, .06, .006)                       # feed neck
        cyl(g['steel'], (.047, -.02 - rr, -.04), (.056, -.02 - rr, -.04), .014, 8)  # winding key
        prop = {'name': 'Drum', 'translation': mag_at, 'geo': g, 'anchors': {'ReloadGrip': (-.05, -.02 - rr, -.04)},
                'extras': {'prop': 'drum', 'radius': [.09, .11], 'legacy': 'GUNM.lmg drum (lmg2)'}}
        mag_note = {'reload': 'drum swap with closed cover', 'magazine': [.09, .11], 'drum': True}
    else:
        g = {'mag': Geo(), 'detail': Geo(), 'steel': Geo()}
        box(g['mag'], 0, -.16, 0, .075, .16, .12, .008)                          # ammo box
        box(g['detail'], 0, -.17, 0, .079, .012, .124, .002)
        box(g['detail'], .0385, -.12, 0, .003, .05, .08, .001)                   # side window
        for k in range(3):                                                       # belt links rising into the feed tray
            box(g['steel'], -.03, k * .011, 0, .014, .01, .06, .002)
        prop = {'name': 'MagazineRig', 'children': [{
            'name': 'Magazine', 'translation': mag_at, 'geo': g, 'anchors': {'ReloadGrip': (-.04, -.09, 0)},
            'extras': {'prop': 'belt box', 'length': .16, 'extendedLength': .22, 'legacy': 'GUNM.lmg mag/mg'}}]}
        mag_note = {'reload': 'belt box swap with closed cover', 'magazine': [.16, .22]}
    grip_r, grip_l = (0, -.145, .15), (0, -.052, -.42)
    A.write_asset(dst, generator=SRC, weapon=variant, root_name=name, mats=M, body=P,
                  anchors={'Sight': (0, .142, .12), 'SightFront': (0, .142, -.55), 'Muzzle': (0, .03, -1.11),
                           **hand_anchors(grip_r, grip_l)},
                  nodes=[cover, prop],
                  extras={'legacyModel': f'GUNB.lmg {variant}', 'hands': 2, 'akimbo': False, 'legacySightY': .142,
                          'flash': [.05, .05, .1], **mag_note})


BUILDERS = {
    'rev': (build_rev, 'szd-warden-44.glb'),
    'mpis': (build_mpis, 'szd-hornet-mp.glb'),
    'bpis': (build_bpis, 'szd-triad.glb'),
    'shorty': (build_shorty, 'szd-stubby.glb'),
    'lmg': (lambda d: build_lmg(d, 'lmg'), 'szd-bulwark-lmg.glb'),
    'lmg2': (lambda d: build_lmg(d, 'lmg2'), 'szd-hailstorm-lmg.glb'),
}

if __name__ == '__main__':
    A.run(BUILDERS, sys.argv[1:])
