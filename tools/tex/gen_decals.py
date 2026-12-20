#!/usr/bin/env python3
"""Ultra decal atlas: stencils and markings drawn as white-on-black masks (tex/decals_u.png, 2048 x 1024, greyscale).
The shader cuts each decal out where the mask is bright and paints it a flat colour (white, black, yellow or red).
All company names are invented. Rectangles (x, y, w, h in px) must match UDEC in src/c22_ultra.js.
Usage: python3 tools/tex/gen_decals.py"""
import os
from PIL import Image, ImageDraw, ImageFont
W, H = 2048, 2048
F = '/usr/share/fonts/truetype/google-fonts/ofl/'
anton = lambda s: ImageFont.truetype(F + 'anton/Anton-Regular.ttf', s)
mono = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', s)
black = lambda s: ImageFont.truetype(F + 'archivoblack/ArchivoBlack-Regular.ttf', s)
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
def fit(text, font_fn, box_w, box_h, start):
    s = start
    while s > 8:
        f = font_fn(s); b = d.textbbox((0, 0), text, font=f)
        if b[2] - b[0] <= box_w and b[3] - b[1] <= box_h: return f, b
        s -= 2
    return font_fn(8), d.textbbox((0, 0), text, font=font_fn(8))
def centred(text, font_fn, x, y, w, h, start, pad=10):
    f, b = fit(text, font_fn, w - 2 * pad, h - 2 * pad, start)
    d.text((x + (w - (b[2] - b[0])) / 2 - b[0], y + (h - (b[3] - b[1])) / 2 - b[1]), text, fill=255, font=f)
# row A: four shipping-line liveries (emblem + name), 512 x 256
LOGOS = [('KESTREL LINE', 'bird'), ('BOREAL', 'star'), ('ARCADIA CARGO', 'wave'), ('HALCYON', 'ring')]
for i, (name, em) in enumerate(LOGOS):
    x, y = i * 512, 0
    cx, cy, r = x + 110, y + 128, 78
    if em == 'bird':
        d.polygon([(cx - r, cy + 10), (cx - 10, cy - 20), (cx + r, cy - r + 10), (cx + 20, cy + 5), (cx + 40, cy + r - 10), (cx - 5, cy + 25)], fill=255)
    elif em == 'star':
        import math
        pts = [(cx + (r if k % 2 == 0 else r * .38) * math.cos(math.pi / 2 + k * math.pi / 4), cy - (r if k % 2 == 0 else r * .38) * math.sin(math.pi / 2 + k * math.pi / 4)) for k in range(8)]
        d.polygon(pts, fill=255)
    elif em == 'wave':
        for k in range(3):
            d.arc([cx - r, cy - r + k * 30 - 20, cx + r, cy + r + k * 30 - 20], 200, 340, fill=255, width=18)
    else:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255); d.ellipse([cx - r + 24, cy - r + 24, cx + r - 24, cy + r - 24], fill=0)
        d.rectangle([cx - 8, cy - r, cx + 8, cy + r], fill=255)
    centred(name, anton, x + 200, y + 40, 300, 176, 150)
# rows B and C: eight owner codes with check digit and size/type, 512 x 128
import random
rr = random.Random(7)
PFX = ['KSLU', 'BORU', 'ARCU', 'HLCU', 'SZDU', 'KSLU', 'BORU', 'TGHU']
for i in range(8):
    x, y = (i % 4) * 512, 256 + (i // 4) * 128
    code = f'{PFX[i]} {rr.randint(100000, 999999)} {rr.randint(0, 9)}'
    centred(code, mono, x, y, 512, 80, 70, 8)
    centred(rr.choice(['22G1', '45G1', '42G1', '22G1']), mono, x + 300, y + 74, 200, 54, 48, 4)
# row D: four data plates, 512 x 128
for i in range(4):
    x, y = i * 512, 512
    g = rr.randint(2150, 3950); mg = 30480 if i % 2 else 32500
    lines = [f'MAX GROSS {mg:,} KG', f'TARE      {g:,} KG', f'NET       {mg - g:,} KG', f'CU.CAP    {rr.choice(["33.2", "67.7", "76.3"])} CU.M']
    for k, t in enumerate(lines): d.text((x + 16, y + 6 + k * 30), t, fill=255, font=mono(25))
# row E: hazard stripes, KEEP CLEAR, arrow, NO SMOKING; 512 x 128
st = Image.new('L', (512, 128), 0); sd = ImageDraw.Draw(st)
for k in range(-4, 12): sd.polygon([(k * 64, 128), (k * 64 + 32, 128), (k * 64 + 160, 0), (k * 64 + 128, 0)], fill=255)
im.paste(st, (0, 640))
centred('KEEP CLEAR', black, 512, 640, 512, 128, 90)
d.polygon([(1024 + 40, 704 - 22), (1024 + 360, 704 - 22), (1024 + 360, 704 - 56), (1024 + 470, 704), (1024 + 360, 704 + 56), (1024 + 360, 704 + 22), (1024 + 40, 704 + 22)], fill=255)
centred('NO SMOKING', black, 1536, 640, 512, 128, 90)
# row F: ground bay stencils, 256 x 256
for i, t in enumerate(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', '20', '40']):
    centred(t, anton, i * 256, 768, 256, 256, 230, 18)
# rows G-H (y 1024-1536): sign text, 1024 x 128 each, two columns
SIGNS = ['GATE OPERATIONS', 'TERMINAL CONTROL', 'WAREHOUSE 3', 'LOADING BAY', 'AUTHORISED PERSONNEL ONLY', 'HI-VIS AND HARD HATS', 'NO ENTRY', 'FIRE EXIT']
for i, t in enumerate(SIGNS):
    x, y = (i % 2) * 1024, 1024 + (i // 2) * 128
    centred(t, black, x, y, 1024, 128, 96, 14)
# row I (y 1536-1664): digits 1-8, 128 x 128, then GATE 1 / GATE 2 (512 x 128 each)
for i in range(8): centred(str(i + 1), anton, i * 128, 1536, 128, 128, 120, 8)
for i, t in enumerate(['GATE 1', 'GATE 2']): centred(t, black, 1024 + i * 512, 1536, 512, 128, 96, 12)
# leave the edges of every cell black so mip levels don't bleed between neighbours
out = os.path.join(os.path.dirname(__file__), '..', '..', 'tex', 'decals_u.png')
im.save(out); print('wrote', os.path.normpath(out), os.path.getsize(out), 'bytes')
