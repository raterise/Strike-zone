"""Paint the manufacturer markings ("P90 / cal 5.7x28" and "Fabrique Nationale Herstal BELGIUM") out of
Rotuma's P90 textures, in place. They are embossed in the normal map; the same mask is cleaned in roughness.

  python3 -I p90_remove_markings.py <textures dir>
"""
import sys, cv2, numpy as np

TEX = sys.argv[1].rstrip('/')
# (x0, y0, x1, y1) in the 4096 texture: the P90 badge and calibre, and the inside of the recessed FN plate.
BOXES = [(3225, 940, 3375, 1110), (910, 3330, 946, 3826)]

n = cv2.imread(f'{TEX}/Low2_low2_Normal.png')
mask = np.zeros(n.shape[:2], np.uint8)
for x0, y0, x1, y1 in BOXES:
    patch = n[y0:y1, x0:x1].astype(np.float32)
    flat = cv2.medianBlur(n[y0 - 40:y1 + 40, x0 - 40:x1 + 40], 31)[40:-40, 40:-40].astype(np.float32)
    dev = np.abs(patch - flat).max(-1)
    m = (dev > 10).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    mask[y0:y1, x0:x1] = cv2.dilate(m, np.ones((5, 5), np.uint8))
print('masked px', int((mask > 0).sum()))
cv2.imwrite(f'{TEX}/Low2_low2_Normal.png', cv2.inpaint(n, mask, 6, cv2.INPAINT_TELEA))
for name in ('Low2_low2_Roughness.png', 'Low2_low2_BaseColor.png'):
    im = cv2.imread(f'{TEX}/{name}', cv2.IMREAD_UNCHANGED)
    if im.ndim == 3 and im.shape[2] == 4:
        rgb = cv2.inpaint(np.ascontiguousarray(im[..., :3]), mask, 6, cv2.INPAINT_TELEA); im[..., :3] = rgb
    else:
        im = cv2.inpaint(im, mask, 6, cv2.INPAINT_TELEA)
    cv2.imwrite(f'{TEX}/{name}', im)
