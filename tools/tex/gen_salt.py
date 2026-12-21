#!/usr/bin/env python3
"""Generate Saltworks' Ultra surface atlas (tex/salt_a.jpg, tex/salt_n.jpg). In code, no downloads.

4 x 2 cells of 1024 px: a 960 px tile plus a 32 px wrapped gutter (the same proportions as the 2048 px atlases, so the
shader's atlas maths is shared). Unlike the others the colours are the real surface colours, not a multiplier.
  salt_a.jpg  albedo     salt_n.jpg  R,G = normal x,y (0.5 = flat), B = roughness
  0 salt pan crust (3.2 m)      1 dirty hardstanding: silt, grit, salt crumbs (3.2 m)
  2 caked salt (2 m)            3 scaled rust (1.5 m)
  4 old brick (1.92 m)          5 weathered concrete (2.4 m)
  6 paint peeling off rust (2 m) 7 grey timber boards along u (1.6 m)
Usage: python3 tools/tex/gen_salt.py [--preview out.jpg]"""
import sys, os
import numpy as np, cv2
from scipy.spatial import cKDTree
N, G = 960, 32; C = N + 2 * G
YY, XX = np.mgrid[0:N, 0:N].astype(np.float32)
FX = np.fft.fftfreq(N, 1 / N)[None, :]; FY = np.fft.fftfreq(N, 1 / N)[:, None]
S0 = 7741
def rng(s): return np.random.default_rng(S0 + s)
def rank(a):
    """to a uniform 0..1 distribution, so a threshold is a coverage"""
    from scipy.special import ndtr
    return ndtr((a - a.mean()) / (a.std() + 1e-9)).astype(np.float32)
def noise(s, beta=2., kmin=1, kmax=1e9, sx=1., sy=1.):
    """power-law noise; sx or sy < 1 stretches it along that axis"""
    k = np.hypot(FX / sx, FY / sy); w = np.where((k >= kmin) & (k <= kmax), 1 / np.maximum(k, 1) ** beta, 0); w[0, 0] = 0
    return rank(np.fft.ifft2(np.fft.fft2(rng(s).standard_normal((N, N))) * w).real)
def blur(a, r): return cv2.GaussianBlur(np.pad(a.astype(np.float32), 64, mode='wrap'), (0, 0), r)[64:-64, 64:-64]
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def warp(s, amp, beta=2.2, kmin=2): return (XX + (noise(s, beta, kmin) - .5) * amp, YY + (noise(s + 1, beta, kmin) - .5) * amp)
def voro(s, n, wx, wy, k=2):
    r = rng(s); m = int(np.sqrt(n)); g = np.stack(np.meshgrid(np.arange(m), np.arange(m)), -1).reshape(-1, 2)
    p = (g + r.uniform(.08, .92, (m * m, 2))) * N / m
    P = np.concatenate([p + [i * N, j * N] for i in (-1, 0, 1) for j in (-1, 0, 1)]); q = np.stack([wx, wy], -1).reshape(-1, 2)
    d, i = cKDTree(P).query(q, k=k); i0 = i[:, 0] % (m * m)
    # distance to the border between the two nearest cells
    a, b = P[i[:, 0]], P[i[:, 1]]; e = np.abs(np.einsum('ij,ij->i', (a + b) / 2 - q, b - a)) / np.maximum(np.linalg.norm(b - a, axis=1), 1e-6)
    return d[:, 0].reshape(N, N).astype(np.float32), e.reshape(N, N).astype(np.float32), i0.reshape(N, N), m * m
def mix(a, b, t): t = np.asarray(t)[..., None] if np.ndim(t) == 2 else t; return a * (1 - t) + b * t
def col(*c): return np.ones((N, N, 3), np.float32) * np.array(c, np.float32)

def t_crust():
    wx, wy = warp(1, 60); wx = wx + (noise(5, 1.4, 14) - .5) * 9; wy = wy + (noise(6, 1.4, 14) - .5) * 9
    d, e, i, n = voro(3, 25, wx, wy); tone = rng(4).random(n)[i]
    wx2, wy2 = warp(7, 40, 2, 4); _, e2, i2, n2 = voro(8, 196, wx2, wy2)
    fine = noise(9, 1.1, 40); mid = noise(10, 1.7, 8); big = noise(11, 2.4, 1)
    w = 13 + 12 * noise(12, 2, 3)
    ridge = np.exp(-(e / w) ** 2) * (.45 + .55 * noise(13, 1.8, 5)); split = ss(3.2, .8, e + (fine - .5) * 2)      # the pressed-up rim and the crack along it
    hair = ss(1.8, .3, e2) * (noise(14, 2, 3) > .52)
    blister = ss(.72, .9, noise(15, 1.9, 10)) * .5
    crumb = ss(.90, .97, noise(16, .5, 60)) * (.35 + ridge)
    H = ridge * 1.3 + blister * .22 + mid * .16 + fine * .1 + crumb * .2 - split * .9 - hair * .22
    dirt = np.clip(ss(.35, .85, big * .55 + mid * .45) * .75 + tone * .3 - ridge * .9 - blister * .4, 0, 1)
    A = mix(col(.71, .685, .635), col(.43, .375, .30), dirt * .85)
    A = mix(A, col(.80, .78, .74), np.clip(ridge * .85 + crumb * .8 + blister * .35, 0, 1)); A = mix(A, col(.21, .17, .13), split * .9 + hair * .5)
    A = A * (.88 + .24 * fine)[..., None]; return A, H, .93 - ridge * .08, 7.5
def t_dirt():
    fine = noise(21, .9, 50); mid = noise(22, 1.7, 7); big = noise(23, 2.4, 1); wx, wy = warp(24, 16, 1.6, 8)
    d, e, i, n = voro(26, 1600, wx, wy); r = rng(27).random(n)[i]; r2 = rng(28).random(n)[i]
    peb = np.clip(1 - d / (3 + 8 * r2), 0, 1) ** .5 * (r > .74); pm = ss(.05, .3, peb)
    d3, _, i3, n3 = voro(29, 8100, XX, YY); r3 = rng(30).random(n3)[i3]; grit = np.clip(1 - d3 / 3.6, 0, 1) * (r3 > .6)
    _, ec, _, _ = voro(31, 100, *warp(32, 50, 2, 3)); crk = ss(2.4, .5, ec) * (noise(33, 2, 2) > .6)
    H = mid * .35 + fine * .12 + peb * .55 + grit * .2 - crk * .35
    A = mix(col(.40, .345, .275), col(.29, .245, .195), ss(.3, .8, big * .5 + mid * .5))
    salt = np.clip(ss(.6, .92, mid * .6 + fine * .4), 0, 1); A = mix(A, col(.64, .61, .55), salt * .55)
    A = mix(A, mix(col(.44, .40, .35), col(.62, .60, .56), (r2 > .55).astype(np.float32)), pm * .85); A = mix(A, col(.66, .63, .57), (grit > .1) * (r3 > .82) * .7); A = mix(A, col(.16, .13, .1), crk * .7)
    return A * (.86 + .28 * fine)[..., None], H, .95 - pm * .1, 7.
def t_caked():
    wx, wy = warp(41, 44, 1.9, 4); d, e, i, n = voro(43, 144, wx, wy); lump = np.sqrt(np.clip(e / 40, 0, 1)); tone = rng(44).random(n)[i]
    d2, e2, i2, n2 = voro(45, 2500, *warp(46, 12, 1.6, 10)); l2 = np.sqrt(np.clip(e2 / 9, 0, 1)); fine = noise(47, .4, 70); mid = noise(48, 1.7, 5); big = noise(49, 2.3, 1)
    crackd = ss(5, .5, e) * (noise(50, 2, 3) > .35)
    H = lump * (.35 + .35 * tone) + l2 * .16 + mid * .55 + fine * .1 - crackd * .3
    cav = np.clip(blur(H, 14) - H + .1, 0, .5) * 2
    A = mix(col(.80, .785, .745), col(.60, .56, .495), np.clip(cav * 1.1 + ss(.55, .95, big) * .4, 0, 1)); A = mix(A, col(.40, .35, .28), crackd * .55 * ss(.4, .8, mid))
    sp = noise(51, 0, 100) > .985; A = A * (.88 + .2 * fine + sp * .12)[..., None]
    return A, H, .86 - .25 * sp, 8.
def rust(s):
    big = noise(s, 2.2, 1); mid = noise(s + 1, 1.6, 6); fine = noise(s + 2, .9, 50); run = noise(s + 3, 1.7, 2, 1e9, 1, .14)
    A = mix(col(.295, .172, .108), col(.16, .108, .082), ss(.45, .8, mid * .6 + big * .4)); A = mix(A, col(.41, .25, .14), ss(.62, .92, mid * .35 + run * .45 + (1 - big) * .25) * .75)
    A = mix(A, col(.52, .36, .21), ss(.93, .99, fine * .5 + mid * .5) * .7)
    d, e, i, n = voro(s + 4, 400, *warp(s + 5, 40, 1.7, 6)); lev = rng(s + 7).random(n)[i]; scale = (lev > .62) * ss(.38, .5, mid); sc = blur(scale.astype(np.float32), 1.2)
    pit = ss(.90, .97, noise(s + 8, 1.1, 30)); H = sc * .5 + mid * .3 + fine * .16 - pit * .7
    edge = np.clip(sc * (1 - sc) * 4, 0, 1); A = mix(A, A * .55, edge * .6 + pit * .6); A = mix(A, A * 1.18, sc * .5)
    return A * (.84 + .32 * fine)[..., None], H, np.clip(.86 + .1 * fine, 0, 1)
def t_rust(): return rust(60) + (6.,)
def t_brick(cols=8, rows=24):
    r = rng(81); wob = (noise(82, 1.8, 6) - .5) * 5; wob2 = (noise(83, 1.8, 6) - .5) * 4
    ry = (YY + wob2) * rows / N; row = np.floor(ry).astype(int) % rows; fy = ry % 1; rx = (XX + wob) * cols / N + (row % 2) * .5; c = np.floor(rx).astype(int) % cols; fx = rx % 1; k = row * cols + c
    t1, t2, t3, t4 = (r.random(rows * cols)[k] for _ in range(4)); m = np.minimum(np.minimum(fx, 1 - fx) * N / cols, np.minimum(fy, 1 - fy) * N / rows)
    fine = noise(84, .9, 50); mid = noise(85, 1.6, 8); big = noise(86, 2.3, 1); br = ss(2.2, 5., m + (fine - .5) * 2.5 - (mid > .8) * 2.5)
    spall = (t1 > .84) * ss(.25, .5, mid) * br; lost = blur((t1 < .025).astype(np.float32), 1.5)
    face = mix(col(.365, .232, .175), col(.275, .182, .148), t2); face = mix(face, col(.43, .30, .215), (t3 > .8) * .8); face = mix(face, col(.19, .145, .13), (t3 < .1) * .75); face = mix(face, col(.50, .33, .22), spall * .8)
    mort = mix(col(.47, .43, .37), col(.30, .27, .23), ss(.4, .8, mid)); A = mix(mort, face, br)
    eff = ss(.62, .9, big * .5 + mid * .3 + t4 * .25) ; A = mix(A, col(.68, .65, .60), eff * (.35 + .35 * fine)); A = mix(A, col(.09, .075, .06), lost * .85)
    H = br * (.75 + (t4 - .5) * .22) + mid * .14 + fine * .1 - spall * .42 - lost * 1.1 - ss(.75, .95, noise(87, 1.2, 20)) * .12
    return A * (.84 + .3 * fine)[..., None], H, .92 - br * .06, 9.
def t_conc():
    big = noise(91, 2.3, 1); mid = noise(92, 1.8, 5); fine = noise(93, .9, 60); run = noise(94, 1.6, 2, 1e9, 1, .12)
    fr = (YY * 8 / N) % 1; brd = rng(95).random(8)[(YY * 8 // N).astype(int)]; lip = ss(4, 1, np.minimum(fr, 1 - fr) * N / 8); gr = noise(96, 1.5, 8, 1e9, .06, 1)
    d, e, i, n = voro(97, 3600, *warp(98, 10, 1.6, 10)); agg = np.clip(1 - d / 7, 0, 1) ** .5; spall = ss(.80, .87, mid * .55 + big * .45); at = rng(99).random(n)[i]
    crk = sum(ss(2.2, .4, voro(100 + q, 9, *warp(103 + q * 3, 150, 1.9, 2))[1]) * (noise(110 + q, 2, 1) > .55) for q in (0, 1)); crk = np.clip(crk, 0, 1); pit = ss(.965, .99, noise(112, .9, 40))
    H = big * .2 + brd * .1 + gr * .05 - lip * .16 + fine * .06 - pit * .45 - crk * .5 - spall * (.55 - agg * .4)
    A = mix(col(.50, .475, .43), col(.38, .355, .315), ss(.35, .85, big * .4 + mid * .35 + brd * .25)); A = mix(A, col(.27, .24, .205), ss(.62, .92, run) * .55)
    A = mix(A, mix(col(.42, .38, .33), col(.58, .55, .5), at), spall * .8); A = mix(A, col(.17, .145, .12), np.clip(crk * .8 + pit * .7 + lip * .3, 0, 1)); A = mix(A, col(.66, .635, .58), ss(.75, .97, noise(113, 1.8, 4)) * .4)
    return A * (.88 + .24 * fine)[..., None], H, .92 + 0 * fine, 7.
def t_peel():
    R, HR, rr = rust(120); big = noise(130, 2.3, 1); mid = noise(131, 1.6, 4); fine = noise(132, .9, 50); run = noise(133, 1.6, 3, 1e9, 1, .1)
    f = big * .45 + mid * .55; p = ss(.335, .345, f); p = p * (1 - ss(.972, .985, noise(134, 1.3, 18))); pb = blur(p, 1.1); rim = np.clip(blur(p, 5) * 1.0 - 0, 0, 1)
    paint = mix(col(.50, .51, .47), col(.40, .405, .37), ss(.3, .85, noise(135, 2, 2))); paint = mix(paint, col(.41, .24, .13), ss(.6, .93, run) * .6 + (1 - ss(.8, 1., rim)) * .45)
    chalk = ss(.7, .95, noise(136, 1.7, 5)); paint = mix(paint, col(.60, .59, .55), chalk * .35)
    A = mix(R, paint * (.9 + .2 * fine)[..., None], p); edge = np.clip(pb * (1 - pb) * 4, 0, 1); A = mix(A, col(.66, .63, .56), edge * p * .45)
    H = pb * .75 + p * (1 - ss(.7, 1, rim)) * .5 + HR * (1 - p) * .4 + mid * .1; return A, H, np.where(p > .5, .62 + .15 * chalk, rr), 5.
def t_wood():
    n = 8; yr = YY * n / N; b = yr.astype(int) % n; fr = yr % 1; m = np.minimum(fr, 1 - fr) * N / n; t = rng(141).random(n)[b]; sh = (rng(142).random(n) * N).astype(int)
    gr = noise(143, 1.25, 6, 1e9, .035, 1); fine = noise(144, .8, 60, 1e9, .12, 1); big = noise(145, 2, 1)
    gr = np.stack([np.roll(gr[y], sh[b[y, 0]]) for y in range(N)]); gap = ss(5, 2, m + (noise(146, 2, 3) - .5) * 4); split = ss(.94, .985, noise(147, 1.4, 4, 1e9, .03, 1))
    nx = XX % (N / 2) - N / 4; ny = fr * N / n; nail = np.maximum(ss(6, 4, np.hypot(nx, ny - 30)), ss(6, 4, np.hypot(nx, ny - 90))); st = np.exp(-(nx / 9) ** 2) * np.exp(-np.abs(ny - 60) / 45)
    A = mix(col(.46, .42, .355), col(.29, .25, .205), ss(.25, .85, gr * .7 + (1 - t) * .3)); A = mix(A, col(.52, .49, .44), ss(.6, .95, big) * .4); A = mix(A, col(.22, .13, .08), np.clip(st * .4 + nail, 0, 1) * .8); A = mix(A, col(.06, .05, .04), np.clip(gap + split * .8, 0, 1))
    H = (1 - gap) * (.7 + t * .16) + gr * .2 + fine * .08 - split * .4 + nail * .1; return A * (.88 + .24 * fine)[..., None], H, .92 + 0 * gr, 6.
def normals(H, st):
    H = H * 4; gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * .5 * st * .16; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * .5 * st * .16; l = 1 / np.sqrt(gx * gx + gy * gy + 1); return np.stack([-gx * l, -gy * l], -1)
def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tex'); aA = np.zeros((2 * C, 4 * C, 3), np.float32); aN = aA.copy(); pv = []
    for i, f in enumerate([t_crust, t_dirt, t_caked, t_rust, t_brick, t_conc, t_peel, t_wood]):
        A, H, R, st = f(); H = H.astype(np.float32); cav = np.clip(.5 + (H - blur(H, 9)) * 1.3, 0, 1); A = np.clip(A * (.68 + .56 * cav)[..., None], 0, 1); Nm = normals(H, st)
        Np = np.concatenate([Nm * .5 + .5, np.clip(R, 0, 1)[..., None]], -1); cx, cy = i % 4, i // 4; pad = ((G, G), (G, G), (0, 0)); sl = (slice(cy * C, cy * C + C), slice(cx * C, cx * C + C))
        aA[sl] = np.pad(A, pad, mode='wrap'); aN[sl] = np.pad(Np, pad, mode='wrap')
        l = np.clip(Nm[..., 0] * -.75 + Nm[..., 1] * -.2 + .55, 0, 2)[..., None]; pv.append(np.clip(A * (l * 1.35 + .3), 0, 1))
    for nm, x, q in (('a', aA, 86), ('n', aN, 84)): cv2.imwrite(f'{out}/salt_{nm}.jpg', (x[..., ::-1] * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, q])
    if '--preview' in sys.argv:
        P = np.concatenate([np.concatenate(pv[:4], 1), np.concatenate(pv[4:], 1)], 0); cv2.imwrite(sys.argv[sys.argv.index('--preview') + 1], cv2.resize((P[..., ::-1] * 255).astype(np.uint8), (1920, 960), interpolation=cv2.INTER_AREA))
main()
