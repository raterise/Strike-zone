#!/usr/bin/env python3
"""Mall's Ultra signage, added to the free band at the bottom of tex/decals_u.png (y 1664-2047). Nothing above y 1664 is touched.
Twelve 512 x 128 name plates; all names are invented. Rects must match UDEC.R.shop in src/c23_mall_ultra.js.
Usage: python3 tools/tex/gen_decals_mall.py"""
import os
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/google-fonts/ofl/'
def font(name, s):
    for p in (F + name, '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, s)
FONTS = {'anton': 'anton/Anton-Regular.ttf', 'black': 'archivoblack/ArchivoBlack-Regular.ttf', 'serif': '../../dejavu/DejaVuSerif-Bold.ttf', 'mono': '../../dejavu/DejaVuSansMono-Bold.ttf'}
NAMES = [('HARTWELL & ROWE', 'serif'), ('MODA NUVA', 'black'), ('GREENLEAF PHARMACY', 'anton'), ('STRIDELINE SPORTS', 'anton'),
         ('BELLAMY BOOKS', 'serif'), ('LUMEN OPTICAL', 'black'), ('CAFE ORBIT', 'black'), ('PIXELBAY GAMES', 'mono'),
         ('VELVET NAILS', 'serif'), ('TOYBOX LANE', 'anton'), ('LINDEN COURT', 'serif'), ('CLOSING DOWN', 'anton')]
path = os.path.join(os.path.dirname(__file__), '..', '..', 'tex', 'decals_u.png')
im = Image.open(path); assert im.size == (2048, 2048) and im.mode == 'L'
d = ImageDraw.Draw(im); d.rectangle([0, 1664, 2047, 2047], fill=0)
for i, (t, f) in enumerate(NAMES):
    x, y = (i % 4) * 512, 1664 + (i // 4) * 128; s = 110
    while s > 10:
        fo = font(FONTS[f], s); b = d.textbbox((0, 0), t, font=fo)
        if b[2] - b[0] <= 512 - 28 and b[3] - b[1] <= 128 - 28: break
        s -= 2
    d.text((x + (512 - (b[2] - b[0])) / 2 - b[0], y + (128 - (b[3] - b[1])) / 2 - b[1]), t, fill=255, font=fo)
im.save(path); print('wrote', path)
