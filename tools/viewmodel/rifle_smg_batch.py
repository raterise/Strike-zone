#!/usr/bin/env python3
"""Build the first-pass Strike Zone rifle and SMG viewmodel assets."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import sys

import numpy as np

import kestrel_v7 as K
from hornet_smg import beam, box, cyl, sight_ring, poly_ring, _prism, _bar, _bevel_prism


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
    # Wasp-9: a compact machine pistol with the magazine through the grip (see wasp_parts); the receiver and guard
    # tuples here only place the sights (rail top .086) and the support hand (under the front rail).
    Weapon('smg2', 'Wasp9', 'wasp-9', (.170, -.293, .004, .086, .026), (-.10, -.24, -.022, .086, .022),
           (.027, -.44), (.116, .14, -.20), 'wire', (.027, .038, .049), (-.049, .105),
           ((0, -.015, .108), .30, .42, .036, .050, 0), 'wasp'),
    Weapon('smg3', 'Mauler45', 'mauler-45', (.176, -.215, -.066, .080, .039), (-.180, -.445, -.045, .064, .041),
           (.010, -.66), (.116, .14, -.20), 'wire', (.126, .064, .037), (-.083, .10),
           ((0, -.060, -.16), .24, .36, .042, .060, 0), 'mauler'),
    Weapon('smg4', 'Stinger', 'stinger', (.245, -.218, -.084, .073, .040), (-.190, -.350, -.105, .052, .043),
           (.0, -.46), (.149, .205, -.30), 'integrated', (.049, .059, .068), (-.083, -.060),
           None, 'stinger'),
)


def housing(part, bounds, bevel):
    rear, front, bottom, top, width = bounds
    K.cbox(part, -width, width, bottom, top, front, rear, bevel)


def _profile(face, edge, outline_zy, x0, x1, c):
    """a side-profile part: a (z, y) outline extruded across x from x0 to x1, bevelled all round"""
    tf, te = K.Geo(), K.Geo()
    _bevel_prism(tf, te, outline_zy, x0, x1, c)            # built as (u=z, v=y, w=x), then remapped to (x, y, z)
    for src, dst in ((tf, face), (te, edge)):
        for k in range(0, len(src.P), 3):
            tri = [(np.array([p[2], p[1], p[0]]), np.array([n[2], n[1], n[0]]), e)
                   for p, n, e in zip(src.P[k:k + 3], src.N[k:k + 3], src.E[k:k + 3])]
            for p, n, e in reversed(tri):                   # swapping two axes mirrors: reverse the winding
                dst.P.append(p); dst.N.append(n); dst.E.append(e)


def _sbox(g, x, y0, z, sx, sy, sz):
    """a plain six-sided box (centre x/z, base y) for small details"""
    x0, x1, y1, z0, z1 = x - sx / 2, x + sx / 2, y0 + sy, z - sz / 2, z + sz / 2
    V = lambda a, b, c: np.array([a, b, c], float)
    for n, quad in (((1, 0, 0), (V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x1, y0, z1))),
                    ((-1, 0, 0), (V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0))),
                    ((0, 1, 0), (V(x0, y1, z0), V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0))),
                    ((0, -1, 0), (V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1))),
                    ((0, 0, 1), (V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1))),
                    ((0, 0, -1), (V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), V(x1, y0, z0)))):
        g.quad(*quad, 0.0, np.array(n, float))


def _xcyl(g, x0, x1, y, z, radius, sides=8):
    """a short pin or button along x"""
    cyl(g, (x0, y, z), (x1, y, z), radius, sides)


def wasp_parts(weapon):
    """Wasp-9 body: an original compact machine pistol, detailed for a realistic read.

    Upper: bevelled metal receiver with a flat nose (the barrel exits its centre), top-cover seam, rear end plate,
    T charging handle, ejection port with the bolt showing, nose vents, cross pins and a full-length top rail.
    Lower: polymer frame with the trigger guard, curved trigger, selector, magazine release, a finger-grooved grip with
    ribbed panels and a beavertail, an under-rail with a hand stop and a sling loop. The magazine runs through the grip.
    Barrel: nut on the nose, threads and a ported muzzle device. Stock: hinge block with pivot pin and latch, a flat
    strut straight back, and a butt plate with a rubber pad.
    """
    frame, frame_e, steel, finish, finish_e, trim, hardware = [K.Geo() for _ in range(7)]
    glow, sight_face, sight_edge = K.Geo(), K.Geo(), K.Geo()
    muzzle_y, muzzle_z = weapon.muzzle                                           # .027: the middle of the flat nose
    # ---------------- upper receiver
    _profile(frame, frame_e, [(.170, .008), (.170, .068), (.158, .078), (-.228, .078), (-.284, .050), (-.293, .044),
                              (-.293, .010), (-.270, .004)], -.026, .026, .004)
    for side in (-1, 1):
        _sbox(trim, side * .0262, .0655, -.030, .0012, .0018, .385)              # top-cover seam
        _sbox(trim, side * .0262, .0105, -.040, .0012, .0018, .40)               # upper/lower seam
        for k in range(4):                                                       # vents near the nose
            _sbox(trim, side * .0262, .046, -.150 - k * .026, .0016, .020, .011)
        for z in (-.255, .135):                                                  # cross pins
            _xcyl(hardware, side * .0255, side * .0275, .022, z, .0030, 8)
    _sbox(trim, .0262, .030, .052, .0016, .024, .064)                              # ejection port (right)
    _sbox(hardware, .0268, .036, .052, .0012, .012, .052)                          # bolt showing in the port
    _sbox(hardware, 0, .012, .1735, .050, .056, .007)                              # rear end plate
    _sbox(steel, 0, .060, .185, .008, .008, .026)                                  # charging handle stem
    _sbox(steel, 0, .057, .199, .040, .012, .008)                                  # T handle
    # top rail
    A_rail = (.160, -.226)
    box(hardware, 0, .078, (A_rail[0] + A_rail[1]) / 2, .022, .008, A_rail[0] - A_rail[1], .002)
    z = A_rail[0] - .016
    while z > A_rail[1] + .010:
        _sbox(hardware, 0, .0855, z, .024, .0035, .007)
        z -= .030
    # ---------------- barrel, nut, threads, ported muzzle device
    cyl(hardware, (0, muzzle_y, -.293), (0, muzzle_y, -.304), .0150, 12)           # barrel nut on the nose
    cyl(steel, (0, muzzle_y, -.304), (0, muzzle_y, muzzle_z + .044), .0092, 10)
    for k in range(3):                                                            # threads
        cyl(hardware, (0, muzzle_y, muzzle_z + .044 + k * .004), (0, muzzle_y, muzzle_z + .046 + k * .004), .0102, 10)
    cyl(trim, (0, muzzle_y, muzzle_z + .040), (0, muzzle_y, muzzle_z), .0140, 12)
    for side in (-1, 1):                                                          # ports
        for k in range(2):
            _sbox(hardware, side * .0136, muzzle_y - .004, muzzle_z + .010 + k * .014, .0012, .008, .007)
    cyl(hardware, (0, muzzle_y, muzzle_z + .001), (0, muzzle_y, muzzle_z - .0006), .0065, 10)
    # ---------------- polymer lower, trigger group, controls
    _profile(finish, finish_e, [(.150, .009), (.150, -.008), (.122, -.022), (-.058, -.022), (-.105, -.014),
                                (-.272, -.014), (-.278, .006)], -.022, .022, .003)
    beam(finish, (0, -.020, -.022), (0, -.070, -.010), .008, .007)                  # guard front
    beam(finish, (0, -.070, -.010), (0, -.076, .020), .008, .008)                   # guard bottom, curving
    beam(finish, (0, -.076, .020), (0, -.068, .064), .008, .008)                    # into the grip
    beam(steel, (0, -.020, -.002), (0, -.036, -.010), .006, .005)                  # trigger, curved
    beam(steel, (0, -.036, -.010), (0, -.050, -.004), .005, .004)
    for side in (-1, 1):
        _xcyl(hardware, side * .0222, side * .0240, -.010, .092, .0045, 10)       # selector pivot
    _sbox(hardware, -.0238, -.016, .078, .0016, .006, .030)                        # selector lever (left)
    _xcyl(hardware, .0232, .0246, -.034, .068, .0042, 10)                          # magazine release (right)
    box(hardware, 0, -.026, -.175, .018, .006, .17, .0015)                         # under-rail
    for k in range(4):
        _sbox(hardware, 0, -.0285, -.110 - k * .036, .020, .003, .007)
    _profile(finish, finish_e, [(-.232, -.028), (-.214, -.028), (-.219, -.050), (-.236, -.050)], -.009, .009, .0015)  # hand stop
    beam(steel, (0, -.032, -.264), (0, -.046, -.258), .006)                       # sling loop
    beam(steel, (0, -.046, -.258), (0, -.044, -.238), .006)
    # ---------------- pistol grip with finger grooves, beavertail and ribbed panels (the magazine runs through it)
    _profile(finish, finish_e, [(.058, -.020), (.150, -.016), (.152, -.030), (.130, -.034), (.147, -.158), (.141, -.170),
                                (.081, -.170), (.074, -.150), (.067, -.128), (.072, -.110), (.065, -.088), (.070, -.068),
                                (.062, -.046)], -.0235, .0235, .0035)
    for side in (-1, 1):
        for k in range(5):
            _sbox(trim, side * .0238, -.146 + k * .019, .108 + k * .002, .0014, .006, .044)
    # ---------------- folding stock: hinge, flat strut, butt plate with pad
    box(hardware, 0, .018, .188, .026, .046, .026, .004)                          # hinge block
    _xcyl(steel, -.0155, .0155, .040, .196, .0055, 10)                           # pivot pin
    _sbox(steel, .0135, .026, .182, .004, .010, .010)                              # latch
    _sbox(steel, 0, .046, .310, .010, .012, .236)                                  # flat strut, straight back
    _sbox(trim, 0, .0485, .310, .0104, .002, .200)                                 # strut groove
    _profile(finish, finish_e, [(.424, .068), (.440, .070), (.442, -.052), (.432, -.060), (.424, -.050)], -.017, .017, .0025)
    _profile(trim, trim, [(.442, .066), (.450, .066), (.452, -.050), (.443, -.052)], -.0175, .0175, .0012)   # rubber pad
    _sbox(steel, 0, .044, .421, .012, .016, .010)                                  # strut-to-plate block
    # ---------------- sights (the approved Wasp-9 irons)
    sight_y, rear_z, front_z = weapon.irons
    smg_irons('wasp', sight_face, sight_edge, glow, weapon.receiver[3], weapon.guard[3], sight_y, rear_z, front_z)
    return (('Receiver', frame, 'frame'), ('ReceiverEdges', frame_e, 'hardware'), ('SteelFittings', steel, 'steel'),
            ('Furniture', finish, 'finish'), ('FurnitureEdges', finish_e, 'trim'), ('Insets', trim, 'trim'),
            ('Hardware', hardware, 'hardware'), ('SightGlow', glow, 'glow'),
            ('IronSights', sight_face, 'sight'), ('IronSightEdges', sight_edge, 'sightEdge'))


def body_parts(weapon):
    if weapon.style == 'wasp':
        return wasp_parts(weapon)
    steel, frame, furniture, trim, hardware = [K.Geo() for _ in range(5)]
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
    glow, sight_face, sight_edge = K.Geo(), K.Geo(), K.Geo()
    if weapon.style == 'rake':
        rake_irons(sight_face, sight_edge, glow, roof, guard_roof, sight_y, rear_z, front_z)
    elif weapon.style in ('wasp', 'mauler', 'stinger'):
        smg_irons(weapon.style, sight_face, sight_edge, glow, roof, guard_roof, sight_y, rear_z, front_z)
    else:
        irons(weapon.style, steel, glow, roof, guard_roof, sight_y, rear_z, front_z)
    if weapon.style in ('rake', 'talon'):
        for i in range(6):
            box(trim, 0, roof, -.17 - i * .048, .033, .010, .020, .002)
    if weapon.style in ('vandal', 'wasp'):
        beam(hardware, (width, roof - .024, nose + .06), (width + .016, roof - .020, nose + .039), .009)
    return (
        ('Receiver', frame, 'frame'), ('SteelFittings', steel, 'steel'), ('Furniture', furniture, 'finish'),
        ('Insets', trim, 'trim'), ('Hardware', hardware, 'hardware'), ('SightGlow', glow, 'glow'),
    ) + ((('IronSights', sight_face, 'sight'), ('IronSightEdges', sight_edge, 'sightEdge')) if sight_face.P else ())


# Glow colour for each family's sight dots, rings and bars (emissive).
GLOW = {'rake': (.30, 1.0, .45), 'talon': (1.0, .62, .12), 'vandal': (.92, .94, .90),
        'wasp': (.20, .90, 1.0), 'mauler': (1.0, .45, .10), 'stinger': (1.0, .16, .14)}


def rake_irons(face, edge, glow, roof, guard_roof, y, zr, zf):
    """Rake-7: a deliberate diamond pair. Rear, near the hands: a full bevelled diamond aperture on a shaped base,
    flanked by angled wings, with a windage dial and screws. Front: a diamond with its top two-fifths removed, so a
    cup with two short raised tips frames a thin post with a green glow tip. The rear diamond centre and the front tip
    are on the sight line."""
    # ---- rear (from the owner's second sketch, player's view): a small matte diamond whose lower half sits on a solid
    # centre block (the block's sides run straight up into the diamond's lower edges); two tall thin ears stand apart
    # on either side, their tops cut on a slant, higher on the side facing the diamond; a wide sloped base mound rises
    # about halfway up the ears.
    R, t, d, c = .0125, .0040, .008, .0008
    top, right, bottom, left = (0, y + R), (R, y), (0, y - R), (-R, y)
    for p, q in ((top, right), (right, bottom), (bottom, left), (left, top)):
        _bar(face, edge, p, q, t, d, zr, c)
    base_top = roof + .014
    _prism(face, [(-.032, roof - .002), (.032, roof - .002), (.021, base_top), (-.021, base_top)], zr - .010, zr + .010)
    w = .0072                                                                   # centre block half-width
    for s in (-1, 1):                                                           # two convex halves of the block
        half = [(0, base_top - .002), (s * w, base_top - .002), (s * w, y - R + w), (0, y - R)]
        _prism(face, half if s > 0 else half[::-1], zr - .0045, zr + .0045)
    for s in (-1, 1):                                                           # tall thin ears with slanted tops
        xi, xo = s * .0195, s * .0240
        ear = [(xo, roof + .004), (xi, roof + .004), (xi, y + .0045), (xo, y - .0005)]
        _prism(face, ear if s < 0 else ear[::-1], zr - .004, zr + .004)
    # ---- front
    R2, t2, d2 = .0155, .0042, .009
    yc = y - .0015
    fl, fb, fr = (-R2, yc), (0, yc - R2), (R2, yc)
    keep = .2                                                                    # 3/5 of the height stays: cut at yc + .2 R
    tip_l = (-R2 + R2 * keep, yc + R2 * keep); tip_r = (R2 - R2 * keep, yc + R2 * keep)
    _bar(face, edge, fl, fb, t2, d2, zf, .001)
    _bar(face, edge, fb, fr, t2, d2, zf, .001)
    _bar(face, edge, fl, tip_l, t2, d2, zf, .001)
    _bar(face, edge, fr, tip_r, t2, d2, zf, .001)
    front_base = min(y - .040, guard_roof)
    yb2 = yc - R2 - t2 * .3
    _prism(face, [(-.012, front_base), (.012, front_base), (.006, yb2 - .004), (.0035, yb2), (-.0035, yb2), (-.006, yb2 - .004)],
           zf - .009, zf + .009)
    _bar(face, edge, (0, yb2), (0, y - .0045), .0034, .0034, zf, .0006)          # the post
    box(glow, 0, y - .0045, zf, .0034, .0045, .0036, .0004)                    # glow tip on the sight line


def smg_irons(style, face, edge, glow, roof, guard_roof, y, zr, zf):
    """Refined SMG irons. Every part is supported: each sight body stands on a clamp or base on the receiver or
    handguard, posts stand on towers, ears stand on the tower tops, and glow dots are set into the rear faces of solid
    parts. The notch floor, aperture centre and post tip are on the inherited sight line y.

    wasp     V-notch: two half-bodies on a clamp, bright bevelled V edges; tapered tower, thin post with ears (cyan dot)
    mauler   wide square notch: two blocks and a bridge on a wide clamp with screws, glow bar set in the bridge;
             wide tower and square post (orange)
    stinger  the top cassette comes off on reload, so the rear sight is a bridge whose legs stand on the receiver either
             side of it; the square aperture hangs from the bridge and is braced to both legs; tall tower and a
             triangular post (red)
    """
    def body(outline, half_depth, z, g=None):
        _prism(g or face, outline, z - half_depth, z + half_depth)
    if style == 'wasp':
        # Rear: one sculpted blade, wide where it clamps to the receiver, pinched at a waist, flaring into two horns
        # whose inner edges form the V-notch; bevelled all round. A low bevelled clamp with a slotted screw.
        _bevel_prism(face, edge, [(-.0150, roof - .002), (.0150, roof - .002), (.0135, roof + .0065), (-.0135, roof + .0065)],
                     zr - .0105, zr + .0105, .0012)                                                    # clamp
        cyl(face, (.0150, roof + .002, zr), (.0175, roof + .002, zr), .0034, 10)                       # screw head
        box(edge, .0176, roof + .0015, zr, .0006, .001, .0046, .0001)                                   # screw slot
        blade = [(-.0125, roof + .0055), (.0125, roof + .0055), (.0062, roof + .0155), (.0062, y - .0135),
                 (.0118, y - .0035), (.0118, y + .0032), (.0104, y + .0050), (.0080, y + .0050), (0, y - .0045),
                 (-.0080, y + .0050), (-.0104, y + .0050), (-.0118, y + .0032), (-.0118, y - .0035), (-.0062, y - .0135),
                 (-.0062, roof + .0155)]
        _bevel_prism(face, edge, blade, zr - .0038, zr + .0038, .0011)
        # Front: a single post with a cyan dot on a slim bevelled tower; no side prongs.
        fb = min(y - .040, guard_roof)
        _bevel_prism(face, edge, [(-.0085, fb - .002), (.0085, fb - .002), (.0042, y - .0185), (-.0042, y - .0185)],
                     zf - .0055, zf + .0055, .0010)                                                    # tower
        _bevel_prism(face, edge, [(-.0021, y - .0195), (.0021, y - .0195), (.0016, y), (-.0016, y)], zf - .0024, zf + .0024, .0005)
        box(glow, 0, y - .0050, zf + .0024, .0024, .0034, .0008, .0002)
    elif style == 'mauler':
        body([(-.024, roof - .002), (.024, roof - .002), (.022, roof + .006), (-.022, roof + .006)], .011, zr)   # clamp
        for s in (-1, 1):
            cyl(edge, (s * .017, roof + .002, zr + .011), (s * .017, roof + .002, zr + .0125), .0026, 8)        # screws
            body([(s * .0195, roof + .004), (s * .0145, roof + .004), (s * .0145, y + .004), (s * .0195, y + .004)], .005, zr)    # upright
            body([(s * .0195, y - .006), (s * .005, y - .006), (s * .005, y + .004), (s * .0195, y + .004)], .005, zr)          # shoulder
            _bar(face, edge, (s * .0195, y + .004), (s * .005, y + .004), .0016, .0104, zr, .0004)            # top edge
        body([(-.005, y - .015), (.005, y - .015), (.005, y - .006), (-.005, y - .006)], .005, zr)               # bridge
        body([(-.0145, y - .017), (.0145, y - .017), (.0145, y - .014), (-.0145, y - .014)], .005, zr)           # cross bar
        box(glow, 0, y - .0105, zr + .005, .008, .002, .0008, .0002)                                         # glow bar
        fb = min(y - .040, guard_roof)
        body([(-.012, fb - .002), (.012, fb - .002), (.008, y - .016), (-.008, y - .016)], .007, zf)            # tower
        body([(-.0045, y - .0165), (.0045, y - .0165), (.0045, y), (-.0045, y)], .003, zf)                     # square post
        box(glow, 0, y - .0045, zf + .003, .0040, .0040, .0008, .0002)
    else:                                                                                   # stinger
        # behind the top cassette, on the back of the receiver: a braced tower carrying a square aperture
        body([(-.016, roof - .002), (.016, roof - .002), (.014, roof + .006), (-.014, roof + .006)], .011, zr)   # clamp
        body([(-.011, roof + .004), (.011, roof + .004), (.0035, y - .0075), (-.0035, y - .0075)], .005, zr)     # tapered tower
        poly_ring(face, y, zr, .0090, .0064, .006, 4, np.pi / 4)                                            # square aperture
        for s in (-1, 1):                                                                               # braces to the ring
            _bar(face, edge, (s * .0035, y - .008), (s * .0064, y - .0032), .0018, .0096, zr, .0004)
        fb = min(y - .040, guard_roof)
        body([(-.011, fb - .002), (.011, fb - .002), (.006, y - .022), (-.006, y - .022)], .007, zf)             # tall tower
        body([(-.0045, y - .0225), (.0045, y - .0225), (0, y)], .0025, zf)                                     # triangular post
        box(glow, 0, y - .0095, zf + .0025, .0024, .0040, .0008, .0002)


def irons(style, steel, glow, roof, guard_roof, sight_y, rear_z, front_z):
    """Clean, simple, individual irons; every aperture centre, notch and front tip is on the inherited sight line.

    rake     thin diamond aperture on a stem, two short slanted guards; needle blade in a small claw guard
    talon    open rectangular window framing a thin glowing ring; needle post with a glowing tip
    vandal   hexagonal peep on a short stem; square post in a thin round hood
    wasp     compact V-notch; thin post with a glow dot
    mauler   wide low bar with a square notch and a glow bar; wide square post with a glow dot
    stinger  small square aperture; triangular post with a glowing tip
    """
    y, zr, zf = sight_y, rear_z, front_z
    foot_w = .026 if style in ('wasp', 'stinger') else .032
    box(steel, 0, roof - .004, zr, foot_w, .010, .026, .003)                             # rear foot on the receiver
    if style == 'rake':
        poly_ring(steel, y, zr, .0165, .0125, .006, 4, np.pi / 2)                         # diamond
        box(steel, 0, roof + .006, zr, .007, y - .0165 - roof - .006 + .002, .006, .0015)  # stem
        for side in (-1, 1):
            beam(steel, (side * .010, roof + .005, zr), (side * .022, y + .004, zr), .0055, .0035)
    elif style == 'talon':
        poly_ring(steel, y, zr, .029, .025, .006, 4, np.pi / 4)                           # square window frame
        half = .029 * np.cos(np.pi / 4)
        box(steel, 0, roof + .004, zr, .01, y - half - roof - .004 + .002, .006, .0015)      # stem
        poly_ring(glow, y, zr + .001, .0115, .0098, .0015, 16)                           # glowing ring
        for side in (-1, 1):                                                             # fine spokes holding it
            box(steel, side * .0145, y - .0008, zr, .0065, .0016, .0012, .0003)
    elif style == 'vandal':
        poly_ring(steel, y, zr, .0145, .0105, .007, 6, np.pi / 6)                         # hexagon, flat top
        box(steel, 0, roof + .006, zr, .01, y - .013 - roof - .006 + .002, .007, .0015)
    elif style == 'wasp':
        floor = y - .003
        box(steel, 0, roof + .006, zr, .022, floor - .007 - roof - .006, .006, .0015)
        for side in (-1, 1):                                                             # V-notch blades
            beam(steel, (side * .0035, floor - .007, zr), (side * .012, floor + .005, zr), .006, .004)
    elif style == 'mauler':
        floor = y - .004
        box(steel, 0, roof + .006, zr, .05, floor - roof - .006, .008, .002)                # wide low bar
        for side in (-1, 1):
            box(steel, side * .0175, floor, zr, .015, .009, .008, .0015)                    # square notch shoulders
        box(glow, 0, floor - .006, zr + .0045, .016, .0025, .001, .0004)                     # glow bar under the notch
    else:                                                                                # stinger
        poly_ring(steel, y, zr, .0125, .0088, .006, 4, np.pi / 4)                         # square aperture
        box(steel, 0, roof + .006, zr, .008, y - .0088 - roof - .006, .006, .0015)
    # front
    front_base = min(y - .040, guard_roof)
    box(steel, 0, front_base, zf, .016, y - front_base - .026, .016, .002)
    top = y - .026
    if style in ('rake', 'talon', 'wasp'):
        beam(steel, (0, top, zf), (0, y - .004, zf), .0042, .003)                           # needle / thin post
        box(glow, 0, y - .004, zf + .0024, .003, .004, .001, .0004)
        if style == 'rake':
            for side in (-1, 1):                                                         # claw guard
                beam(steel, (side * .006, top, zf), (side * .012, y - .002, zf), .004, .003)
                beam(steel, (side * .012, y - .002, zf), (side * .009, y + .003, zf), .003, .0025)
    elif style == 'vandal':
        box(steel, 0, top, zf, .006, y - top, .006, .001)                                    # square post
        box(glow, 0, y - .003, zf + .0032, .004, .003, .001, .0004)
        poly_ring(steel, y - .004, zf, .015, .0125, .008, 24)                             # thin round hood
    elif style == 'mauler':
        box(steel, 0, top, zf, .011, y - top, .008, .0015)                                   # wide square post
        box(glow, 0, y - .0045, zf + .0042, .0045, .0045, .001, .0004)
    else:                                                                                # stinger: triangular post
        beam(steel, (0, top, zf), (0, y - .001, zf), .012, .001)
        box(glow, 0, y - .006, zf + .004, .0035, .005, .001, .0004)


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
        'glow': (GLOW[weapon.style], 0.0, .4),
    }
    if weapon.style in ('rake', 'wasp', 'mauler', 'stinger'):   # machined sight body and its lighter bevel highlights
        materials['sight'] = ((.050, .054, .060), .18, .82)       # matte
        materials['sightEdge'] = ((.105, .112, .122), .22, .70)   # a soft, matte edge break, not a shine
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
        if name == 'glow':
            gltf['materials'][-1]['emissiveFactor'] = list(color)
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
