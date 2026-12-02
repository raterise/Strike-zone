#!/usr/bin/env python3
"""Batch 2 viewmodel assets: special weapons.

  python3 tools/viewmodel/special_weapons.py [OUTDIR] [xbow rpg]

  xbow  Nightshade crossbow    szd-nightshade-xbow.glb
  rpg   Warhammer launcher     szd-warhammer.glb

Silhouettes follow GUNB.xbow and GUNB.rpg in src/d10_guns.js, in the same gun-local coordinates. Original designs.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import assetkit as A
from assetkit import box, cyl, beam, Geo
from sidearms_lmg import lin, mats, geos, hand_anchors, GG1, GG2, GK, GSTEEL

SRC = 'tools/viewmodel/special_weapons.py'


def build_xbow(dst):
    M = mats(wood=('Nightshade stock', lin([.22, .2, .19]), 0.0, .7), limb=('Nightshade limbs', lin([.12, .12, .13]), .2, .55),
             glass=('Nightshade lens', [.05, .12, .16], .1, .08, [.01, .03, .04]), string=('Nightshade string', [.6, .6, .55], 0.0, .8),
             bolt=('Nightshade bolt shaft', [.45, .14, .04], 0.0, .6))
    P = geos(M)
    box(P['wood'], 0, -.02, -.12, .05, .07, .62, .014)                           # stock body
    box(P['frame'], 0, .05, -.2, .03, .012, .5, .004)                            # flight rail
    box(P['limb'], 0, .0, -.44, .09, .06, .06, .012)                             # riser
    for sx in (-1, 1):
        beam(P['limb'], (sx * .04, .04, -.44), (sx * .2, .045, -.4), .034, .026)
        beam(P['limb'], (sx * .2, .045, -.4), (sx * .3, .05, -.3), .026, .018)
        cyl(P['slide'], (sx * .3, .035, -.3), (sx * .3, .07, -.3), .022, 10)     # cams
    box(P['wood'], 0, -.08, .3, .05, .13, .24, .016)                             # butt
    box(P['detail'], 0, -.1, .43, .06, .15, .02, .006)
    beam(P['wood'], (0, -.03, .12), (0, -.17, .16), .048, .044)                  # grip
    A.tguard(P, 'wood', 'steel', -.02, -.0, .1)
    box(P['detail'], 0, .07, -.03, .02, .012, .03, .002)                         # latch
    for z in (-.16, .02):                                                        # scope (hidden by the game when scoped)
        box(P['detail'], 0, .062, z, .026, .03, .022, .006)
    cyl(P['frame'], (0, .12, .08), (0, .12, -.24), .022, 14)
    cyl(P['frame'], (0, .12, -.22), (0, .12, -.3), .03, 14)
    cyl(P['glass'], (0, .12, -.3005), (0, .12, -.302), .027, 14)
    cyl(P['glass'], (0, .12, .0805), (0, .12, .082), .02, 14)
    def strings(nock_z):
        g = {'string': Geo()}
        for sx in (-1, 1):
            beam(g['string'], (sx * .3, .055, -.3), (0, .065, nock_z), .005)
        return g
    bolt = {'bolt': Geo(), 'steel': Geo(), 'red': Geo()}
    beam(bolt['bolt'], (0, 0, 0), (0, 0, -.42), .01)                             # shaft, nock at the origin
    beam(bolt['steel'], (0, 0, -.42), (0, 0, -.48), .012, .002)                 # head
    for an in (0, 2.1, 4.2):                                                     # vanes
        d = np.array([np.cos(an), np.sin(an), 0]) * .012
        beam(bolt['red'], tuple(d * .5), tuple(d * 1.4 + (0, 0, -.05)), .004)
    A.write_asset(dst, generator=SRC, weapon='xbow', root_name='Nightshade', mats=M, body=P,
                  anchors={'Sight': (0, .12, .08), 'SightFront': (0, .12, -.3), 'Muzzle': (0, .07, -.56),
                           **hand_anchors((0, -.1, .14), (0, -.045, -.36))},
                  nodes=[{'name': 'String', 'geo': strings(-.08), 'extras': {'moving': 'swap', 'with': 'StringReleased', 'state': 'drawn (rest)'}},
                         {'name': 'StringReleased', 'geo': strings(-.3), 'extras': {'moving': 'swap', 'with': 'String', 'visibleAtRest': False, 'state': 'after the shot'}},
                         {'name': 'Bolt', 'translation': (0, .07, -.08), 'geo': bolt, 'anchors': {'ReloadGrip': (0, -.006, -.06)},
                          'extras': {'prop': 'bolt', 'note': 'nocked at rest; leaves with the shot, laid on the rail on reload'}}],
                  extras={'legacyModel': 'GUNB.xbow', 'hands': 2, 'akimbo': False, 'reload': 'bolt (legacy: no magazine mesh)',
                          'projectile': 'bolt, pspd 75', 'scope': 'built-in; the game hides the weapon when scoped (SIGHT.xbow.scope)',
                          'legacySightY': .12, 'flash': None})


def build_rpg(dst):
    T, B = [.3, .33, .24], [.16, .16, .17]
    M = mats(tube=('Warhammer tube', lin(T), 0.0, .62), body=('Warhammer fittings', lin(B), .4, .5),
             glass=('Warhammer lens', [.05, .12, .16], .1, .08, [.01, .03, .04]),
             warhead=('Warhammer warhead', lin([.35, .38, .3]), .2, .55), fin=('Warhammer fins', lin([.25, .25, .22]), .3, .5))
    P = geos(M)
    cyl(P['tube'], (0, .02, .42), (0, .02, -.55), .05, 16)
    cyl(P['body'], (0, .02, -.55), (0, .02, -.62), .058, 16)                     # muzzle collar
    cyl(P['body'], (0, .02, .42), (0, .02, .5), .06, 16)                         # rear venturi
    cyl(P['detail'], (0, .02, .499), (0, .02, .501), .045, 16)
    for z in (-.3, .1):
        cyl(P['body'], (0, .02, z), (0, .02, z - .03), .054, 16)
    box(P['body'], 0, .07, -.12, .03, .05, .1, .008)                             # sight bracket
    box(P['body'], .035, .09, -.12, .03, .05, .06, .004)                         # optic
    box(P['glass'], .05, .1, -.15, .004, .03, .002, .0005)
    beam(P['body'], (0, -.03, .0), (0, -.17, .04), .046, .042)                   # rear grip
    beam(P['body'], (0, -.03, -.25), (0, -.16, -.27), .04)                       # front grip
    A.tguard(P, 'body', 'steel', -.03, -.04, .03)
    box(P['body'], 0, -.035, -.25, .03, .012, .05, .003)                         # front grip clamp
    rk = {'warhead': Geo(), 'fin': Geo(), 'detail': Geo()}
    c = lambda z: (0, 0, z)
    cyl(rk['detail'], c(.3), c(.0), .028, 10)                                    # motor, inside the tube at rest
    cyl(rk['fin'], c(.0), c(-.06), .03, 10)
    cyl(rk['warhead'], c(-.06), c(-.14), .03, 12, .065)
    cyl(rk['warhead'], c(-.14), c(-.22), .065, 12)
    cyl(rk['warhead'], c(-.22), c(-.36), .065, 12, .006)
    for i in range(4):
        an = i / 4 * 2 * np.pi + .78
        box(rk['fin'], np.cos(an) * .04, np.sin(an) * .04 - .004, -.02, .008, .008, .06, .001)
    A.write_asset(dst, generator=SRC, weapon='rpg', root_name='Warhammer', mats=M, body=P,
                  anchors={'Sight': (0, .125, -.07), 'SightFront': (0, .125, -.17), 'Muzzle': (0, .02, -.62),
                           **hand_anchors((0, -.1, .02), (0, -.095, -.26))},
                  nodes=[{'name': 'Rocket', 'translation': (0, .02, -.62), 'geo': rk, 'anchors': {'ReloadGrip': (0, -.066, -.18)},
                          'extras': {'prop': 'rocket', 'note': 'warhead out of the muzzle, motor inside the tube; leaves with the shot, loaded from the front'}}],
                  extras={'legacyModel': 'GUNB.rpg', 'hands': 2, 'akimbo': False, 'reload': 'rocket from the muzzle (legacy: no magazine mesh)',
                          'projectile': 'rocket, pspd 46', 'legacyOneHand': 'rpg is pushed into SIDEARMS, so the legacy viewmodel draws only the right hand',
                          'legacySightY': .125, 'flash': [.07, .07, .1], 'backblast': [0, .02, .5]})


BUILDERS = {
    'xbow': (build_xbow, 'szd-nightshade-xbow.glb'),
    'rpg': (build_rpg, 'szd-warhammer.glb'),
}

if __name__ == '__main__':
    A.run(BUILDERS, sys.argv[1:])
