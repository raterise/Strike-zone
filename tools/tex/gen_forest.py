#!/usr/bin/env python3
"""Generate the Forest surface atlas. In code, no downloads.

Same layout and conventions as gen_aegean.py (4 x 2 cells of 512 px: a 480 px tile plus a 16 px wrapped gutter):
  tex/forest_a.jpg  albedo detail (mean ~0.5; the shader multiplies the map's own colour by 2x this)
  tex/forest_n.jpg  R,G = tangent-space normal x,y (0.5 = flat), B = roughness
Cells (index = shader tile; the material -> tile rules are in TEXMAPS.forest, src/b_engine.js):
  0 forest dirt (packed soil, pebbles, pine needles, twigs)   1 grass (blades, clover, bare patches)
  2 rock face (strata, facets, fractures)                      3 rock top (weathered, moss and lichen)
  4 bark (vertical fissures and plates)                        5 corrugated roofing (paint, rust)
  6 weathered boards, horizontal                               7 weathered boards, vertical
Usage: python3 tools/tex/gen_forest.py [--preview out.png]
"""
import sys, os
import numpy as np
from PIL import Image
import cv2
sys.path.insert(0, os.path.dirname(__file__))
import gen_aegean as g
g.rng0 = 7717                       # own seeds
import gen_urban as gu
g.rng0 = 7717
from gen_aegean import N, G, C, spec_noise, aniso_noise, warp, voronoi, normals, cavity, blur, norm01, XX, YY
rng = g.rng

def strokes(seed, n, lmin, lmax, width=1, angle=None, spread=np.pi):
    """n short straight strokes (needles, twigs, blades), periodic. Returns coverage 0..1 and a per-stroke shade map."""
    r = rng(seed); cov = np.zeros((N, N), np.float32); shade = np.zeros((N, N), np.float32)
    big = np.zeros((N * 3, N * 3), np.float32); bsh = np.zeros_like(big)
    for _ in range(n):
        x, y = r.random() * N + N, r.random() * N + N
        a = (r.random() - .5) * 2 * spread + (angle if angle is not None else 0)
        L = r.uniform(lmin, lmax); s = r.random()
        p0 = (int(x), int(y)); p1 = (int(x + np.cos(a) * L), int(y + np.sin(a) * L))
        cv2.line(big, p0, p1, 1.0, width, cv2.LINE_AA); cv2.line(bsh, p0, p1, float(s), width, cv2.LINE_AA)
    for i in range(3):
        for j in range(3):
            cov = np.maximum(cov, big[i * N:(i + 1) * N, j * N:(j + 1) * N]); shade = np.maximum(shade, bsh[i * N:(i + 1) * N, j * N:(j + 1) * N])
    return np.clip(cov, 0, 1), shade

def t_dirt():
    soil = spec_noise(1, 2.3); fine = spec_noise(2, 1.0, 50); damp = spec_noise(3, 2.8, 1)
    f1, f2, cid, n = voronoi(4, 700)
    ps = rng(5).random(n)[cid]
    peb = np.clip(1 - f1 / (2.2 + ps * 4.5), 0, 1) ** .7 * (rng(6).random(n)[cid] > .6)
    psh = rng(7).random(n)[cid]
    nd, nsh = strokes(8, 2600, 7, 16, 1)                 # fallen pine needles
    tw, tsh = strokes(9, 40, 25, 70, 2)                  # twigs
    rut = np.clip(1 - np.abs(aniso_noise(10, .4, 6., 2.6) - .5) / .06, 0, 1) * .6  # faint boot and cart ruts, run along v
    L = .47 + (soil - .5) * .14 + (fine - .5) * .08 - (damp - .5) * .1 - rut * .06
    L = L * (1 - peb * .5) + (.4 + psh * .2) * peb * .5
    A = L[..., None] * np.array([1.0, .98, .94])
    needle = np.stack([.5 + nsh * .2, .36 + nsh * .1, .2 + nsh * .06], -1)
    m = (nd * .85)[..., None]; A = A * (1 - m) + needle * m
    twig = np.stack([.34 + tsh * .1, .26 + tsh * .06, .18 + tsh * .04], -1)
    m = (tw * .9)[..., None]; A = A * (1 - m) + twig * m
    H = soil * .4 + peb ** .8 * .4 + fine * .08 + nd * .08 + tw * .15 - rut * .1
    R = .92 - peb * .12 - (damp - .5) * .08
    return A, H, R, 10.0, .4

def t_grass():
    base = spec_noise(11, 2.4); fine = spec_noise(12, 1.0, 60)
    bl, bsh = strokes(13, 5200, 6, 14, 1, angle=-np.pi / 2, spread=.7)     # blades, mostly upright in the image
    bl2, bsh2 = strokes(14, 2400, 4, 9, 1)
    clov = blur((spec_noise(15, 2.2, 6) > .7).astype(np.float32), 1.0) * (spec_noise(16, 2.6) > .55)
    bare = np.clip((spec_noise(17, 2.8, 1) - .66) * 4, 0, 1)
    L = .44 + (base - .5) * .12 + (fine - .5) * .06 - bare * .02
    A = L[..., None] * np.array([1., 1., 1.])
    gcol = np.stack([.48 + bsh * .14, .52 + bsh * .12, .44 + bsh * .06], -1)
    m = (bl * .8)[..., None]; A = A * (1 - m) + gcol * m
    m = (bl2 * .6)[..., None]; A = A * (1 - m) + np.stack([.4 + bsh2 * .2, .44 + bsh2 * .16, .36 + bsh2 * .08], -1) * m
    A = A * (1 - clov[..., None] * .25) + clov[..., None] * .25 * np.array([.4, .56, .36])
    dirt = np.array([.62, .5, .36]) * (.8 + .4 * fine[..., None])
    A = A * (1 - bare[..., None] * .7) + dirt * bare[..., None] * .7
    H = base * .3 + bl * .25 + bl2 * .15 + fine * .1 - bare * .15
    R = .9
    return A, H, R, 8.0, .4

def t_rocktop():
    A, H, R, st = g.t_rockface()
    moss = np.clip((spec_noise(21, 2.5, 2) - .55) * 3.5, 0, 1); lich = (spec_noise(22, 1.6, 12) > .78).astype(np.float32) * (spec_noise(23, 2.8) > .5)
    lich = blur(lich, .8); fine = spec_noise(24, 1.0, 50)
    A = A * (1 - moss[..., None] * .75) + moss[..., None] * .75 * np.stack([.36 + fine * .1, .46 + fine * .1, .26 + fine * .05], -1) * 1.1
    A = A * (1 - lich[..., None] * .5) + lich[..., None] * .5 * np.array([.7, .7, .58])
    H = H * (1 - moss * .5) + moss * (.5 + fine * .2)
    R = R + moss * .05
    return A, H, R, st, .35

def t_bark():
    fis = aniso_noise(31, .35, 9., 2.4)                  # fissures run along v (up the trunk)
    fis = warp(fis, 0, (spec_noise(32, 3) - .5) * 20)
    ridge = 1 - np.abs(fis - .5) * 2                      # plates between fissures
    plate = np.clip((ridge - .35) * 2.2, 0, 1)
    f1, f2, cid, n = voronoi(33, 0, aspect=1, jitter=.8, grid=(14, 6))
    cross = np.clip(1 - (f2 - f1) / 2.2, 0, 1) * .6
    fine = spec_noise(34, 1.2, 40); moss = np.clip((spec_noise(35, 2.6, 1) - .62) * 3, 0, 1)
    L = .38 + plate * .2 + (fine - .5) * .08 - cross * .12
    A = L[..., None] * np.array([1.04, .98, .9])
    A = A * (1 - moss[..., None] * .5) + moss[..., None] * .5 * np.array([.38, .44, .28])
    H = plate * .8 + fine * .1 - cross * .3
    R = .9
    return A, H, R, 12.0, .5

def t_boards_h():
    A, H, R, st = g.t_planks(False)
    return np.transpose(A, (1, 0, 2)), H.T, (R.T if np.ndim(R) == 2 else R), st, .3

def t_boards_v():
    A, H, R, st = g.t_planks(False)
    return A, H, R, st, .3

TILES = [t_dirt, t_grass, lambda: g.t_rockface() + (.35,), t_rocktop, t_bark, gu.t_corrugated, t_boards_h, t_boards_v]

def main():
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'tex')
    atlA = np.zeros((2 * C, 4 * C, 3), np.float32); atlN = np.zeros((2 * C, 4 * C, 3), np.float32)
    for i, f in enumerate(TILES):
        A, H, R, st, k = f()
        R = np.broadcast_to(np.asarray(R, np.float32), (N, N))
        A = np.clip(A, 0, 1); A = A * (.5 / max(A.mean(), 1e-3))
        Hn = norm01(H); Nm = normals(Hn, st); cav = cavity(Hn)
        A = A * (1 - k / 2 + k * cav[..., None])
        Np = np.concatenate([Nm[..., :2] * .5 + .5, np.clip(R, 0, 1)[..., None]], -1)
        cx, cy = i % 4, i // 4
        atlA[cy * C:(cy + 1) * C, cx * C:(cx + 1) * C] = np.pad(np.clip(A, 0, 1), ((G, G), (G, G), (0, 0)), mode='wrap')
        atlN[cy * C:(cy + 1) * C, cx * C:(cx + 1) * C] = np.pad(Np, ((G, G), (G, G), (0, 0)), mode='wrap')
    Image.fromarray((atlA * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'forest_a.jpg'), quality=88)
    Image.fromarray((atlN * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'forest_n.jpg'), quality=86)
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
