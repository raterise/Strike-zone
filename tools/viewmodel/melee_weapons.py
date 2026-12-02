#!/usr/bin/env python3
"""Batch 3 viewmodel assets: melee.

  python3 tools/viewmodel/melee_weapons.py [OUTDIR] [kn mach bat axe katana knux]

  kn      Combat Knife     szd-combat-knife.glb
  mach    Brush Machete    szd-brush-machete.glb
  bat     Slugger Bat      szd-slugger-bat.glb
  axe     Fire Axe         szd-fire-axe.glb
  katana  Ronin Blade      szd-ronin-blade.glb
  knux    Iron Knuckles    szd-iron-knuckles.glb

Silhouettes follow knifeGeo (src/e_render.js) and MELEE_GEO (src/d18_perks_melee.js) in their own coordinates.
The game draws melee with modelM(.24+bx-ml*.1, -.24-by, -.5-ml*.32, .25-ml*.5, .15+ml*.4-sprint*.3, .95): the swing
rotates the model about its origin, so every asset has SwingPivot at (0,0,0). One hand (the legacy draws only the
right hand for melee). Original designs.
"""
import sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import assetkit as A
from assetkit import box, cyl, beam, Geo

SRC = 'tools/viewmodel/melee_weapons.py'
MG = {'steel': [.72, .74, .78], 'edge': [.9, .92, .95], 'grip': [.1, .09, .08], 'wood': [.5, .33, .18],
      'red': [.62, .1, .08], 'brass': [.7, .55, .25], 'dark': [.2, .2, .22]}


def mats():
    def lin(c): return [round(v ** 1.9, 4) for v in c]
    return {'steel': ('steel', lin(MG['steel']), .9, .28), 'edge': ('edge', lin(MG['edge']), .95, .15),
            'grip': ('grip', lin(MG['grip']), 0.0, .85), 'wood': ('wood', lin(MG['wood']), 0.0, .65),
            'red': ('paint', lin(MG['red']), .2, .45), 'brass': ('brass', [.55, .38, .12], .9, .32), 'dark': ('dark metal', lin(MG['dark']), .6, .45)}


def write(dst, wid, root, P, grip, tip, hit, notes):
    A.write_asset(dst, generator=SRC, weapon=wid, root_name=root, mats=mats(), body=P,
                  anchors={'SwingPivot': (0, 0, 0), 'Tip': tip, 'HitCentre': hit, 'Grip_R': grip, 'Elbow_R': A.elbow_for(grip, 'R')},
                  extras={'legacyModel': notes.pop('legacy'), 'hands': 1, 'melee': True, 'reload': None,
                          'swing': 'legacy modelM about SwingPivot; reach, rps from WEP', **notes})


def build_kn(dst):
    P = {k: Geo() for k in mats()}
    box(P['grip'], 0, -.04, .04, .035, .05, .13, .008)
    for k in range(3):
        box(P['dark'], 0, -.043, .0 + k * .04, .038, .054, .012, .002)
    box(P['dark'], 0, -.06, -.03, .04, .09, .02, .004)                          # guard
    box(P['dark'], 0, -.042, .11, .03, .044, .012, .004)                        # pommel
    box(P['steel'], 0, -.035, -.2, .012, .045, .3, .002)
    box(P['edge'], 0, -.04, -.2, .006, .008, .3, .001)                          # edge along the bottom
    box(P['dark'], 0, .002, -.12, .013, .006, .12, .001)                        # spine serrations
    beam(P['steel'], (0, -.0125, -.35), (0, -.02, -.4), .012, .004)
    write(dst, 'kn', 'CombatKnife', P, (0, -.015, .04), (0, -.02, -.4), (0, -.03, -.25),
          {'legacy': 'knifeGeo', 'note': 'also the default melee and the quick-knife model'})


def build_mach(dst):
    P = {k: Geo() for k in mats()}
    box(P['grip'], 0, -.06, .05, .034, .05, .14, .01)
    box(P['dark'], 0, -.07, -.03, .04, .08, .016, .003)
    box(P['dark'], 0, -.055, .125, .03, .03, .012, .003)                        # pommel
    box(P['steel'], 0, -.065, -.25, .01, .06, .42, .002)
    box(P['steel'], 0, -.06, -.47, .01, .075, .06, .002)                        # wider tip
    box(P['edge'], 0, -.005, -.25, .006, .01, .42, .001)                        # edge on top, as in the legacy
    write(dst, 'mach', 'BrushMachete', P, (0, -.035, .05), (0, -.025, -.5), (0, -.03, -.33),
          {'legacy': 'MELEE_GEO.mach'})


def build_bat(dst):
    P = {k: Geo() for k in mats()}
    cyl(P['dark'], (0, -.03, .12), (0, -.03, .1), .03, 12)                      # knob
    cyl(P['grip'], (0, -.03, .1), (0, -.03, -.05), .02, 12, .022)               # taped handle
    cyl(P['wood'], (0, -.03, -.05), (0, -.03, -.42), .022, 14, .042)
    cyl(P['wood'], (0, -.03, -.42), (0, -.03, -.66), .042, 14, .044)
    cyl(P['wood'], (0, -.03, -.66), (0, -.03, -.68), .044, 14, .03)
    cyl(P['dark'], (0, -.03, -.3), (0, -.03, -.32), .0345, 14)                  # brand ring
    write(dst, 'bat', 'SluggerBat', P, (0, -.03, .04), (0, -.03, -.68), (0, -.03, -.55),
          {'legacy': 'MELEE_GEO.bat', 'twoHandOption': 'a left hand could sit on the handle at (0,-.03,-.02); the legacy uses one hand'})


def build_axe(dst):
    P = {k: Geo() for k in mats()}
    cyl(P['wood'], (0, -.03, .12), (0, -.03, -.62), .022, 12)
    cyl(P['grip'], (0, -.03, .12), (0, -.03, .02), .026, 12)
    box(P['red'], 0, -.06, -.58, .04, .08, .09, .004)                           # head
    for k in range(4):
        box(P['red'], 0, -.08 - k * .025, -.58, .034 - k * .003, .026, .1 + k * .035, .003)
    box(P['edge'], 0, -.19, -.58, .02, .022, .24, .002)
    box(P['red'], 0, .02, -.58, .03, .05, .05, .004)                            # back spike
    box(P['dark'], 0, .07, -.58, .02, .02, .03, .002)
    write(dst, 'axe', 'FireAxe', P, (0, -.03, .07), (0, -.19, -.58), (0, -.15, -.58),
          {'legacy': 'MELEE_GEO.axe', 'note': 'Tip is the middle of the cutting edge, below the haft, not the far end',
           'twoHandOption': 'a left hand could sit on the haft at (0,-.03,-.08); the legacy uses one hand'})


def build_katana(dst):
    P = {k: Geo() for k in mats()}
    box(P['grip'], 0, -.05, .06, .03, .04, .2, .008)
    for k in range(5):
        box(P['wood'], 0, -.05, .0 + k * .035, .032, .042, .008, .002)          # wrap bands
    cyl(P['brass'], (0, -.03, -.04), (0, -.03, -.05), .045, 16)                 # guard disc, square to the blade
    cyl(P['brass'], (0, -.03, .16), (0, -.03, .17), .018, 10)                   # pommel cap
    box(P['steel'], 0, -.045, -.32, .008, .032, .5, .002)
    box(P['edge'], 0, -.06, -.32, .005, .006, .5, .001)
    beam(P['steel'], (0, -.029, -.57), (0, -.035, -.7), .016, .004)
    write(dst, 'katana', 'RoninBlade', P, (0, -.03, .06), (0, -.035, -.7), (0, -.035, -.45),
          {'legacy': 'MELEE_GEO.katana', 'note': 'the legacy guard is a cylinder across x; here it is a disc square to the blade',
           'twoHandOption': 'a left hand could sit on the handle at (0,-.03,.13); the legacy uses one hand'})


def build_knux(dst):
    P = {k: Geo() for k in mats()}
    for k in range(4):
        z = -.06 + k * .04
        cyl(P['brass'], (-.018, -.03, z), (.018, -.03, z), .022, 12)            # finger rings
        cyl(P['dark'], (-.0185, -.03, z), (.0185, -.03, z), .012, 8)
    box(P['brass'], 0, -.062, -.0, .036, .016, .18, .003)                       # bar
    box(P['brass'], 0, -.11, 0, .03, .05, .11, .012)                            # palm grip
    write(dst, 'knux', 'IronKnuckles', P, (0, -.075, 0), (0, -.03, -.082), (0, -.008, -.02),
          {'legacy': 'MELEE_GEO.knux', 'note': 'one hand in the legacy; a mirrored second set for the left fist would be new'})


BUILDERS = {
    'kn': (build_kn, 'szd-combat-knife.glb'),
    'mach': (build_mach, 'szd-brush-machete.glb'),
    'bat': (build_bat, 'szd-slugger-bat.glb'),
    'axe': (build_axe, 'szd-fire-axe.glb'),
    'katana': (build_katana, 'szd-ronin-blade.glb'),
    'knux': (build_knux, 'szd-iron-knuckles.glb'),
}

if __name__ == '__main__':
    A.run(BUILDERS, sys.argv[1:])
