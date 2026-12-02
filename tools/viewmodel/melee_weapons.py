#!/usr/bin/env python3
"""Batch 3 viewmodel assets: melee.

  python3 tools/viewmodel/melee_weapons.py [OUTDIR] [kn mach bat axe katana]

  kn      Combat Knife     szd-combat-knife.glb
  mach    Brush Machete    szd-brush-machete.glb
  bat     Slugger Bat      szd-slugger-bat.glb
  axe     Fire Axe         szd-fire-axe.glb
  katana  Ronin Blade      szd-ronin-blade.glb

Silhouettes follow knifeGeo (src/e_render.js) and MELEE_GEO (src/d18_perks_melee.js) in their own coordinates.
The game rotates the model about its origin, so every asset has SwingPivot at (0,0,0).
One hand (the legacy draws only the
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


def write(dst, wid, root, P, grip, tip, hit, notes, M=None):
    A.write_asset(dst, generator=SRC, weapon=wid, root_name=root, mats=M or mats(), body=P,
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


def katana_mats():
    def lin(c): return [round(v ** 1.9, 4) for v in c]
    M = mats()
    # Low metalness on purpose: the game's Three.js scene has no environment map, so a fully metallic blade renders
    # nearly black. These values read as polished steel under its hemisphere and directional lights.
    M.update({'steel': ('Ronin blade', lin([.74, .76, .8]), .35, .3), 'edge': ('Ronin temper line', lin([.95, .96, .97]), .2, .22),
              'ray': ('Ronin ray skin', lin([.86, .83, .74]), 0.0, .7), 'wrap': ('Ronin cord wrap', lin([.10, .11, .16]), 0.0, .9),
              'iron': ('Ronin guard', lin([.17, .16, .15]), .75, .5), 'brass': ('Ronin fittings', [.55, .38, .12], .9, .32)})
    return M


def build_katana(dst):
    """A slim curved blade with an angled point, round iron guard, brass collar and fittings, and a diamond-wrapped
    handle. Edge down (-y), as in the legacy mesh and the tuned diagonal slash; the blade curves up toward the point."""
    M = katana_mats()
    P = {k: Geo() for k in M}
    yb = -.032                                                    # blade and handle axis
    # handle: oval ray-skin core, cord wrap crossing in diamonds, brass collar and end cap, a small ornament
    box(P['ray'], 0, yb - .018, .065, .026, .036, .22, .006)
    n = 6
    for k in range(n):
        z0 = -.03 + k * .034; z1 = z0 + .034
        for sx in (-1, 1):                                        # X on each side face
            x = sx * .0135
            beam(P['wrap'], (x, yb + .017, z0), (x, yb - .017, z1), .007)
            beam(P['wrap'], (x, yb - .017, z0), (x, yb + .017, z1), .007)
        beam(P['wrap'], (-.012, yb + .019, z0), (.012, yb + .019, z1), .007)   # and over the top
        beam(P['wrap'], (.012, yb + .019, z0), (-.012, yb + .019, z1), .007)
    box(P['brass'], .0145, yb - .006, .075, .004, .012, .03, .002)              # ornament under the wrap
    box(P['brass'], 0, yb - .02, -.043, .03, .04, .014, .004)                   # collar at the guard
    box(P['iron'], 0, yb - .021, .18, .03, .042, .016, .007)                    # end cap
    # guard: round iron disc with a raised rim, thin brass washers either side
    cyl(P['iron'], (0, yb, -.05), (0, yb, -.056), .04, 20)
    cyl(P['iron'], (0, yb, -.0495), (0, yb, -.0565), .041, 20, .041)
    cyl(P['brass'], (0, yb, -.05), (0, yb, -.047), .024, 14)
    cyl(P['brass'], (0, yb, -.056), (0, yb, -.059), .022, 14)
    # blade collar
    box(P['brass'], 0, yb - .016, -.07, .011, .032, .022, .002)
    # blade: lofted along a curve, five-sided section (narrow back, ridge line, edge); the lower faces carry the
    # brighter temper line. The point sweeps the edge up to meet the back.
    z0, z1, ztip, sori = -.081, -.64, -.705, .032
    h0, h1 = .03, .024
    def centre(t): return np.array([0.0, yb + sori * t * t, z0 + (z1 - z0) * t])
    def section(t, h):
        return [(-.0032, h / 2), (.0032, h / 2), (.0042, h * .12), (0.0, -h / 2), (-.0042, h * .12)]
    def ring(t, h, u=0.0, tip=None):
        c = centre(t)
        d = np.array([0.0, 2 * sori * t, z1 - z0]); d /= np.linalg.norm(d)
        up = np.array([0.0, d[2], -d[1]]) * -1                     # in the yz plane, pointing to the back of the blade
        if up[1] < 0: up = -up
        pts = []
        for i, (x, v) in enumerate(section(t, h)):
            p = c + np.array([x, 0, 0]) + up * v
            if tip is not None:
                w = u ** (.55 if i == 3 else 1.5 if i in (0, 1) else .9)
                p = p + (tip - p) * w
            pts.append(p)
        return pts
    rings = [ring(i / 24, h0 + (h1 - h0) * i / 24) for i in range(25)]
    c1 = centre(1.0)
    tip = np.array([0.0, c1[1] + h1 * .3, ztip])
    for j in range(1, 7):                                         # the point
        u = j / 7
        c = centre(1.0) + np.array([0, 0, (ztip - z1) * u])
        r = ring(1.0, h1)
        r = [p + (c - centre(1.0)) for p in r]
        rings.append([p + (tip - p) * (u ** (.55 if i == 3 else 1.5 if i in (0, 1) else .9)) for i, p in enumerate(r)])
    rings.append([tip] * 5)
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(5):
            j = (i + 1) % 5
            key = 'edge' if i in (2, 3) else 'steel'              # faces from the ridge down to the edge
            mid = (a[i] + a[j] + b[i] + b[j]) / 4
            ctr = (sum(a) + sum(b)) / 10
            P[key].quad(a[i], a[j], b[j], b[i], 1.0, mid - ctr)
    base = rings[0]
    P['steel'].tri(base[0], base[1], base[2], 0.0, np.array([0, 0, 1.0]))
    P['steel'].tri(base[0], base[2], base[3], 0.0, np.array([0, 0, 1.0]))
    P['steel'].tri(base[0], base[3], base[4], 0.0, np.array([0, 0, 1.0]))
    hit = centre(.62)
    write(dst, 'katana', 'RoninBlade', P, (0, -.03, .06), tuple(float(v) for v in tip), tuple(float(v) for v in hit),
          {'legacy': 'MELEE_GEO.katana', 'note': 'curved katana blade, edge down as in the legacy mesh; the tuned slash is unchanged',
           'twoHandOption': 'a left hand could sit on the handle at (0,-.03,.13); the legacy uses one hand'}, M)


BUILDERS = {
    'kn': (build_kn, 'szd-combat-knife.glb'),
    'mach': (build_mach, 'szd-brush-machete.glb'),
    'bat': (build_bat, 'szd-slugger-bat.glb'),
    'axe': (build_axe, 'szd-fire-axe.glb'),
    'katana': (build_katana, 'szd-ronin-blade.glb'),
}

if __name__ == '__main__':
    A.run(BUILDERS, sys.argv[1:])
