#!/usr/bin/env python3
"""Saltworks' Ultra decal sheet (tex/decals_salt.png, 2048 x 2048, white-on-black masks). Every name is invented.
Rectangles must match SWD.R in src/c24_saltworks_ultra.js. Usage: python3 tools/tex/gen_decals_salt.py"""
import os
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/google-fonts/ofl/'
def font(n, s):
    for p in ({'anton': F + 'anton/Anton-Regular.ttf', 'black': F + 'archivoblack/ArchivoBlack-Regular.ttf'}[n], '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, s)
im = Image.new('L', (2048, 2048), 0); d = ImageDraw.Draw(im)
def put(t, n, x, y, w, h, pad=18):
    s = h
    while True:
        f = font(n, s); b = d.textbbox((0, 0), t, font=f)
        if b[2] - b[0] <= w - 2 * pad and b[3] - b[1] <= h - 2 * pad: break
        s -= 2
    d.text((x + (w - b[2] + b[0]) / 2 - b[0], y + (h - b[3] + b[1]) / 2 - b[1]), t, fill=255, font=f)
put('DUNMARROW SALT CO.', 'anton', 0, 0, 2048, 256, 30)
put('SALT BIN', 'anton', 0, 256, 1024, 256); put('PUMP HOUSE', 'anton', 1024, 256, 1024, 256)
put('BRINE TANK', 'anton', 0, 512, 1024, 256); put('KEEP DOORWAY CLEAR', 'black', 1024, 512, 1024, 256)
put('DANGER  DEEP BRINE', 'black', 0, 768, 1024, 256); put('MAX LOAD 2 T', 'black', 1024, 768, 1024, 256)
put('1', 'anton', 0, 1024, 256, 256); put('2', 'anton', 256, 1024, 256, 256)
d.polygon([(640, 1040), (750, 1256), (530, 1256)], fill=255); d.polygon([(640, 1072), (724, 1240), (556, 1240)], fill=0)
d.polygon([(648, 1106), (612, 1180), (636, 1180), (624, 1226), (668, 1156), (643, 1156), (660, 1106)], fill=255)
for k in range(-2, 18): d.polygon([(768 + k * 64, 1152), (800 + k * 64, 1152), (928 + k * 64, 1024), (896 + k * 64, 1024)], fill=255)
d.rectangle([1792, 1024, 2047, 1151], fill=0); d.rectangle([700, 1024, 767, 1151], fill=0)
d.rectangle([0, 1280, 127, 1791], fill=0)
for k in range(33):
    y = 1288 + k * 15.4; w = 56 if k % 4 == 0 else 28; d.rectangle([4, y, 4 + w, y + 4], fill=255)
    if k % 4 == 0: d.text((66, y - 14), str(8 - k // 4), fill=255, font=font('black', 34))
d.rectangle([262, 1286, 762, 1530], outline=255, width=8)
for i, t in enumerate(['DUNMARROW SALT CO.', 'CONVEYOR No. 4', 'BELT 900 mm', 'LAST INSPECTED 03/91']): d.text((284, 1302 + i * 54), t, fill=255, font=font('black', 34))
im.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tex', 'decals_salt.png'), optimize=True)
