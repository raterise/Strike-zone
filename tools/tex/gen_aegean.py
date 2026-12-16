#!/usr/bin/env python3
"""Generate Aegean's surface textures (tileable, in code, no downloads).

Writes two atlases of 4 x 2 cells, 512 px each (a 480 px tile plus a 16 px wrapped gutter):
  tex/aegean_a.jpg  albedo detail (mean ~0.5; the shader multiplies the map's own colour by 2x this)
  tex/aegean_n.jpg  R,G = tangent-space normal x,y (0.5 = flat), B = roughness
Cells (index = shader tile):
  0 lime plaster (walls)        1 lane paving, white grout (streets)
  2 rock face (cliffs)          3 rocky ground (cliff tops, terrain)
  4 flagstones (squares)        5 cut stone blocks (stone walls)
  6 foliage (trees, shrubs, flowers)   7 weathered wood
Usage: python3 tools/tex/gen_aegean.py [--preview out.png]
"""
import sys, os
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image

N = 480          # tile size
G = 16           # gutter each side
C = N + 2 * G    # cell size (512)
rng0 = 9101

def rng(s): return np.random.default_rng(rng0 + s)

def spec_noise(seed, beta=2.0, lo=1.0, hi=None):
    """Tileable noise: white noise shaped by 1/f^beta in Fourier space. Returns 0..1."""
    r = rng(seed)
    w = r.standard_normal((N, N))
    F = np.fft.fft2(w)
    fy = np.fft.fftfreq(N)[:, None] * N
    fx = np.fft.fftfreq(N)[None, :] * N
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    amp = 1.0 / f ** (beta / 2)
    amp[f < lo] = 0
    if hi: amp *= np.exp(-(f / hi) ** 2)
    out = np.real(np.fft.ifft2(F * amp))
    out -= out.min(); out /= out.max() + 1e-9
    return out

def aniso_noise(seed, sx, sy, beta=2.0):
    """Stretched noise (strokes, grain, strata): scale frequencies per axis."""
    r = rng(seed)
    w = r.standard_normal((N, N))
    F = np.fft.fft2(w)
    fy = np.fft.fftfreq(N)[:, None] * N * sy
    fx = np.fft.fftfreq(N)[None, :] * N * sx
    f = np.sqrt(fx * fx + fy * fy); f[0, 0] = 1
    amp = 1.0 / f ** (beta / 2); amp[f < 1] = 0
    out = np.real(np.fft.ifft2(F * amp))
    out -= out.min(); out /= out.max() + 1e-9
    return out

YY, XX = np.mgrid[0:N, 0:N].astype(np.float32)

def warp(img, dx, dy):
    """Periodic warp by displacement fields (pixels)."""
    x = (XX + dx) % N; y = (YY + dy) % N
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    x1 = (x0 + 1) % N; y1 = (y0 + 1) % N
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x1] * fx * (1 - fy) + img[y1, x0] * (1 - fx) * fy + img[y1, x1] * fx * fy)

def voronoi(seed, pts, aspect=1.0, jitter=1.0, grid=None):
    """Periodic Voronoi: F1, F2 distances (px) and the cell id of each pixel."""
    r = rng(seed)
    if grid:
        gx, gy = grid
        cx, cy = np.meshgrid((np.arange(gx) + .5) / gx, (np.arange(gy) + .5) / gy)
        P = np.stack([cx.ravel() + (r.random(gx * gy) - .5) * jitter / gx, cy.ravel() + (r.random(gx * gy) - .5) * jitter / gy], 1) * N
    else:
        P = r.random((pts, 2)) * N
    P %= N
    Q = np.stack([XX.ravel(), YY.ravel() * aspect], 1)
    Ps = P.copy(); Ps[:, 1] *= aspect
    t = cKDTree(Ps, boxsize=[N, N * aspect])
    d, i = t.query(Q, k=2)
    return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), i[:, 0].reshape(N, N), len(P)

def normals(H, strength):
    """Tangent-space normal from a height field (periodic central differences). x = +u (right), y = +v (down in image = +v world)."""
    dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * .5 * strength
    dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * .5 * strength
    n = np.stack([-dx, -dy, np.ones_like(H)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n

def cavity(H, rad=6):
    """Darkening in hollows / cracks (cheap AO): height minus its blurred self."""
    b = blur(H, rad)
    return np.clip((H - b) * 4 + .5, 0, 1)

def blur(img, s):
    """Periodic Gaussian blur (FFT), so tiles stay seamless."""
    img = img.astype(np.float32); h, w = img.shape[:2]
    fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (np.pi * s) ** 2 * (fx * fx + fy * fy))
    return np.real(np.fft.ifft2(np.fft.fft2(img) * g)).astype(np.float32)

def norm01(a):
    a = a - a.min(); return a / (a.max() + 1e-9)

def tint(L, rgb):
    """Luminance map -> colour, with a slight hue."""
    return np.stack([L * rgb[0], L * rgb[1], L * rgb[2]], -1)

# ---------------------------------------------------------------- tiles
def t_plaster():
    big = spec_noise(1, 2.6); mid = spec_noise(2, 2.0, 4); fine = spec_noise(3, 1.2, 40)
    stroke = aniso_noise(4, 1.0, 6.0, 2.2)                 # trowel sweeps, mostly horizontal
    stroke = warp(stroke, (spec_noise(5, 3) - .5) * 40, (spec_noise(6, 3) - .5) * 40)
    pits = (spec_noise(7, .2) > .985).astype(np.float32); pits = blur(pits, .8)
    crack = np.abs(warp(spec_noise(8, 2.4, 2), (mid - .5) * 30, (big - .5) * 30) - .5)
    cr = np.clip(1 - crack / .006, 0, 1) * (spec_noise(9, 3) > .62)
    H = big * .5 + stroke * .35 + mid * .2 + fine * .05 - pits * .6 - cr * .5
    L = .5 + (big - .5) * .07 + (stroke - .5) * .05 + (fine - .5) * .04 - pits * .18 - cr * .14
    L += (blur(spec_noise(10, 2.8), 3) - .5) * .05          # older coats of lime showing through
    A = tint(L, (1.0, .995, .975))
    R = np.full_like(L, .82) + (fine - .5) * .1
    return A, H, R, 9.0

def t_paving():
    f1, f2, cid, n = voronoi(11, 0, jitter=.85, grid=(5, 6))
    edge = f2 - f1
    wob = (spec_noise(12, 2.2, 3) - .5) * 5
    grout = np.clip(1 - (edge + wob - 4) / 4, 0, 1)        # white grout lines ~8 px (4 cm)
    shade = rng(13).random(n)[cid]
    sf = spec_noise(14, 1.8, 6); sfine = spec_noise(15, 1.0, 50)
    dome = np.clip(edge / 30, 0, 1) ** .5
    chip = (spec_noise(16, 1.5, 10) > .7) * np.clip(1 - edge / 10, 0, 1)
    stone = .36 + shade * .1 + (sf - .5) * .1 + (blur(sfine, 1.2) - .5) * .03 - chip * .05
    L = stone * (1 - grout) + (.6 + (sf - .5) * .05) * grout
    hue_stone = np.stack([np.ones_like(L), np.ones_like(L) * .99, np.ones_like(L) * (.96 + shade * .04)], -1)
    A = L[..., None] * (hue_stone * (1 - grout[..., None]) + np.array([1, .99, .96]) * grout[..., None])
    H = dome * .6 + (sf - .5) * .2 + blur(sfine, 1.2) * .02 - grout * .8 - chip * .3
    R = .8 - shade * .06 + grout * .15 + (sfine - .5) * .05
    return A, H, R, 9.0

def t_rockface():
    warpx = (spec_noise(21, 3.0) - .5) * 70
    strata = aniso_noise(22, 6.0, .5, 2.6)                  # layers run along u (horizontal)
    strata = warp(strata, warpx, (spec_noise(23, 3) - .5) * 30)
    # faceted blocks: each Voronoi cell is a tilted plane, fractures between them
    f1, f2, cid, n = voronoi(29, 0, aspect=1.0, jitter=.9, grid=(5, 7))
    r = rng(30); gx = r.uniform(-1, 1, n)[cid]; gy = r.uniform(-1, 1, n)[cid]; base = r.random(n)[cid]
    facet = base * .5 + (gx * XX + gy * YY) / N * .5
    facet = facet - blur(facet, 40)
    frac = np.clip(1 - (f2 - f1) / 3.0, 0, 1) * blur((spec_noise(31, 2.4, 2) > .5).astype(np.float32), 6)
    ridge = 1 - np.abs(spec_noise(24, 2.0, 3) - .5) * 2
    fine = spec_noise(27, 1.2, 30)
    H = strata * .35 + norm01(facet) * .45 + ridge * .15 + fine * .08 - frac * .5
    L = .47 + (strata - .5) * .2 + (base - .5) * .1 + (fine - .5) * .07 - frac * .14
    band = aniso_noise(28, 10., .4, 2.6)
    col = np.stack([1 + (band - .5) * .12, 1 + (band - .5) * .03, .94 - (band - .5) * .08], -1)
    A = L[..., None] * col
    R = .88 + (fine - .5) * .08
    return A, H, R, 18.0

def t_ground():
    soil = spec_noise(31, 2.2); fine = spec_noise(32, 1.0, 40)
    f1, f2, cid, n = voronoi(33, 520)
    psize = rng(34).random(n)[cid]
    peb = np.clip(1 - f1 / (3 + psize * 6), 0, 1) ** .7 * (rng(35).random(n)[cid] > .55)
    pshade = rng(36).random(n)[cid]
    dryg = (spec_noise(37, 2.4, 2) > .62) * aniso_noise(38, 1., 3., 1.0)   # wisps of dry grass
    L = .46 + (soil - .5) * .14 + (fine - .5) * .08
    L = L * (1 - peb * .8) + (.36 + pshade * .26) * peb * .8
    A = L[..., None] * np.array([1.02, .98, .9])
    A = A * (1 - dryg[..., None] * .5) + dryg[..., None] * .5 * np.array([.62, .56, .36])
    H = soil * .5 + peb ** .8 * .35 + fine * .08
    R = .9 - peb * .15
    return A, H, R, 10.0

def t_flag():
    # running-bond slabs: rows of random height, slabs of random length, jittered joints
    r = rng(41); H = np.zeros((N, N), np.float32); L = np.zeros((N, N), np.float32); R = np.zeros((N, N), np.float32)
    rows = [0]; y = 0
    while y < N:
        y += int(r.integers(80, 140)); rows.append(min(y, N))
    if N - rows[-2] < 60: rows.pop(-2)
    rows[-1] = N
    joint = np.zeros((N, N), np.float32); shade = np.zeros((N, N), np.float32)
    for a, b in zip(rows[:-1], rows[1:]):
        x = int(r.integers(0, 120)); xs = [x]
        while x < x + N and len(xs) < 20:
            x += int(r.integers(110, 220)); xs.append(x)
            if x - xs[0] >= N: break
        xs[-1] = xs[0] + N
        for p, q in zip(xs[:-1], xs[1:]):
            s = r.random()
            cols = np.arange(p, q) % N
            shade[a:b, cols[:, None].T[0] if False else cols] = s
            joint[a:b, p % N] = 1
        joint[a % N, :] = 1
    jw = blur(joint, 2.6); jw = np.clip(jw * 4.5, 0, 1)
    wob = spec_noise(42, 2, 4)
    sf = spec_noise(43, 1.8, 6); sfine = spec_noise(44, 1.0, 50); wear = spec_noise(45, 2.6)
    L = .42 + (shade - .5) * .1 + (sf - .5) * .09 + (blur(sfine, 1.5) - .5) * .03 + (wear - .5) * .06
    L = L * (1 - jw) + (.62 + (wob - .5) * .06) * jw          # whitewashed joints, as island squares are
    A = L[..., None] * np.array([1., .98, .95])
    H = (1 - jw) * .7 + (sf - .5) * .15 + blur(sfine, 1.5) * .02 + (wob - .5) * .08
    R = .84 - (wear - .5) * .12 + jw * .12
    return A, H, R, 7.0

def t_blocks():
    r = rng(51); rowh = N // 6; joint = np.zeros((N, N), np.float32); shade = np.zeros((N, N), np.float32)
    for i in range(6):
        a, b = i * rowh, (i + 1) * rowh
        off = int(r.integers(0, 160)); x = off
        while x < off + N:
            w = int(r.integers(120, 200)); cols = np.arange(x, min(x + w, off + N)) % N
            shade[a:b, cols] = r.random(); joint[a:b, x % N] = 1; x += w
        joint[a, :] = 1
    jw = np.clip(blur(joint, 2.2) * 3.2, 0, 1)
    sf = spec_noise(52, 1.9, 5); fine = spec_noise(53, 1.0, 50)
    chisel = aniso_noise(54, 1., 5., 1.4)
    L = .44 + (shade - .5) * .12 + (sf - .5) * .12 + (fine - .5) * .05 + (chisel - .5) * .03
    L = L * (1 - jw) + .56 * jw                             # pale lime mortar
    A = L[..., None] * np.array([1.02, .99, .94])
    H = (1 - jw) * .7 + (sf - .5) * .3 + fine * .05
    R = .85
    return A, H, np.full((N, N), R, np.float32), 12.0

def t_planks(painted=True):
    r = rng(61 if painted else 71); nb = 6
    pw = N // nb; xs = np.arange(N)
    pid = (xs // pw).clip(0, nb - 1)
    gap = np.zeros(N, np.float32)
    for k in range(nb): gap[(k * pw - 2) % N:(k * pw + 2) % N or N] = 1
    gap = np.tile(blur(np.tile(gap, (8, 1)), 1.2)[4], (N, 1))
    gap = np.clip(gap * 2.2, 0, 1)
    grain = aniso_noise(62 if painted else 72, 9.0, .5, 2.0)    # grain runs along v (vertical)
    rings = np.sin((grain * 40 + XX * .03)) * .5 + .5
    tone = rng(63).random(nb)[pid][None, :]
    knots = np.clip(1 - np.hypot((XX - 0), 0) * 0, 0, 0)
    if painted:
        chip = (spec_noise(64, 2.0, 3) * (1 - .5 * spec_noise(65, 1.0, 20))) > .62
        chip = blur(chip.astype(np.float32), .7)
        paint = .52 + (spec_noise(66, 2.4) - .5) * .06 + (grain - .5) * .03
        wood = .3 + (grain - .5) * .1
        L = paint * (1 - chip) + wood * chip
        A = np.stack([L, L, L], -1)
        A = A * (1 - chip[..., None]) + chip[..., None] * np.stack([wood * 1.45, wood * 1.05, wood * .75], -1)
        H = (1 - gap) * .6 + (grain - .5) * .08 - chip * .15
        R = .55 + chip * .3
        A = A * (1 - gap[..., None] * .55)
        return A, H, R, 8.0
    L = .44 + (grain - .5) * .22 + (rings - .5) * .05 + (tone - .5) * .08
    A = np.stack([L * 1.06, L * .98, L * .86], -1) * (1 - gap[..., None] * .6)
    H = (1 - gap) * .6 + (grain - .5) * .25
    R = .8 + (grain - .5) * .1
    return A, H, R, 8.0

def t_leaves():
    """Foliage: hundreds of overlapping narrow leaves at random angles (olive, shrubs, bougainvillea)."""
    r = rng(81); A = np.zeros((N, N), np.float32); H = np.zeros((N, N), np.float32); D = np.zeros((N, N), np.float32)
    n = 1500
    for k in range(n):
        cx, cy = r.random() * N, r.random() * N; ang = r.random() * np.pi; L = r.uniform(14, 30); W = L * r.uniform(.22, .34)
        depth = k / n                                         # later leaves sit on top
        tone = r.uniform(.35, .65)
        x0, x1, y0, y1 = int(cx - L) - 1, int(cx + L) + 2, int(cy - L) - 1, int(cy + L) + 2
        ys, xs = np.mgrid[y0:y1, x0:x1]
        dx, dy = xs - cx, ys - cy
        u = dx * np.cos(ang) + dy * np.sin(ang); v = -dx * np.sin(ang) + dy * np.cos(ang)
        e = (u / L) ** 2 + (v / (W * np.clip(1 - (u / L) ** 2, 0, 1) ** .5 + 1e-3)) ** 2
        m = (np.abs(u) < L) & (e < 1)
        yy, xx = ys[m] % N, xs[m] % N
        dome = np.sqrt(np.clip(1 - e[m], 0, 1))
        vein = np.exp(-(v[m] / 1.2) ** 2) * .15
        H[yy, xx] = depth * .6 + dome * .4
        A[yy, xx] = tone * (.85 + .15 * dome) - vein
        D[yy, xx] = 1
    A = A * D + .12 * (1 - D)                                  # dark gaps between leaves
    H = H * D - .2 * (1 - D)
    Acol = np.stack([A * .95, A * 1.02, A * .9], -1)
    R = .7 - D * .15
    return Acol, H, R, 6.0

TILES = [t_plaster, t_paving, t_rockface, t_ground, t_flag, t_blocks, t_leaves, lambda: t_planks(False)]

def main():
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'tex')
    os.makedirs(out, exist_ok=True)
    atlA = np.zeros((2 * C, 4 * C, 3), np.float32); atlN = np.zeros((2 * C, 4 * C, 3), np.float32)
    for i, f in enumerate(TILES):
        A, H, R, st = f()
        A = np.clip(A, 0, 1)
        # keep each tile's mean at ~0.5 so the map's own colours stay right (the shader multiplies by 2)
        A = A * (.5 / max(A.mean(), 1e-3))
        Nm = normals(norm01(H), st)
        cav = cavity(norm01(H))
        k = {1: .12, 4: .25, 5: .12, 6: .2, 7: .3}.get(i, .36)
        A = A * (1 - k / 2 + k * cav[..., None])            # dirt and shade in the hollows
        Np = np.concatenate([Nm[..., :2] * .5 + .5, np.clip(R, 0, 1)[..., None]], -1)
        cx, cy = i % 4, i // 4
        padA = np.pad(np.clip(A, 0, 1), ((G, G), (G, G), (0, 0)), mode='wrap')
        padN = np.pad(Np, ((G, G), (G, G), (0, 0)), mode='wrap')
        atlA[cy * C:(cy + 1) * C, cx * C:(cx + 1) * C] = padA
        atlN[cy * C:(cy + 1) * C, cx * C:(cx + 1) * C] = padN
    Image.fromarray((atlA * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'aegean_a.jpg'), quality=88)
    Image.fromarray((atlN * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'aegean_n.jpg'), quality=86)
    if '--preview' in sys.argv:
        p = sys.argv[sys.argv.index('--preview') + 1]
        # each tile repeated 2x2 so seams would show, albedo above and a lit preview below
        rows = []
        for i in range(8):
            cx, cy = i % 4, i // 4
            a = atlA[cy * C + G:cy * C + G + N, cx * C + G:cx * C + G + N]
            n = atlN[cy * C + G:cy * C + G + N, cx * C + G:cx * C + G + N]
            nx, ny = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
            lit = np.clip(nx * -.5 + ny * -.5 + nz * .7, 0, 1)[..., None] * 1.2 + .25
            img = np.clip(a * 1.6 * lit, 0, 1)
            rows.append(np.tile(img, (2, 2, 1))[:600, :600])
        top = np.concatenate(rows[:4], 1); bot = np.concatenate(rows[4:], 1)
        Image.fromarray((np.concatenate([top, bot], 0) * 255).astype(np.uint8)).save(p)
    print('wrote', out)

if __name__ == '__main__':
    main()
