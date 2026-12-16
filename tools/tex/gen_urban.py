#!/usr/bin/env python3
"""Generate the shared 'urban' surface atlas (Ashfall, Stackyard, Neon, Dead Mall). In code, no downloads.

Same layout and conventions as gen_aegean.py (4 x 2 cells of 512 px: a 480 px tile plus a 16 px wrapped gutter):
  tex/urban_a.jpg  albedo detail (mean ~0.5; the shader multiplies the map's own colour by 2x this)
  tex/urban_n.jpg  R,G = tangent-space normal x,y (0.5 = flat), B = roughness
Cells (index = shader tile; which material uses which tile is set per map in TEXMAPS, src/b_engine.js):
  0 cast concrete wall (formwork boards, tie holes, streaks)   1 concrete slab (saw-cut joints, cracks, stains)
  2 brick (stretcher bond, 4 x 9 per tile)                     3 asphalt (aggregate, cracks, patches)
  4 rubble and ash ground                                      5 corrugated sheet (paint, chips, rust)
  6 cement render (painted)                                   7 weathered wood
Usage: python3 tools/tex/gen_urban.py [--preview out.png]
"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import gen_aegean as g
from gen_aegean import N, G, C, spec_noise, aniso_noise, warp, voronoi, normals, cavity, blur, norm01, XX, YY

g.rng0 = 5303                       # own seeds: not a copy of Aegean's tiles
rng = g.rng

def cracks(seed, thr=.006, keep=.6, warpamt=30):
    """Thin wandering cracks (periodic)."""
    a = spec_noise(seed, 2.4, 2); b = spec_noise(seed + 1, 3)
    c = np.abs(warp(a, (b - .5) * warpamt, (spec_noise(seed + 2, 3) - .5) * warpamt) - .5)
    return np.clip(1 - c / thr, 0, 1) * (spec_noise(seed + 3, 3) > keep)

def t_conc_wall():
    big = spec_noise(1, 2.6); mid = spec_noise(2, 2.0, 4); fine = spec_noise(3, 1.1, 60)
    # formwork: 4 board courses per tile (60 cm), faint grain within each board, a lip at each joint
    row = (YY * 4 / N); fr = row % 1
    lip = np.clip(1 - np.minimum(fr, 1 - fr) / .015, 0, 1)
    board = rng(4).random(4)[row.astype(int) % 4]
    grain = aniso_noise(5, 7., .4, 2.0)
    # tie holes on a 2 x 2 grid per tile
    hx = (XX % (N / 2)) - N / 4; hy = (YY % (N / 2)) - N / 4 + N / 8 * 0
    hole = np.clip(1 - np.hypot(hx, (YY % (N / 2)) - N / 8) / 7, 0, 1)
    bug = (spec_noise(6, .3) > .975).astype(np.float32); bug = blur(bug, .9)          # air holes
    streak = aniso_noise(7, .6, 9., 2.2); streak = np.clip((streak - .55) * 3, 0, 1)    # water streaks, run vertically
    cr = cracks(8, .005, .66)
    H = big * .3 + mid * .2 + fine * .06 + (board - .5) * .06 + grain * .04 - lip * .25 - hole * .8 - bug * .5 - cr * .5
    L = (.5 + (big - .5) * .1 + (mid - .5) * .05 + (fine - .5) * .06 + (board - .5) * .05 + (grain - .5) * .02
         - lip * .06 - hole * .35 - bug * .2 - streak * .12 - cr * .15)
    A = np.stack([L, L * .995, L * .985], -1)
    R = .86 + (fine - .5) * .08 - streak * .1
    return A, H, R, 8.0, .3

def t_conc_slab():
    big = spec_noise(11, 2.6); mid = spec_noise(12, 1.9, 5); fine = spec_noise(13, 1.0, 80)
    # saw-cut joints: one across the tile edges, one through the middle (2 m bays on a 4 m tile)
    jx = np.minimum(XX % (N / 2), N / 2 - XX % (N / 2)); jy = np.minimum(YY % (N / 2), N / 2 - YY % (N / 2))
    joint = np.clip(1 - np.minimum(jx, jy) / 2.2, 0, 1)
    bay = rng(14).random(4)[((XX // (N / 2)) + 2 * (YY // (N / 2))).astype(int) % 4]
    agg = (fine > .8).astype(np.float32) * .5 + (spec_noise(15, .4) > .9) * .5       # exposed aggregate specks
    stain = blur((spec_noise(16, 2.8, 2) > .7).astype(np.float32), 8)                # oil and water stains
    tyre = aniso_noise(17, .3, 8., 2.4); tyre = np.clip((tyre - .6) * 2.5, 0, 1) * (spec_noise(18, 2.5) > .5)
    cr = cracks(19, .005, .62, 40)
    pop = (spec_noise(20, .3) > .985).astype(np.float32); pop = blur(pop, 1.2)        # spalled pits
    H = big * .2 + mid * .15 + agg * .03 - joint * .9 - cr * .6 - pop * .5
    L = (.5 + (big - .5) * .08 + (mid - .5) * .07 + (bay - .5) * .06 + (agg - .25) * .05
         - stain * .12 - tyre * .07 - joint * .25 - cr * .16 - pop * .12)
    A = np.stack([L, L * .99, L * .97], -1)
    R = .84 + (fine - .5) * .06 - stain * .22
    return A, H, R, 9.0, .3

def t_brick(cols=4, rows=9):
    r = rng(21)
    ry = YY * rows / N; row = np.floor(ry).astype(int) % rows; fy = ry % 1
    rx = XX * cols / N + (row % 2) * .5; col = np.floor(rx).astype(int) % cols; fx = rx % 1
    idx = row * cols + col
    tone = r.random(rows * cols)[idx]; tone2 = r.random(rows * cols)[idx]
    mx = np.minimum(fx, 1 - fx) * N / cols; my = np.minimum(fy, 1 - fy) * N / rows     # px to the brick edge
    wob = (spec_noise(22, 2.2, 6) - .5) * 2.2
    mort = np.clip(1 - (np.minimum(mx, my) + wob - 4.5) / 2.5, 0, 1)                  # ~1 cm joints
    chip = np.clip(1 - (np.minimum(mx, my) - 2) / 8, 0, 1) * (spec_noise(23, 1.4, 8) > .68)
    face = spec_noise(24, 1.2, 30); burn = spec_noise(25, 2.4)
    soot = np.clip((spec_noise(26, 2.8, 1) - .55) * 2.5, 0, 1)
    bul = (rng(27).random(rows * cols)[idx] > .9) * (1 - mort)                          # a few darker, overfired bricks
    Lb = .5 + (tone - .5) * .18 + (face - .5) * .08 + (burn - .5) * .05 - bul * .12 - chip * .05
    Lm = .66 + (face - .5) * .05
    L = Lb * (1 - mort) + Lm * mort
    L *= 1 - soot * .3
    hue = np.stack([1 + (tone2 - .5) * .06, 1 - (tone2 - .5) * .01, 1 - (tone2 - .5) * .05], -1)
    mcol = np.array([.78, .8, .82]) / .8            # mortar is grey, not brick-red (the map's colour is red)
    A = L[..., None] * (hue * (1 - mort[..., None]) + mcol * mort[..., None])
    H = (1 - mort) * .7 + (face - .5) * .1 - chip * .4 + (tone - .5) * .05
    R = .86 + mort * .06
    return A, H, R, 8.0, .4

def t_asphalt():
    big = spec_noise(31, 2.5); mid = spec_noise(32, 1.8, 6)
    f1, f2, cid, n = voronoi(33, 9000)
    stone = np.clip(1 - f1 / 2.2, 0, 1) * (rng(34).random(n)[cid] > .45)                # aggregate
    sh = rng(35).random(n)[cid]
    cr = cracks(36, .007, .55, 50)
    # alligator cracking in one patch
    f1b, f2b, _, _ = voronoi(37, 70)
    ally = np.clip(1 - (f2b - f1b) / 2.0, 0, 1) * blur((spec_noise(38, 3) > .68).astype(np.float32), 10)
    patch = blur((spec_noise(39, 3.2, 1) > .74).astype(np.float32), 1.5)              # darker repair patch
    oil = blur((spec_noise(40, 2.5, 3) > .78).astype(np.float32), 6)
    H = big * .1 + stone * .25 + mid * .05 - cr * .7 - ally * .5 + patch * .1
    L = (.5 + (big - .5) * .08 + (mid - .5) * .05 + stone * (sh - .3) * .22
         - cr * .2 - ally * .14 - patch * .1 - oil * .1)
    A = np.stack([L, L, L * 1.01], -1)
    R = .9 - stone * .1 - oil * .25 - patch * .05
    return A, H, R, 9.0, .3

def t_rubble():
    dust = spec_noise(41, 2.3); fine = spec_noise(42, 1.0, 60)
    f1, f2, cid, n = voronoi(43, 260)
    size = rng(44).random(n)[cid]
    isch = rng(45).random(n)[cid] > .5
    chunk = np.clip(1 - f1 / (6 + size * 16), 0, 1) ** .5 * isch                        # broken concrete chunks
    flat = rng(46).random(n)[cid]
    f1g, _, cg, ng = voronoi(47, 2400)
    grav = np.clip(1 - f1g / 2.5, 0, 1) * (rng(48).random(ng)[cg] > .4)                 # gravel
    gsh = rng(49).random(ng)[cg]
    ash = np.clip((spec_noise(50, 2.6, 1) - .5) * 3, 0, 1)                              # drifts of pale ash
    char = np.clip((spec_noise(51, 2.2, 2) - .62) * 4, 0, 1)                            # scorched patches
    reb = np.clip(1 - np.abs(aniso_noise(52, 6., .3, 2.6) - .5) / .01, 0, 1) * (spec_noise(53, 3) > .8)
    L = .46 + (dust - .5) * .12 + (fine - .5) * .07 + ash * .1 - char * .2
    L = L * (1 - grav * .6) + (.35 + gsh * .3) * grav * .6
    L = L * (1 - chunk) + (.5 + (flat - .5) * .2 + (fine - .5) * .05) * chunk
    L -= reb * .18
    A = np.stack([L, L * .985, L * .96], -1)
    A[..., 0] += reb * .03
    H = dust * .3 + chunk * (.6 + flat * .3) + grav * .15 + fine * .05
    R = .92 - chunk * .05
    return A, H, R, 14.0, .4

def t_corrugated():
    # ribs run up the sheet: 8 per tile (25 cm pitch on a 2 m tile), same as the old procedural rib
    rib = np.sin(XX / N * 8 * 2 * np.pi)
    seam = np.clip(1 - np.minimum(YY % (N / 2), N / 2 - YY % (N / 2)) / 2.5, 0, 1)     # sheet laps every metre
    screws = np.clip(1 - np.hypot((XX % (N / 8)) - N / 16 * 0 - N / 32, np.minimum(YY % (N / 2), N / 2 - YY % (N / 2)) - 8) / 3, 0, 1)
    paint = spec_noise(61, 2.4); fine = spec_noise(62, 1.1, 60)
    run = aniso_noise(63, .5, 10., 2.2)                                                 # streaks running down
    chip = blur(((spec_noise(64, 2.0, 3) * (.6 + .4 * fine)) > .66).astype(np.float32), .8)
    rust = np.clip((spec_noise(65, 2.6, 1) - .6) * 3, 0, 1) * (.5 + .5 * run)
    dent = blur((spec_noise(66, 2.8, 1) - .5), 6)
    L = .5 + (paint - .5) * .07 + (fine - .5) * .04 + (run - .5) * .08 + rib * .03 - seam * .1 - screws * .15
    base = np.stack([L, L, L], -1)
    rc = np.stack([.62 + fine * .1, .38 + fine * .06, .24 + fine * 0], -1) * (1 + (run[..., None] - .5) * .3)   # rust, then multiplied by the paint colour
    mix = np.clip(rust * .8 + chip * .6, 0, 1)[..., None]
    A = base * (1 - mix) + rc * mix
    H = rib * .5 + dent * .3 - seam * .2 + screws * .2 - chip * .05
    R = .55 + mix[..., 0] * .35 + (fine - .5) * .06
    return A, H, R, 10.0, .2

def t_render():
    """painted cement render (Dead Mall's walls): trowel marks, hairline cracks, damp tide marks"""
    A, H, R, st = g.t_plaster()
    damp = np.clip((aniso_noise(71, .6, 6., 2.4) - .55) * 2.5, 0, 1); cr = cracks(72, .004, .7, 25)
    A = A * (1 - damp[..., None] * .1 - cr[..., None] * .2); H = H - cr * .4
    return A, H, R, st, .3

TILES = [t_conc_wall, t_conc_slab, t_brick, t_asphalt, t_rubble, t_corrugated,
         t_render, lambda: g.t_planks(False)[:4] + (.3,)]

def main():
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'tex')
    atlA = np.zeros((2 * C, 4 * C, 3), np.float32); atlN = np.zeros((2 * C, 4 * C, 3), np.float32)
    for i, f in enumerate(TILES):
        A, H, R, st, k = f()
        A = np.clip(A, 0, 1); A = A * (.5 / max(A.mean(), 1e-3))
        Hn = norm01(H); Nm = normals(Hn, st); cav = cavity(Hn)
        A = A * (1 - k / 2 + k * cav[..., None])
        Np = np.concatenate([Nm[..., :2] * .5 + .5, np.clip(R, 0, 1)[..., None]], -1)
        cx, cy = i % 4, i // 4
        atlA[cy * C:(cy + 1) * C, cx * C:(cx + 1) * C] = np.pad(np.clip(A, 0, 1), ((G, G), (G, G), (0, 0)), mode='wrap')
        atlN[cy * C:(cy + 1) * C, cx * C:(cx + 1) * C] = np.pad(Np, ((G, G), (G, G), (0, 0)), mode='wrap')
    Image.fromarray((atlA * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'urban_a.jpg'), quality=88)
    Image.fromarray((atlN * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'urban_n.jpg'), quality=86)
    if '--preview' in sys.argv:
        p = sys.argv[sys.argv.index('--preview') + 1]; rows = []
        for i in range(8):
            cx, cy = i % 4, i // 4
            a = atlA[cy * C + G:cy * C + G + N, cx * C + G:cx * C + G + N]; n = atlN[cy * C + G:cy * C + G + N, cx * C + G:cx * C + G + N]
            nx, ny = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
            lit = np.clip(nx * -.5 + ny * -.5 + nz * .7, 0, 1)[..., None] * 1.2 + .25
            rows.append(np.tile(np.clip(a * 1.6 * lit, 0, 1), (2, 2, 1))[:600, :600])
        img = np.concatenate([np.concatenate(rows[:4], 1), np.concatenate(rows[4:], 1)], 0)
        Image.fromarray((img * 255).astype(np.uint8)).save(p)
    print('wrote', out)

if __name__ == '__main__':
    main()
