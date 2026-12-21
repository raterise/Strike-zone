"""Skin sheets for the Veteran: one per patterned skin, for his body and for the first-person sleeves.

Body:     python3 -I tools/chars/build_patterns.py body chars/vet_a.jpg chars/vet_regions.png chars        -> chars/pat_<id>.jpg
Sleeves:  python3 -I tools/chars/build_patterns.py fp   chars/vet_fp.jpg  -                       chars     -> chars/fppat_<id>.jpg

A sheet has the same layout as the colour sheet it's made from, at half size (sleeves: full size, they're small).
  Uncommon skins: grey. The fabric's shade 0..1, which the shader turns into the skin's three colours (d39_chars.js SKINS, p).
  Rare and up: colour, read as three channels (shader b_engine.js, uSkPOn 2; arms prototype/class-viewmodel/arm-skins.js):
    red   = fabric shade, as above
    green = grime/wear: multiplies everything it covers, armour and suit included (white = clean)
    blue  = paint mask: painted in the skin's paint colour (SKINS bc), which can glow (be) and shine (bs)
Folds and seams from the colour sheet are kept in the shade. Sizes below are in body-sheet pixels (4096 wide); the sleeve sheet
is drawn 1.5x denser (tools/chars/build_fparms.py --density .75 vs the body's .5), so sizes there are scaled to match.
Regions (body only): tools/chars/region_map.py. 1 soldier, 2 exo suit, 3 hands, 4 head."""
import sys, cv2, numpy as np

kind, src, reg, out = sys.argv[1:5]
im = cv2.imread(src).astype(np.float32) / 255; H, W = im.shape[:2]
SC = 1.5 if kind == 'fp' else 1.0                       # pattern size scale for this sheet
L = im.mean(2); mx = im.max(2); mn = im.min(2); sa = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-4), 0)
FAB = np.clip((L - .16) / .14, 0, 1) * np.clip((.32 - sa) / .12, 0, 1)       # the shader's fabric mask
detail = L - cv2.GaussianBlur(L, (0, 0), 6 * SC)
base = np.clip((L - .12) / .7, 0, 1)
if reg != '-':
    R = cv2.resize(cv2.imread(reg, 0), (W, H), interpolation=cv2.INTER_NEAREST)
else:
    R = np.ones((H, W), np.uint8)                       # sleeves: all soldier
SOLDIER, EXO = R == 1, R == 2
ARMOUR = (SOLDIER & (FAB < .35) & (L > .06)).astype(np.float32)               # soldier's hard parts: vest plates, pads, pouches
ARMOUR = cv2.morphologyEx(ARMOUR, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))


def noise(sc, seed, ax=1, ay=1):
    sc = max(1, int(sc * SC))
    n = np.random.default_rng(seed).random((H // sc // ay + 2, W // sc // ax + 2)).astype(np.float32)
    return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)


def shade(level):
    return np.clip(level + detail * 1.4, 0, 1)


def half(a):
    return a if kind == 'fp' else cv2.resize(a, (W // 2, H // 2), interpolation=cv2.INTER_AREA)


def grey(level, name):
    cv2.imwrite(f'{out}/{"fppat" if kind == "fp" else "pat"}_{name}.jpg', (half(shade(level)) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])


def full(level, grime, paint, name):
    # blue, green, red as OpenCV writes them; no chroma subsampling, so the channels don't bleed into each other
    a = np.dstack([paint, grime, shade(level)])
    cv2.imwrite(f'{out}/{"fppat" if kind == "fp" else "pat"}_{name}.jpg', (np.clip(half(a), 0, 1) * 255).astype(np.uint8),
                [cv2.IMWRITE_JPEG_QUALITY, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])


# ---------- Uncommon ----------
n = noise(26, 1, 6, 1) + .35 * noise(9, 2, 3, 1)                              # Tiger Stripe: long thin stripes, broken up
grey(cv2.GaussianBlur(np.where(n > 1.0, 0., np.where(n > .75, .5, 1.)).astype(np.float32), (0, 0), 1.5 * SC), 'tiger')
B = int(34 * SC)                                                               # Digital Slate: pixel blocks big enough to read at range
nb = np.random.default_rng(3).random((H // B + 1, W // B + 1)).astype(np.float32); sm = cv2.GaussianBlur(nb, (0, 0), 1.2)
sm = (sm - sm.min()) / (sm.max() - sm.min())
grey(np.kron(np.where(sm < .4, 0., np.where(sm < .62, .5, 1.)), np.ones((B, B), np.float32))[:H, :W], 'digital')
grey(np.clip(base * .7 + np.clip((noise(60, 4) - .55) * 3, 0, 1) * .45 - np.clip((noise(14, 5) - .6) * 4, 0, 1) * .35, 0, 1), 'rust')
grey(cv2.GaussianBlur((noise(80, 6) > .58).astype(np.float32) * .9 + .05 * base, (0, 0), 4 * SC), 'blood')

# ---------- Rare ----------
ones, zero = np.ones((H, W), np.float32), np.zeros((H, W), np.float32)

# Battle Worn: the original camo, scuffed, muddied and scorched. Mud is painted (blue) so it covers armour and suit too
scuff = np.clip((noise(5, 11) - .62) * 5, 0, 1) * np.clip((noise(40, 12) - .4) * 3, 0, 1)
scorch = np.clip((noise(70, 13) - .62) * 4, 0, 1)
mud = np.clip((noise(55, 14) - .56) * 3.2, 0, 1) * (.65 + .35 * noise(6, 15))
grime = np.clip(1 - .38 * scuff - .55 * scorch - .12 * noise(10, 16), .25, 1)
full(np.clip(base * .9 - .25 * scuff, 0, 1), grime, cv2.GaussianBlur(mud, (0, 0), 1.2 * SC) * .85, 'worn')

# Chrome Ops: dark fatigues, the vest plates and pads polished metal (painted silver that shines)
chrome = cv2.GaussianBlur(ARMOUR, (0, 0), 1.0 * SC) * .92
full(np.clip(base * .85, 0, 1), ones, chrome, 'chrome')

# Neon Runner: near-black suit with glowing piping along its seams (the edges of each fabric piece) and the suit's edges
def edges(mask, w):
    m8 = (mask > .5).astype(np.uint8); inner = cv2.erode(m8, np.ones((3, 3), np.uint8), iterations=max(1, int(w * SC)))
    return (m8 - inner).astype(np.float32)
fab = (FAB > .5) & (SOLDIER if reg != '-' else np.ones_like(SOLDIER))
fab = cv2.morphologyEx(fab.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
trim = np.maximum(edges(fab, 3), edges(EXO.astype(np.float32), 2) * .8)
trim = np.maximum(trim, ((noise(90, 21) > .8).astype(np.float32) * edges(fab, 6)))
if kind == 'fp':
    # the sleeve sheet is two big pieces (one per forearm) whose seams sit underneath: give each its own piping instead,
    # two lines down the forearm and a ring just above the glove
    trim = np.zeros((H, W), np.float32); m8 = (FAB > .3).astype(np.uint8)
    n_, lab, st, _ = cv2.connectedComponentsWithStats(m8)
    for i in range(1, n_):
        x, y, w, h, a = st[i]
        if a < 20000: continue
        isl = (lab == i).astype(np.float32)
        for fx in (.3, .7): trim[:, int(x + w * fx) - 3:int(x + w * fx) + 3] += isl[:, int(x + w * fx) - 3:int(x + w * fx) + 3]
        cy = int(y + h * .9); trim[cy - 4:cy + 4, :] += isl[cy - 4:cy + 4, :]
    trim = np.clip(trim, 0, 1)
full(base * .5, ones, cv2.GaussianBlur(trim, (0, 0), .8 * SC), 'neon')

# Hazard: dark work fatigues, the armour plates in yellow and black chevrons
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
period = 44 * SC
stripe = ((((xx + yy) / period) % 1.0) < .5).astype(np.float32)
paint = cv2.GaussianBlur(ARMOUR * stripe, (0, 0), .8 * SC)
full(base * .8, 1 - .72 * ARMOUR * (1 - stripe), paint * .95, 'hazard')
print('ok', kind, W, H)
