#!/usr/bin/env python3
"""Generate the Meridian (yacht) surface atlas. In code, no downloads.

Same layout and conventions as gen_aegean.py. Cells (rules in TEXMAPS.meridian, src/b_engine.js):
  0 teak decking (narrow planks, black caulking, grain)   1 carpet (loop pile)
  2 marble (veins)                                       3 brushed steel
  4 lacquered wood (figured grain)                       5 upholstery (fine weave)
  6 teak, planks the other way                           7 gloss paint (faint orange peel; spare)
Usage: python3 tools/tex/gen_yacht.py [--preview out.png]
"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import gen_aegean as g
g.rng0 = 9191
from gen_aegean import N, G, C, spec_noise, aniso_noise, warp, voronoi, normals, cavity, blur, norm01, XX, YY
rng = g.rng

def t_teak(planks=10):
    pw = N / planks; pid = np.floor(XX / pw).astype(int) % planks; fx = (XX % pw) / pw
    caulk = np.clip(1 - np.minimum(fx, 1 - fx) * pw / 2.2, 0, 1)
    # butt joints: each plank row has a joint at a random v
    r = rng(1); jv = r.random(planks)[pid] * N; jd = np.abs(((YY - jv + N / 2) % N) - N / 2); butt = np.clip(1 - jd / 1.6, 0, 1) * (1 - caulk)
    grain = aniso_noise(2, .3, 8., 2.2); fine = spec_noise(3, 1.0, 60)
    tone = r.random(planks)[pid]; weather = spec_noise(4, 2.6)
    L = .5 + (grain - .5) * .22 + (tone - .5) * .12 + (fine - .5) * .05 + (weather - .5) * .06
    A = np.stack([L * 1.05, L * .98, L * .86], -1)
    A = A * (1 - np.maximum(caulk, butt)[..., None] * .85)
    H = (1 - np.maximum(caulk, butt)) * .6 + (grain - .5) * .12
    R = .7 + (fine - .5) * .08 + caulk * .1
    return A, H, R, 7.0, .3

def t_carpet():
    loops = spec_noise(11, .6, 120); mid = spec_noise(12, 1.6, 10); tr = aniso_noise(13, 1., 4., 2.0)
    L = .5 + (loops - .5) * .14 + (mid - .5) * .06 + (tr - .5) * .03
    A = np.stack([L, L, L], -1)
    H = loops * .7 + mid * .2
    R = .96
    return A, H, R, 5.0, .4

def t_marble():
    base = spec_noise(21, 3.0, 1, 6); w1 = spec_noise(22, 3.0, 1, 5); w2 = spec_noise(23, 3.0, 1, 5)
    v1 = warp(base, (w1 - .5) * 120, (w2 - .5) * 120)
    t1 = v1 * 7; vein = np.clip(1 - np.abs(t1 - np.round(t1)) / .035, 0, 1) * np.clip((spec_noise(24, 2.4) - .35) * 3, 0, 1)
    v2 = warp(spec_noise(25, 3.0, 1, 8), (w2 - .5) * 80, (w1 - .5) * 80) * 12; vein2 = np.clip(1 - np.abs(v2 - np.round(v2)) / .025, 0, 1) * .5
    cloud = spec_noise(26, 2.2); vein = blur(vein, 1.2); vein2 = blur(vein2, .8)
    L = .56 + (cloud - .5) * .1 - vein * .2 - vein2 * .08
    A = np.stack([L, L * .99, L * .97], -1)
    H = 1 - vein * .1
    R = .14 + vein * .05
    return A, H, R, 1.5, .05

def t_steel():
    br = aniso_noise(31, 40., .2, 1.2); fine = spec_noise(32, .5, 120); smear = spec_noise(33, 2.6)
    L = .5 + (br - .5) * .16 + (fine - .5) * .04 + (smear - .5) * .04
    A = np.stack([L, L * 1.005, L * 1.02], -1)
    H = br * .5
    R = .34 + (br - .5) * .1 + (smear - .5) * .06
    return A, H, R, 2.0, .1

def t_lacquer():
    fig = aniso_noise(41, .3, 9., 2.2); fig = warp(fig, (spec_noise(42, 3) - .5) * 40, 0)
    rings = np.sin(fig * 60) * .5 + .5; cur = spec_noise(43, 2.8)
    L = .5 + (fig - .5) * .11 + (rings - .5) * .03 + (cur - .5) * .05
    A = np.stack([L * 1.06, L * .98, L * .88], -1)
    H = np.full_like(L, .5) + (fig - .5) * .02
    R = .18 + (fig - .5) * .04
    return A, H, R, 1.0, .05

def t_upholstery():
    wx = np.sin(XX / N * 2 * np.pi * 96) * .5 + .5; wy = np.sin(YY / N * 2 * np.pi * 96) * .5 + .5
    weave = np.where(((XX // 5 + YY // 5) % 2) == 0, wx, wy); slub = spec_noise(51, 1.4, 20)
    L = .5 + (weave - .5) * .08 + (slub - .5) * .06
    A = np.stack([L, L, L], -1)
    H = weave * .6 + slub * .2
    R = .9
    return A, H, R, 4.0, .3

def t_teak_v():
    A, H, R, st, k = t_teak()
    return np.transpose(A, (1, 0, 2)), H.T, R.T, st, k

def t_gloss():
    op = spec_noise(61, 1.0, 40)
    L = .5 + (op - .5) * .02
    A = np.stack([L, L, L], -1)
    return A, op * .2, np.full_like(L, .2), 1.5, 0.

TILES = [t_teak, t_carpet, t_marble, t_steel, t_lacquer, t_upholstery, t_teak_v, t_gloss]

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
    Image.fromarray((atlA * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'yacht_a.jpg'), quality=88)
    Image.fromarray((atlN * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'yacht_n.jpg'), quality=86)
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
